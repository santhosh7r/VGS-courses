-- ============================================================================
-- Course batches: a course is split into numbered batches
-- (e.g. "1 · Finance & Accounts", "2 · Physiotherapy"); each student belongs
-- to at most one batch of their course.
-- ============================================================================

create table if not exists public.batches (
  id         uuid primary key default gen_random_uuid(),
  course_id  uuid not null references public.courses (id) on delete cascade,
  number     integer not null check (number > 0),
  name       text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (course_id, number)
);
create index if not exists idx_batches_course on public.batches (course_id);

drop trigger if exists set_updated_at on public.batches;
create trigger set_updated_at before update on public.batches
  for each row execute function public.set_updated_at();

alter table public.students         add column if not exists batch_id uuid references public.batches (id) on delete set null;
alter table public.allowed_students add column if not exists batch_id uuid references public.batches (id) on delete set null;
create index if not exists idx_students_batch on public.students (batch_id);

-- A student's batch must belong to the student's course.
create or replace function public.check_batch_matches_course()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.batch_id is not null and not exists (
    select 1 from public.batches b where b.id = new.batch_id and b.course_id = new.course_id
  ) then
    raise exception 'BATCH_COURSE_MISMATCH: batch does not belong to this course';
  end if;
  return new;
end;
$$;
drop trigger if exists students_batch_course on public.students;
create trigger students_batch_course before insert or update of batch_id, course_id on public.students
  for each row execute function public.check_batch_matches_course();
drop trigger if exists allowed_students_batch_course on public.allowed_students;
create trigger allowed_students_batch_course before insert or update of batch_id, course_id on public.allowed_students
  for each row execute function public.check_batch_matches_course();

-- Moving a student to another course clears a batch that no longer fits
-- (runs before the check above, alphabetically: "a…" < "s…").
create or replace function public.clear_batch_on_course_change()
returns trigger language plpgsql set search_path = public as $$
begin
  if new.course_id is distinct from old.course_id and new.batch_id is not distinct from old.batch_id then
    new.batch_id := null;
  end if;
  return new;
end;
$$;
drop trigger if exists a_clear_batch_on_course_change on public.students;
create trigger a_clear_batch_on_course_change before update of course_id on public.students
  for each row execute function public.clear_batch_on_course_change();

-- RLS: batches follow course scoping.
alter table public.batches enable row level security;
drop policy if exists "batches read" on public.batches;
drop policy if exists "batches manage" on public.batches;
create policy "batches read"
  on public.batches for select to authenticated
  using (public.can_manage_course(course_id) or course_id = public.my_course_id());
create policy "batches manage"
  on public.batches for all to authenticated
  using (public.can_manage_course(course_id)) with check (public.can_manage_course(course_id));

-- Sign-up: carry the allowlisted batch onto the new student.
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
begin
  if coalesce(app_meta->>'account_type', 'student') = 'admin' then
    insert into public.admins (id, email, full_name, role)
    values (
      new.id,
      new.email,
      coalesce(nullif(meta_name, ''), 'Administrator'),
      case when app_meta->>'role' = 'super_admin' then 'super_admin' else 'staff' end
    )
    on conflict (id) do nothing;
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

-- Convert existing free-text batches ("1", "2", …) into real batches.
insert into public.batches (course_id, number, name)
select distinct x.course_id,
       (substring(x.batch from '^\s*(\d+)'))::int,
       'Batch ' || (substring(x.batch from '^\s*(\d+)'))::int
from (
  select course_id, batch from public.students
  union all
  select course_id, batch from public.allowed_students
) x
where x.course_id is not null and x.batch ~ '^\s*\d+'
on conflict (course_id, number) do nothing;

update public.students s
   set batch_id = b.id
  from public.batches b
 where s.batch_id is null and s.course_id = b.course_id
   and s.batch ~ '^\s*\d+' and (substring(s.batch from '^\s*(\d+)'))::int = b.number;

update public.allowed_students a
   set batch_id = b.id
  from public.batches b
 where a.batch_id is null and a.course_id = b.course_id
   and a.batch ~ '^\s*\d+' and (substring(a.batch from '^\s*(\d+)'))::int = b.number;
