-- Quizzes get an optional due date. It is a reminder only: students can still
-- take the quiz after it passes; the app just keeps showing the deadline.
alter table public.quizzes add column if not exists due_date timestamptz;
