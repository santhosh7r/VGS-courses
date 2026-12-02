-- Students are now created by the company team with an auto-generated
-- password (no sign-up link), so they must choose their own the first time
-- they sign in. /api/account/change-password clears this flag.
alter table public.students
  add column if not exists must_change_password boolean not null default false;
