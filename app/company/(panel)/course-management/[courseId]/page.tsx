import { createClient } from '@/lib/supabase/server'
import { getAdminContext } from '@/lib/admin-access'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import Link from 'next/link'
import { Plus, Pencil, Trophy, BarChart3, BookOpen, FileText, ListChecks, Layers, Users } from 'lucide-react'
import PageHeader from '@/components/page-header'
import StatCard from '@/components/stat-card'
import EmptyState from '@/components/empty-state'
import LessonManager from '@/components/dashboard/lesson-manager'
import AssignmentManager from '@/components/dashboard/assignment-manager'
import { formatISTShortDateTime } from '@/lib/date-utils'
import CourseSettingsForm from '@/components/admin/course-settings-form'
import BatchManager from '@/components/admin/batch-manager'
import NewLessonDialog from '@/components/admin/new-lesson-dialog'
import NewAssignmentDialog from '@/components/admin/new-assignment-dialog'
import { batchLabel } from '@/lib/batches'
import ModuleManager from '@/components/admin/module-manager'
import ScheduleManager from '@/components/admin/schedule-manager'
import LeaderboardTable from '@/components/leaderboard-table'
import CoursePlayground from '@/components/course-playground'
import CourseSwitcher from '@/components/admin/course-switcher'

interface PageProps {
  params: Promise<{ courseId: string }>
}

