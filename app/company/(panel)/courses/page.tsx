import { createClient } from '@/lib/supabase/server'
import { Button } from '@/components/ui/button'
import Link from 'next/link'
import { Archive, ArrowRight, BookOpen } from 'lucide-react'
import PageHeader from '@/components/page-header'
import EmptyState from '@/components/empty-state'
import NewCourseDialog from '@/components/admin/new-course-dialog'
import DeleteCourseDialog from '@/components/admin/delete-course-dialog'
import EditCourseDialog from '@/components/admin/edit-course-dialog'
import ArchiveCourseButton from '@/components/admin/archive-course-button'
import { cn } from '@/lib/utils'
import { getAdminContext } from '@/lib/admin-access'

export const dynamic = 'force-dynamic'

export default async function AdminCoursesPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string }>
}) {
  const showArchived = (await searchParams).view === 'archived'
  const supabase = await createClient()
  const ctx = await getAdminContext()
  const isSuper = ctx?.isSuperAdmin ?? false

  const { data: allCourses } = await supabase
    .from('courses')
    .select(
      `
      id,
      title,
      description,
      duration_weeks,
      order_index,
      is_archived,
      lessons (id),
      assignments (id),
      students (id),
      batches (id)
    `
    )
    .order('order_index', { ascending: true })

  const activeCount = (allCourses ?? []).filter((c: any) => !c.is_archived).length
  const archivedCount = (allCourses ?? []).length - activeCount
  const courses = (allCourses ?? []).filter((c: any) => !!c.is_archived === showArchived)
  const count = activeCount

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <PageHeader
        title="Courses"
        description={`${count} active course${count !== 1 ? 's' : ''} ${isSuper ? 'on the platform' : 'assigned to you'}`}
        actions={<NewCourseDialog className="w-full sm:w-auto" />}
      />

      <nav aria-label="Course status" className="mb-6 inline-flex rounded-full bg-muted p-1 text-sm">
        {[
          { label: 'Active', n: activeCount, href: '/company/courses', on: !showArchived },
          { label: 'Archived', n: archivedCount, href: '/company/courses?view=archived', on: showArchived },
        ].map((t) => (
          <Link
            key={t.label}
            href={t.href}
            aria-current={t.on ? 'page' : undefined}
            className={cn(
              'inline-flex items-center gap-2 rounded-full px-4 py-1.5 font-medium transition-colors',
              t.on ? 'bg-card text-foreground shadow-premium' : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {t.label}
            <span
              className={cn(
                'rounded-full px-1.5 text-xs tabular-nums',
                t.on ? 'bg-primary-tint text-primary' : 'bg-background text-muted-foreground',
              )}
            >
              {t.n}
            </span>
          </Link>
        ))}
      </nav>

      {courses.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 xl:grid-cols-3">
          {courses.map((course: any) => (
            <div
              key={course.id}
              className={cn(
                'flex flex-col rounded-2xl border border-border bg-card p-5 shadow-premium transition-shadow hover:shadow-premium-hover',
                course.is_archived && 'bg-surface',
              )}
            >
              <div className="flex items-start gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary-tint text-primary">
                  <BookOpen className="h-5 w-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <Link
                    href={`/company/course-management/${course.id}`}
                    className="line-clamp-2 font-semibold leading-snug hover:underline"
                  >
                    {course.title}
                  </Link>
                  <p className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    {course.duration_weeks ? <span>{course.duration_weeks} weeks</span> : null}
                    {course.is_archived && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-border bg-muted px-2 py-0.5 font-medium text-foreground/70">
                        <Archive className="h-3 w-3" />
                        Archived
                      </span>
                    )}
                  </p>
                </div>
                <div className="-mr-1.5 -mt-1 flex shrink-0 items-center gap-0.5">
                  <EditCourseDialog
                    course={{
                      id: course.id,
                      title: course.title,
                      description: course.description,
                      duration_weeks: course.duration_weeks,
                    }}
                  />
                  {isSuper && (
                    <ArchiveCourseButton
                      course={{ id: course.id, title: course.title, is_archived: !!course.is_archived }}
                    />
                  )}
                  {isSuper && (
                  <DeleteCourseDialog
                    course={{ id: course.id, title: course.title }}
                    summary={{
                      lessons: course.lessons?.length || 0,
                      assignments: course.assignments?.length || 0,
                      batches: course.batches?.length || 0,
                      students: course.students?.length || 0,
                    }}
                    variant="icon"
                  />
                  )}
                </div>
              </div>
              <p className="mt-3 line-clamp-2 min-h-[2.5rem] text-sm text-muted-foreground">
                {course.description || 'No description yet.'}
              </p>

              <div className="mt-4 grid grid-cols-4 divide-x divide-border rounded-xl border border-border bg-surface">
                {[
                  { label: 'Lessons', value: course.lessons?.length || 0 },
                  { label: 'Assign.', full: 'Assignments', value: course.assignments?.length || 0 },
                  { label: 'Batches', value: course.batches?.length || 0 },
                  { label: 'Students', value: course.students?.length || 0 },
                ].map((s) => (
                  <div key={s.label} className="px-2 py-2.5 text-center" title={s.full || s.label}>
                    <p className="text-base font-semibold tabular-nums leading-tight">{s.value}</p>
                    <p className="truncate text-[11px] text-muted-foreground">{s.label}</p>
                  </div>
                ))}
              </div>

              <div className="mt-4 flex flex-1 items-end">
                <Button asChild variant="outline" className="w-full">
                  <Link href={`/company/course-management/${course.id}`}>
                    Manage course
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
              </div>
            </div>
          ))}
        </div>
      ) : showArchived ? (
        <EmptyState
          icon={Archive}
          title="No archived courses"
          description="Courses you archive appear here. Nothing is deleted, and you can restore them any time."
        />
      ) : (
        <EmptyState
          icon={BookOpen}
          title="No courses yet"
          description={
            isSuper
              ? 'Create your first course to get started.'
              : 'Create a course, or ask the super admin to assign you one.'
          }
          action={<NewCourseDialog label="Create Course" />}
        />
      )}
    </div>
  )
}
