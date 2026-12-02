import { createClient } from '@/lib/supabase/server'
import CalendarView from '@/components/dashboard/calendar-view'

export const dynamic = 'force-dynamic'

export default async function CalendarPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return null

  const { data: student } = await supabase
    .from('students')
    .select('course_id')
    .eq('id', user.id)
    .maybeSingle()

  // RLS returns course-wide events for the student's course + their own
  // personal events. Assignment due dates are merged in as deadlines.
  const [{ data: events }, { data: assignments }, { data: quizzes }] = await Promise.all([
    supabase
      .from('calendar_events')
      .select('id, title, description, event_type, starts_at, ends_at, owner_student_id')
      .order('starts_at', { ascending: true }),
    supabase
      .from('assignments')
      .select('id, title, due_date')
      .not('due_date', 'is', null),
    supabase
      .from('quizzes')
      .select('id, title, due_date')
      .not('due_date', 'is', null),
  ])
  const deadlines = [
    ...(assignments ?? []).map((a) => ({ ...a, kind: 'assignment' as const })),
    ...(quizzes ?? []).map((q) => ({ ...q, kind: 'quiz' as const })),
  ]

  return (
    <div className="p-4 sm:p-6 lg:p-8 animate-fade-rise">
      <div className="mb-8">
        <h1 className="font-display text-[34px] leading-[1.05] tracking-[-0.015em] text-foreground sm:text-[42px]">Calendar</h1>
        <p className="text-muted-foreground mt-1">
          Upcoming classes, deadlines and your personal study plan
        </p>
      </div>
      <CalendarView
        studentId={user.id}
        courseId={student?.course_id ?? null}
        events={events || []}
        deadlines={deadlines}
      />
    </div>
  )
}
