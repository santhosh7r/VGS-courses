import { createClient } from '@/lib/supabase/server'
import { getAdminContext } from '@/lib/admin-access'
import PageHeader from '@/components/page-header'
import CompanyCalendar from '@/components/admin/company-calendar'

export const dynamic = 'force-dynamic'

/**
 * Company calendar: every class, task and live session across the courses the
 * signed-in admin can manage, plus assignment due dates. Staff only see their
 * own courses — Row Level Security scopes every query below.
 */
export default async function CompanyCalendarPage() {
  const supabase = await createClient()
  const ctx = await getAdminContext()

  const [{ data: courses }, { data: events }, { data: assignments }, { data: quizzes }] = await Promise.all([
    supabase.from('courses').select('id, title').order('order_index', { ascending: true }),
    supabase
      .from('calendar_events')
      .select('id, title, description, event_type, starts_at, ends_at, course_id, courses (title)')
      .is('owner_student_id', null)
      .order('starts_at', { ascending: true }),
    supabase
      .from('assignments')
      .select('id, title, due_date, courses (title)')
      .not('due_date', 'is', null),
    supabase
      .from('quizzes')
      .select('id, title, due_date, courses (title)')
      .not('due_date', 'is', null),
  ])

  const calEvents = (events ?? []).map((e: any) => ({
    id: e.id,
    title: e.title,
    description: e.description,
    event_type: e.event_type,
    starts_at: e.starts_at,
    ends_at: e.ends_at,
    course_id: e.course_id,
    course_title: e.courses?.title ?? null,
  }))
  const deadlines = [
    ...(assignments ?? []).map((a: any) => ({
      id: a.id,
      title: a.title,
      due_date: a.due_date,
      course_title: a.courses?.title ?? null,
      kind: 'assignment' as const,
    })),
    ...(quizzes ?? []).map((q: any) => ({
      id: q.id,
      title: q.title,
      due_date: q.due_date,
      course_title: q.courses?.title ?? null,
      kind: 'quiz' as const,
    })),
  ]

  const upcoming = calEvents.filter((e) => new Date(e.ends_at ?? e.starts_at).getTime() >= Date.now()).length

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <PageHeader
        title="Calendar"
        description={`${upcoming} upcoming session${upcoming === 1 ? '' : 's'} across ${
          ctx?.isSuperAdmin ? 'all courses' : 'your courses'
        } · assignment and quiz due dates included`}
      />
      <CompanyCalendar events={calEvents} deadlines={deadlines} courses={courses ?? []} />
    </div>
  )
}
