-- Courses can be archived (finished / no longer running) and restored.
-- Archived courses drop out of the active list and the course pickers, but
-- nothing is deleted and enrolled students keep access to the content.
alter table public.courses add column if not exists is_archived boolean not null default false;
alter table public.courses add column if not exists archived_at timestamptz;
