-- ============================================================================
-- Lesson files: upload PDFs / slides to a lesson; students download them.
--   * Private Storage bucket "lesson-files" (50 MB per file)
--   * Object path: <course_id>/<lesson_id>/<random>-<file name>
--   * Company users upload/delete only in courses they manage;
--     students read only files of their own course.
-- ============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'lesson-files',
  'lesson-files',
  false,
  52428800,
  array[
    'application/pdf',
    'application/vnd.ms-powerpoint',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/zip'
  ]
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- First path segment is the course id. Non-UUID folders simply never match.
create or replace function public.storage_course_id(object_name text)
returns uuid language plpgsql immutable as $$
begin
  return (storage.foldername(object_name))[1]::uuid;
exception when others then
  return null;
end;
$$;

drop policy if exists "lesson files read" on storage.objects;
drop policy if exists "lesson files upload" on storage.objects;
drop policy if exists "lesson files update" on storage.objects;
drop policy if exists "lesson files delete" on storage.objects;

create policy "lesson files read"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'lesson-files'
    and (
      public.can_manage_course(public.storage_course_id(name))
      or public.storage_course_id(name) = public.my_course_id()
    )
  );
create policy "lesson files upload"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'lesson-files' and public.can_manage_course(public.storage_course_id(name)));
create policy "lesson files update"
  on storage.objects for update to authenticated
  using (bucket_id = 'lesson-files' and public.can_manage_course(public.storage_course_id(name)))
  with check (bucket_id = 'lesson-files' and public.can_manage_course(public.storage_course_id(name)));
create policy "lesson files delete"
  on storage.objects for delete to authenticated
  using (bucket_id = 'lesson-files' and public.can_manage_course(public.storage_course_id(name)));

-- Resource rows can now point at an uploaded file instead of a URL.
alter table public.lesson_resources add column if not exists storage_path text;
alter table public.lesson_resources add column if not exists file_name    text;
alter table public.lesson_resources add column if not exists file_size    bigint;
