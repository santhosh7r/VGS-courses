-- ============================================================================
-- STAFF ROLES & COURSE SCOPING                                   (2026-11-23)
-- ----------------------------------------------------------------------------
-- Run once in Supabase → SQL Editor. Safe to re-run (idempotent).
--
--  * admins.role            'super_admin' | 'staff'
--                           Every EXISTING admin becomes super_admin; new rows
--                           default to staff.
--  * staff_courses          which courses each staff member handles.
--  * Row Level Security     super admins see everything; staff see and manage
--                           ONLY their assigned courses and those courses'
--                           students, content, submissions and activity.
--  * Security fix           admin accounts can no longer be self-created at
--                           sign-up via user-editable metadata.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1. Schema
-- ---------------------------------------------------------------------------
alter table public.admins add column if not exists role text not null default 'super_admin';
alter table public.admins alter column role set default 'staff';
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'admins_role_check') then
    alter table public.admins
      add constraint admins_role_check check (role in ('super_admin', 'staff'));
  end if;
end;
$$;

create table if not exists public.staff_courses (
  staff_id   uuid not null references public.admins (id) on delete cascade,
  course_id  uuid not null references public.courses (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (staff_id, course_id)
);
create index if not exists idx_staff_courses_course on public.staff_courses (course_id);

-- ---------------------------------------------------------------------------
-- 2. Helper functions (SECURITY DEFINER so policies never recurse)
-- ---------------------------------------------------------------------------
create or replace function public.is_super_admin()
returns boolean language sql security definer set search_path = public stable as $$
  select exists (
    select 1 from public.admins where id = auth.uid() and role = 'super_admin'
  );
$$;

-- The caller's own role (used so an admin can't promote themselves).
create or replace function public.my_admin_role()
returns text language sql security definer set search_path = public stable as $$
  select role from public.admins where id = auth.uid();
$$;

create or replace function public.can_manage_course(p_course_id uuid)
returns boolean language sql security definer set search_path = public stable as $$
  select public.is_super_admin()
      or (p_course_id is not null and exists (
            select 1
            from public.staff_courses sc
            join public.admins a on a.id = sc.staff_id
            where sc.staff_id = auth.uid() and sc.course_id = p_course_id
          ));
$$;

create or replace function public.can_manage_student(p_student_id uuid)
returns boolean language sql security definer set search_path = public stable as $$
  select public.is_super_admin()
      or exists (
            select 1 from public.students s
            where s.id = p_student_id and public.can_manage_course(s.course_id)
          );
$$;

-- ---------------------------------------------------------------------------
-- 3. Sign-up trigger: admins only via app_metadata (service-role only).
--    Previously raw_user_meta_data.account_type = 'admin' made ANY self
--    sign-up an admin — user metadata is writable by the browser.
-- ---------------------------------------------------------------------------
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
  -- Admin / staff accounts are created server-side with the service role,
  -- which is the only way to set app_metadata.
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

  -- Students must be pre-approved. Match the email case-insensitively against
  -- the allowlist; no match => reject the signup (rolls this INSERT back).
  select * into v_allowed
  from public.allowed_students
  where lower(email) = lower(coalesce(new.email, ''));

  if not found then
    raise exception 'EMAIL_NOT_APPROVED: % is not on the student allowlist', new.email
      using hint = 'An admin must add this email before the account can be created.';
  end if;

  insert into public.students (id, email, full_name, course_id, batch)
  values (
    new.id,
    new.email,
    coalesce(nullif(v_allowed.full_name, ''), meta_name),
    v_allowed.course_id,
    v_allowed.batch
  )
  on conflict (id) do nothing;

  update public.allowed_students
     set claimed_by = new.id, claimed_at = now()
   where id = v_allowed.id;

  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- 4. Submission alerts: super admins + staff of that course only.
