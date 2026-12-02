-- Staff creation fix: GoTrue's admin createUser inserts the auth user BEFORE
-- applying app_metadata, so handle_new_user saw a plain sign-up and rejected
-- it ("Database error creating new user"). The server now registers company
-- accounts in pending_admins first; the trigger consumes that row.

create table if not exists public.pending_admins (
  email      text primary key,
  full_name  text not null default '',
  role       text not null default 'staff' check (role in ('super_admin', 'staff')),
  created_at timestamptz not null default now()
);
-- No policies: only the service role (server) can read or write it.
alter table public.pending_admins enable row level security;
revoke all on table public.pending_admins from anon, authenticated;

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  meta      jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  app_meta  jsonb := coalesce(new.raw_app_meta_data, '{}'::jsonb);
  meta_name text  := coalesce(
    nullif(meta->>'full_name', ''),
    nullif(meta->>'name', ''),
    nullif(trim(coalesce(meta->>'first_name', '') || ' ' || coalesce(meta->>'last_name', '')), ''),
    split_part(coalesce(new.email, ''), '@', 1),
    ''
  );
  v_allowed public.allowed_students%rowtype;
  v_pending public.pending_admins%rowtype;
begin
  -- Company accounts (super admin / staff) are created server-side. GoTrue
  -- adds app_metadata only AFTER this insert, so the server first registers
  -- the email in public.pending_admins (writable by the service role only).
  select * into v_pending
  from public.pending_admins
  where lower(email) = lower(coalesce(new.email, ''));

  if found or coalesce(app_meta->>'account_type', 'student') = 'admin' then
    insert into public.admins (id, email, full_name, role)
    values (
      new.id,
      new.email,
      coalesce(nullif(v_pending.full_name, ''), nullif(meta_name, ''), 'Administrator'),
      case
        when coalesce(v_pending.role, app_meta->>'role') = 'super_admin' then 'super_admin'
        else 'staff'
      end
    )
    on conflict (id) do nothing;
    delete from public.pending_admins where lower(email) = lower(coalesce(new.email, ''));
    return new;
  end if;

  select * into v_allowed
  from public.allowed_students
  where lower(email) = lower(coalesce(new.email, ''));

  if not found then
    raise exception 'EMAIL_NOT_APPROVED: % is not on the student allowlist', new.email
      using hint = 'An admin must add this email before the account can be created.';
  end if;

  insert into public.students (id, email, full_name, course_id, batch, batch_id)
  values (
    new.id,
    new.email,
    coalesce(nullif(v_allowed.full_name, ''), meta_name),
    v_allowed.course_id,
    v_allowed.batch,
    v_allowed.batch_id
  )
  on conflict (id) do nothing;

  update public.allowed_students
     set claimed_by = new.id, claimed_at = now()
   where id = v_allowed.id;

  return new;
end;
$$;
