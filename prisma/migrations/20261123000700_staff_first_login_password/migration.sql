-- Staff accounts are created with an auto-generated password, so staff must
-- choose their own the first time they sign in. The company panel stays
-- locked until /api/account/change-password clears this flag.
alter table public.admins
  add column if not exists must_change_password boolean not null default false;

-- Staff who already exist but have never signed in still hold the generated
-- password: make them change it too.
update public.admins a
   set must_change_password = true
  from auth.users u
 where u.id = a.id
   and a.role = 'staff'
   and u.last_sign_in_at is null;