-- ---------------------------------------------------------------------------
create or replace function public.on_submission_insert()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.activity_log (student_id, type, detail, xp_delta)
  values (new.student_id, 'assignment_submitted',
          jsonb_build_object('assignment_id', new.assignment_id), 5);

  insert into public.notifications (recipient_id, type, title, body, link)
  select a.id, 'submission', 'New assignment submission',
         'A student submitted work for review.',
         '/admin/assignments/' || new.assignment_id::text
  from public.admins a
  where a.role = 'super_admin'
     or exists (
          select 1
          from public.staff_courses sc
          join public.assignments asg on asg.course_id = sc.course_id
          where sc.staff_id = a.id and asg.id = new.assignment_id
        );
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- 5. Row Level Security — rebuilt with course scoping
-- ---------------------------------------------------------------------------
alter table public.staff_courses enable row level security;

do $$
declare r record;
begin
  for r in
    select policyname, tablename from pg_policies
    where schemaname = 'public'
      and tablename in ('admins','staff_courses','students','allowed_students','courses','modules',
                        'lessons','lesson_resources','assignments','submissions','quizzes',
                        'quiz_attempts','activity_log','lesson_progress','notifications',
                        'achievements','student_achievements','calendar_events',
                        'course_messages','course_task_completions')
  loop
    execute format('drop policy if exists %I on public.%I;', r.policyname, r.tablename);
  end loop;
end;
$$;

-- admins: everyone reads their own row; super admins read all. Creating,
-- editing and removing staff happens server-side with the service role.
create policy "admins read own or super"
  on public.admins for select to authenticated
  using (id = auth.uid() or public.is_super_admin());
create policy "admins update own row"
  on public.admins for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid() and role = public.my_admin_role());

-- staff_courses
create policy "staff_courses read own or super"
  on public.staff_courses for select to authenticated
  using (staff_id = auth.uid() or public.is_super_admin());
create policy "staff_courses super manages"
  on public.staff_courses for all to authenticated
  using (public.is_super_admin()) with check (public.is_super_admin());

-- students
create policy "students read own or managed"
  on public.students for select to authenticated
  using (id = auth.uid() or public.can_manage_student(id));
create policy "students managed updates"
  on public.students for update to authenticated
  using (public.can_manage_student(id))
  with check (public.is_super_admin() or public.can_manage_course(course_id));
create policy "students super deletes"
  on public.students for delete to authenticated using (public.is_super_admin());

-- allowed_students (signup allowlist)
create policy "allowed_students managed"
  on public.allowed_students for all to authenticated
  using (public.is_super_admin() or public.can_manage_course(course_id))
  with check (public.is_super_admin() or public.can_manage_course(course_id));

-- courses: super admins create/delete; staff read + edit their own.
create policy "courses read managed or own"
  on public.courses for select to authenticated
  using (public.can_manage_course(id) or id = public.my_course_id());
create policy "courses super manages"
  on public.courses for all to authenticated
  using (public.is_super_admin()) with check (public.is_super_admin());
create policy "courses staff edits own"
  on public.courses for update to authenticated
  using (public.can_manage_course(id)) with check (public.can_manage_course(id));

-- modules
create policy "modules read"
  on public.modules for select to authenticated
  using (public.can_manage_course(course_id) or course_id = public.my_course_id());
create policy "modules manage"
  on public.modules for all to authenticated
  using (public.can_manage_course(course_id)) with check (public.can_manage_course(course_id));

-- lessons
create policy "lessons read"
  on public.lessons for select to authenticated
  using (public.can_manage_course(course_id) or (is_published and course_id = public.my_course_id()));
create policy "lessons manage"
  on public.lessons for all to authenticated
  using (public.can_manage_course(course_id)) with check (public.can_manage_course(course_id));

-- lesson_resources
create policy "lesson_resources read"
  on public.lesson_resources for select to authenticated
  using (exists (
    select 1 from public.lessons l
    where l.id = lesson_resources.lesson_id
      and (public.can_manage_course(l.course_id)
           or (l.is_published and l.course_id = public.my_course_id()))
  ));