export default async function CourseEditorPage({ params }: PageProps) {
  const { courseId } = await params
  const supabase = await createClient()
  const adminCtx = await getAdminContext()
  const { data: courseRows, error: coursesError } = await supabase
    .from('courses')
    .select('id, title, is_archived')
    .order('order_index', { ascending: true })
    .order('id', { ascending: true })

  if (coursesError) throw new Error('Unable to load courses. Please try again.')
  // Active courses first; archived ones stay reachable but are labelled.
  const availableCourses = [...(courseRows ?? [])]
    .sort((a: any, b: any) => Number(!!a.is_archived) - Number(!!b.is_archived))
    .map((c: any) => ({ id: c.id, title: c.is_archived ? `${c.title} (Archived)` : c.title }))
  const {
    data: { user },
  } = await supabase.auth.getUser()

  const { data: admin } = user
    ? await supabase
        .from('admins')
        .select('full_name')
        .eq('id', user.id)
        .maybeSingle()
    : { data: null }

  const { data: course } = await supabase
    .from('courses')
    .select(
      `
      id, title, description, duration_weeks,
      modules ( id, title, order_index ),
      lessons ( id, title, is_published, order_index, module_id, scheduled_at ),
      assignments ( id, title, is_published, order_index, due_date ),
      quizzes ( id, title, is_published, due_date ),
      students ( id, full_name, email, xp, streak, batch_id ),
      batches ( id, number, name, students ( id ) )
    `
    )
    .eq('id', courseId)
    .maybeSingle()

  if (!course) {
    return (
      <div className="p-4 sm:p-6 lg:p-8">
        <PageHeader
          title="Course Management"
          back={{ href: '/company/courses', label: 'All courses' }}
          actions={<CourseSwitcher courses={availableCourses || []} courseId="" />}
        />
        <EmptyState
          icon={BookOpen}
          title="This course doesn't exist"
          description="It may have been deleted, or you don't have access to it."
        />
      </div>
    )
  }

  // Course-wide schedule events (admin-created — owner_student_id is null).
  const { data: scheduleEvents } = await supabase
    .from('calendar_events')
    .select('id, title, description, event_type, starts_at, ends_at')
    .eq('course_id', courseId)
    .is('owner_student_id', null)
    .order('starts_at', { ascending: true })

  const modules = course.modules?.sort((a: any, b: any) => a.order_index - b.order_index) || []
  const lessons = course.lessons?.sort((a, b) => a.order_index - b.order_index) || []
  const assignments = course.assignments?.sort((a, b) => a.order_index - b.order_index) || []
  const quizzes = course.quizzes || []
  const students = course.students || []
  const batches = ((course as any).batches || []).map((b: any) => ({
    id: b.id as string,
    number: b.number as number,
    name: (b.name as string) ?? '',
    student_count: (b.students || []).length as number,
  }))
  const batchOf = (id: string | null) => batches.find((b: any) => b.id === id)
  const leaderboard = [...students].sort(
    (a: any, b: any) => (b.xp ?? 0) - (a.xp ?? 0) || (b.streak ?? 0) - (a.streak ?? 0)
  )

  const placedInBatch = students.filter((st: any) => batchOf(st.batch_id)).length
  const publishedLessons = lessons.filter((l: any) => l.is_published).length
  const publishedAssignments = assignments.filter((a: any) => a.is_published).length
  const publishedQuizzes = quizzes.filter((q: any) => q.is_published).length

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <PageHeader
        back={{ href: '/company/courses', label: 'All courses' }}
        title="Course Management"
        description="Manage lessons, assignments, batches and students in one place."
        actions={<CourseSwitcher courses={availableCourses || []} courseId={courseId} />}
      />

      <div key={courseId} className="space-y-6">
        <div className="min-w-0 border-t border-border pt-6">
          <h2 className="break-words text-xl font-semibold tracking-tight sm:text-2xl">{course.title}</h2>
          <p className="mt-1.5 text-sm text-muted-foreground">
            {course.description || 'No description'}
            {course.duration_weeks ? ` · ${course.duration_weeks} weeks` : ''}
          </p>
        </div>
        {/* Course summary */}
        <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-5">
          <StatCard icon={BookOpen} label="Lessons" value={lessons.length} hint={`${publishedLessons} published`} tone="primary" />
          <StatCard icon={FileText} label="Assignments" value={assignments.length} hint={`${publishedAssignments} published`} tone="info" />
          <StatCard icon={ListChecks} label="Quizzes" value={quizzes.length} hint={`${publishedQuizzes} published`} tone="warning" />
          <StatCard icon={Layers} label="Batches" value={batches.length} hint={`${placedInBatch} placed`} tone="default" />
          <StatCard icon={Users} label="Students" value={students.length} hint="enrolled" tone="success" className="col-span-2 md:col-span-1" />
        </div>

      <Tabs defaultValue="lessons" className="gap-4 sm:gap-6">
        <div className="-mx-4 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0 [scrollbar-width:thin]">
          <TabsList className="w-max min-w-full justify-start sm:min-w-0">
            <TabsTrigger value="lessons" className="flex-none">Lessons <Count n={lessons.length} /></TabsTrigger>
            <TabsTrigger value="modules" className="flex-none">Modules <Count n={modules.length} /></TabsTrigger>
            <TabsTrigger value="assignments" className="flex-none">Assignments <Count n={assignments.length} /></TabsTrigger>
            <TabsTrigger value="quizzes" className="flex-none">Quizzes <Count n={quizzes.length} /></TabsTrigger>
            <TabsTrigger value="batches" className="flex-none">Batches <Count n={batches.length} /></TabsTrigger>
            <TabsTrigger value="students" className="flex-none">Students <Count n={students.length} /></TabsTrigger>
            <TabsTrigger value="schedule" className="flex-none">Schedule <Count n={scheduleEvents?.length || 0} /></TabsTrigger>
            <TabsTrigger value="playground" className="flex-none">Playground</TabsTrigger>
            <TabsTrigger value="leaderboard" className="flex-none">Leaderboard</TabsTrigger>
            <TabsTrigger value="settings" className="flex-none">Settings</TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="lessons">
          <div className="space-y-4">
            <TabToolbar
              title="Lessons"
              description="Publish lessons to make them visible to students."
              action={
                <NewLessonDialog
                  courseId={courseId}
                  modules={modules.map((m: any) => ({ id: m.id, title: m.title }))}
                />
              }
            />
            <LessonManager courseId={courseId} lessons={lessons} />
          </div>
        </TabsContent>

        <TabsContent value="assignments">
          <div className="space-y-4">
            <TabToolbar
              title="Assignments"
              description="Hands-on tasks students submit for review."
              action={
                <NewAssignmentDialog courseId={courseId} />
              }
            />
            <AssignmentManager courseId={courseId} assignments={assignments} />
          </div>
        </TabsContent>

        <TabsContent value="quizzes">
          <div className="space-y-4">
            <TabToolbar
              title="Quizzes"
              description="Multiple-choice quizzes — students earn XP for their score."
              action={
                <Button asChild>
                  <Link href={`/company/courses/${courseId}/new-quiz`}>
                    <Plus className="h-4 w-4" />
                    New quiz
                  </Link>
                </Button>
              }
            />
            {quizzes.length > 0 ? (
              <div className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card shadow-premium">
                {quizzes.map((q: any, i: number) => (
                  <div key={q.id} className="flex min-h-16 flex-wrap items-center gap-3 px-3 py-3 sm:flex-nowrap sm:gap-4 sm:px-5">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-primary-tint text-primary">
                      <ListChecks className="h-4 w-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <Link href={`/company/quizzes/${q.id}`} className="block truncate font-medium hover:underline">
                        {q.title}
                      </Link>
                      <p className="text-xs text-muted-foreground">
                        Quiz {i + 1}
                        {q.due_date ? ` · Due ${formatISTShortDateTime(q.due_date)}` : ''}
                      </p>
                    </div>
                    <PublishPill published={q.is_published} />
                    <div className="flex w-full shrink-0 gap-2 sm:w-auto">
                      <Button asChild variant="outline" size="sm" className="flex-1 sm:flex-none">
                        <Link href={`/company/quizzes/${q.id}/results`}>
                          <BarChart3 className="h-4 w-4" />
                          Results
                        </Link>
                      </Button>
                      <Button asChild variant="outline" size="sm" className="flex-1 sm:flex-none">
                        <Link href={`/company/quizzes/${q.id}`}>
                          <Pencil className="h-4 w-4" />
                          Edit
                        </Link>
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState
                icon={ListChecks}
                title="No quizzes yet"
                description="Create a multiple-choice quiz — students earn XP for their score."
              />
            )}
          </div>
        </TabsContent>

        <TabsContent value="modules">
          <ModuleManager courseId={courseId} modules={modules} lessons={lessons} />
        </TabsContent>

        <TabsContent value="schedule">
          <ScheduleManager courseId={courseId} events={scheduleEvents || []} />
        </TabsContent>

        <TabsContent value="playground">
          {user ? (
            <CoursePlayground
              courseId={courseId}
              role="admin"
              userId={user.id}
              userName={admin?.full_name || 'Instructor'}
            />
          ) : (
            <EmptyState title="Sign in required" description="Log in to use the live playground for this course." />
          )}
        </TabsContent>

        <TabsContent value="batches">
          <BatchManager courseId={course.id} batches={batches} />
        </TabsContent>

        <TabsContent value="students">
          <div className="space-y-4">
            <TabToolbar
              title="Students in this course"
              description={
                <>
                  {students.length} student{students.length !== 1 ? 's' : ''} assigned · assign more from the{' '}
                  <Link href="/company/students" className="text-primary hover:underline">
                    Students
                  </Link>{' '}
                  page
                </>
              }
            />
            {students.length > 0 ? (
              <div className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card shadow-premium">
                {students.map((student: any) => (
                  <div key={student.id} className="flex min-h-16 items-center gap-3 px-3 py-3 sm:gap-4 sm:px-5">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-muted text-xs font-semibold text-muted-foreground">
                      {initials(student.full_name || student.email)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">{student.full_name || 'Unnamed student'}</p>
                      <p className="truncate text-xs text-muted-foreground">{student.email}</p>
                    </div>
                    <span className="hidden shrink-0 sm:inline-flex">
                      {batchOf(student.batch_id) ? (
                        <span className="rounded-full border border-primary/25 bg-primary-tint px-2.5 py-0.5 text-xs font-medium text-primary">
                          {batchLabel(batchOf(student.batch_id)!)}
                        </span>
                      ) : (
                        <span className="rounded-full border border-border px-2.5 py-0.5 text-xs text-muted-foreground">
                          No batch
                        </span>
                      )}
                    </span>
                    <Button asChild variant="outline" size="sm" className="shrink-0">
                      <Link href={`/company/students/${student.id}`}>View</Link>
                    </Button>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState icon={Users} title="No students yet" description="No students are assigned to this course yet." />
            )}
          </div>
        </TabsContent>

        <TabsContent value="leaderboard">
          <Card className="gap-4">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Trophy className="h-4 w-4 text-amber-500" />
                Student leaderboard
              </CardTitle>
              <CardDescription>
                Students in this course ranked by XP — the same ranking students see on
                their dashboard.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <LeaderboardTable
                rows={leaderboard}
                emptyMessage="No students assigned to this course yet."
              />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="settings">
          <CourseSettingsForm
            course={{
              id: course.id,
              title: course.title,
              description: course.description,
              duration_weeks: course.duration_weeks,
            }}
            canDelete={adminCtx?.isSuperAdmin ?? false}
          />
        </TabsContent>
      </Tabs>
      </div>
    </div>
  )
}

function Count({ n }: { n: number }) {
  return (
    <span className="ml-0.5 rounded-full bg-muted px-1.5 text-[11px] font-semibold tabular-nums text-muted-foreground">
      {n}
    </span>
  )
}

function TabToolbar({
  title,
  description,
  action,
}: {
  title: string
  description?: React.ReactNode
  action?: React.ReactNode
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <h2 className="text-base font-semibold">{title}</h2>
        {description && <p className="text-sm text-muted-foreground">{description}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  )
}

function PublishPill({ published }: { published: boolean }) {
  return (
    <span
      className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${
        published ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400' : 'bg-muted text-muted-foreground'
      }`}
    >
      {published ? 'Published' : 'Draft'}
    </span>
  )
}

function initials(name: string | null | undefined) {
  const parts = (name || '?').trim().split(/\s+/).filter(Boolean)
  return ((parts[0]?.[0] || '?') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase()
}
