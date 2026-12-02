-- The admin panel moved from /admin/* to /company/*.
-- 1. New submission alerts link to the new address.
create or replace function public.on_submission_insert()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.activity_log (student_id, type, detail, xp_delta)
  values (new.student_id, 'assignment_submitted',
          jsonb_build_object('assignment_id', new.assignment_id), 5);

  insert into public.notifications (recipient_id, type, title, body, link)
  select a.id, 'submission', 'New assignment submission',
         'A student submitted work for review.',
         '/company/assignments/' || new.assignment_id::text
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

-- 2. Existing notification links point at the new address too.
update public.notifications
   set link = '/company' || substr(link, length('/admin') + 1)
 where link = '/admin' or link like '/admin/%';