create policy "lesson_resources manage"
  on public.lesson_resources for all to authenticated
  using (exists (select 1 from public.lessons l
                 where l.id = lesson_resources.lesson_id and public.can_manage_course(l.course_id)))
  with check (exists (select 1 from public.lessons l
                      where l.id = lesson_resources.lesson_id and public.can_manage_course(l.course_id)));

-- assignments
create policy "assignments read"
  on public.assignments for select to authenticated
  using (public.can_manage_course(course_id) or (is_published and course_id = public.my_course_id()));
create policy "assignments manage"
  on public.assignments for all to authenticated
  using (public.can_manage_course(course_id)) with check (public.can_manage_course(course_id));

-- submissions
create policy "submissions read"
  on public.submissions for select to authenticated
  using (
    student_id = auth.uid()
    or exists (select 1 from public.assignments a
               where a.id = submissions.assignment_id and public.can_manage_course(a.course_id))
  );
create policy "submissions student creates own"
  on public.submissions for insert to authenticated
  with check (
    student_id = auth.uid()
    and exists (
      select 1 from public.assignments a
      where a.id = submissions.assignment_id
        and a.is_published and a.course_id = public.my_course_id())
  );
create policy "submissions student edits own not approved"
  on public.submissions for update to authenticated
  using (student_id = auth.uid() and status <> 'approved')
  with check (student_id = auth.uid());
create policy "submissions staff grades"
  on public.submissions for update to authenticated
  using (exists (select 1 from public.assignments a
                 where a.id = submissions.assignment_id and public.can_manage_course(a.course_id)))
  with check (exists (select 1 from public.assignments a
                      where a.id = submissions.assignment_id and public.can_manage_course(a.course_id)));
create policy "submissions staff deletes"
  on public.submissions for delete to authenticated
  using (exists (select 1 from public.assignments a
                 where a.id = submissions.assignment_id and public.can_manage_course(a.course_id)));

-- quizzes
create policy "quizzes read"
  on public.quizzes for select to authenticated
  using (public.can_manage_course(course_id) or (is_published and course_id = public.my_course_id()));
create policy "quizzes manage"
  on public.quizzes for all to authenticated
  using (public.can_manage_course(course_id)) with check (public.can_manage_course(course_id));

-- quiz_attempts
create policy "quiz_attempts read"
  on public.quiz_attempts for select to authenticated
  using (
    student_id = auth.uid()
    or exists (select 1 from public.quizzes q
               where q.id = quiz_attempts.quiz_id and public.can_manage_course(q.course_id))
  );
create policy "quiz_attempts student creates own"
  on public.quiz_attempts for insert to authenticated
  with check (
    student_id = auth.uid()
    and exists (
      select 1 from public.quizzes q
      where q.id = quiz_attempts.quiz_id
        and q.is_published and q.course_id = public.my_course_id())
  );

-- activity_log
create policy "activity read"
  on public.activity_log for select to authenticated
  using (student_id = auth.uid() or public.can_manage_student(student_id));
create policy "activity student logs own"
  on public.activity_log for insert to authenticated
  with check (student_id = auth.uid());

-- lesson_progress
create policy "progress read"
  on public.lesson_progress for select to authenticated
  using (student_id = auth.uid() or public.can_manage_student(student_id));
create policy "progress student marks own"
  on public.lesson_progress for insert to authenticated
  with check (student_id = auth.uid());

-- notifications: staff may only message their own students.
create policy "notifications read own"
  on public.notifications for select to authenticated
  using (recipient_id = auth.uid());
create policy "notifications update own"
  on public.notifications for update to authenticated
  using (recipient_id = auth.uid()) with check (recipient_id = auth.uid());
create policy "notifications admin sends"
  on public.notifications for insert to authenticated
  with check (public.is_super_admin() or (public.is_admin() and public.can_manage_student(recipient_id)));

-- achievements (catalogue)
create policy "achievements readable"
  on public.achievements for select to authenticated using (true);
create policy "achievements super manages"
  on public.achievements for all to authenticated
  using (public.is_super_admin()) with check (public.is_super_admin());

-- student_achievements
create policy "student_achievements read"
  on public.student_achievements for select to authenticated
  using (student_id = auth.uid() or public.can_manage_student(student_id));

