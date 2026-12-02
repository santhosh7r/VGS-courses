-- Prisma keeps its history in public._prisma_migrations. Everything in the
-- public schema is reachable through Supabase's REST API, so enable RLS with
-- no policies: the anon/authenticated roles see nothing, while Prisma (the
-- postgres owner) is unaffected.
alter table public._prisma_migrations enable row level security;
revoke all on table public._prisma_migrations from anon, authenticated;