-- calendar_events
create policy "calendar select"
  on public.calendar_events for select to authenticated
  using (
    public.can_manage_course(course_id)
    or (owner_student_id is null and course_id = public.my_course_id())
    or owner_student_id = auth.uid()
  );
create policy "calendar staff manages"
  on public.calendar_events for all to authenticated
  using (public.can_manage_course(course_id)) with check (public.can_manage_course(course_id));
create policy "calendar student creates own"
  on public.calendar_events for insert to authenticated
  with check (owner_student_id = auth.uid() and course_id = public.my_course_id());
create policy "calendar student updates own"
  on public.calendar_events for update to authenticated
  using (owner_student_id = auth.uid()) with check (owner_student_id = auth.uid());
create policy "calendar student deletes own"
  on public.calendar_events for delete to authenticated
  using (owner_student_id = auth.uid());

-- course_messages (live playground)
create policy "course_messages read"
  on public.course_messages for select to authenticated
  using (public.can_manage_course(course_id) or course_id = public.my_course_id());
create policy "course_messages write"
  on public.course_messages for insert to authenticated
  with check (
    (public.can_manage_course(course_id) and sender_role = 'admin' and sender_id = auth.uid())
    or (
      sender_id = auth.uid()
      and sender_role = 'student'
      and kind = 'message'
      and course_id = public.my_course_id()
    )
  );
create policy "course_messages staff manages"
  on public.course_messages for update to authenticated
  using (public.can_manage_course(course_id)) with check (public.can_manage_course(course_id));
create policy "course_messages delete"
  on public.course_messages for delete to authenticated
  using (public.can_manage_course(course_id) or sender_id = auth.uid());

-- course_task_completions
create policy "course_task_completions read"
  on public.course_task_completions for select to authenticated
  using (
    student_id = auth.uid()
    or exists (
      select 1 from public.course_messages m
      where m.id = course_task_completions.message_id
        and (public.can_manage_course(m.course_id) or m.course_id = public.my_course_id())
    )
  );
create policy "course_task_completions student writes own"
  on public.course_task_completions for insert to authenticated
  with check (
    student_id = auth.uid()
    and exists (
      select 1 from public.course_messages m
      where m.id = course_task_completions.message_id
        and m.kind = 'task'
        and m.course_id = public.my_course_id()
    )
  );
create policy "course_task_completions update"
  on public.course_task_completions for update to authenticated
  using (
    student_id = auth.uid()
    or exists (select 1 from public.course_messages m
               where m.id = course_task_completions.message_id and public.can_manage_course(m.course_id))
  )
  with check (
    student_id = auth.uid()
    or exists (select 1 from public.course_messages m
               where m.id = course_task_completions.message_id and public.can_manage_course(m.course_id))
  );
create policy "course_task_completions delete"
  on public.course_task_completions for delete to authenticated
  using (
    student_id = auth.uid()
    or exists (select 1 from public.course_messages m
               where m.id = course_task_completions.message_id and public.can_manage_course(m.course_id))
  );

-- Realtime: make sure staff_courses changes are not broadcast (no-op if absent).

-- ---------------------------------------------------------------------------
-- 6. Main account: admin@eduhub.com is always the super admin.
-- ---------------------------------------------------------------------------
update public.admins set role = 'super_admin' where lower(email) = 'admin@eduhub.com';

-- ---------------------------------------------------------------------------
-- 7. Main super admin for the Velozity deployment: admin@velozityglobal.com.
--    The login is created through the Auth admin API; this makes sure its
--    admins row exists (and is super_admin) even if the account was created
--    before these tables existed.
-- ---------------------------------------------------------------------------
insert into public.admins (id, email, full_name, role)
select u.id, u.email, 'Super Admin', 'super_admin'
from auth.users u
where lower(u.email) = 'admin@velozityglobal.com'
on conflict (id) do update set role = 'super_admin';
delete from public.students
where id in (select id from auth.users where lower(email) = 'admin@velozityglobal.com');
