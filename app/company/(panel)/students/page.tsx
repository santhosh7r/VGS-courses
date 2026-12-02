import { createClient } from '@/lib/supabase/server'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import Link from 'next/link'
import { Users, Flame, Zap } from 'lucide-react'
import StudentCourseAssigner from '@/components/admin/student-course-assigner'
import StudentCreator from '@/components/admin/student-creator'
import { getAdminContext } from '@/lib/admin-access'

export const dynamic = 'force-dynamic'

export default async function AdminStudentsPage() {
  const supabase = await createClient()
  const ctx = await getAdminContext()

  const { data: students } = await supabase
    .from('students')
    .select('id, full_name, email, status, xp, streak, last_active_at, course_id, batch_id')
    .order('xp', { ascending: false })

  const { data: courses } = await supabase
    .from('courses')
    .select('id, title, is_archived')
    .order('order_index', { ascending: true })

  const { data: batchRows } = await supabase
    .from('batches')
    .select('id, course_id, number, name')
    .order('number', { ascending: true })
  const batchList = batchRows || []
  const batchLabelOf = (id: string | null) => {
    const b = batchList.find((x) => x.id === id)
    return b ? `${b.number} · ${b.name || `Batch ${b.number}`}` : null
  }

  const courseList = courses || []
  // Archived courses can't take new students; a student already on one keeps seeing it.
  const activeCourses = courseList.filter((c: any) => !c.is_archived)
  const coursesFor = (currentId: string | null) =>
    courseList.filter((c: any) => !c.is_archived || c.id === currentId)
  const list = students || []
  const activeCount = list.filter((s) => s.status === 'active').length
  const courseTitle = (id: string | null) =>
    courseList.find((c) => c.id === id)?.title ?? null

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-4 sm:space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-[34px] leading-[1.05] tracking-[-0.015em] text-foreground sm:text-[42px]">Students</h1>
          <p className="text-muted-foreground mt-1 sm:mt-2 text-sm sm:text-base">
            {list.length} student{list.length === 1 ? '' : 's'} · {activeCount} active
          </p>
        </div>
        <StudentCreator courses={activeCourses} batches={batchList} requireCourse={!ctx?.isSuperAdmin} />
      </div>

      {list.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="w-5 h-5 text-primary" />
              All Students
            </CardTitle>
            <CardDescription>
              A student can only ever access the course you assign here.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {list.map((student) => (
                <div
                  key={student.id}
                  className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between p-3 sm:p-4 border border-border rounded-lg"
                >
                  <div className="min-w-0 lg:w-64">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-medium truncate">
                        {student.full_name || 'Unnamed student'}
                      </p>
                      <span
                        className={`text-[10px] uppercase tracking-wide px-1.5 py-0.5 rounded ${
                          student.status === 'suspended'
                            ? 'bg-destructive/15 text-destructive'
                            : 'bg-green-600/15 text-green-600'
                        }`}
                      >
                        {student.status}
                      </span>
                    </div>
                    <p className="text-sm text-muted-foreground truncate">{student.email}</p>
                  </div>

                  <div className="flex items-center gap-4 text-sm">
                    <span className="flex items-center gap-1" title="XP">
                      <Zap className="w-4 h-4 text-yellow-500" />
                      {student.xp}
                    </span>
                    <span className="flex items-center gap-1" title="Streak">
                      <Flame className="w-4 h-4 text-primary" />
                      {student.streak}d
                    </span>
                  </div>

                  <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
                    <div className="min-w-0 flex-1 sm:flex-none">
                      <StudentCourseAssigner
                        studentId={student.id}
                        currentCourseId={student.course_id}
                        currentBatchId={student.batch_id}
                        courses={coursesFor(student.course_id)}
                        batches={batchList}
                        allowUnassign={ctx?.isSuperAdmin ?? false}
                      />
                    </div>
                    <Button asChild variant="outline" size="sm" className="shrink-0">
                      <Link href={`/company/students/${student.id}`}>View</Link>
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>No Students Yet</CardTitle>
            <CardDescription>
              Use “Add a Student” above to invite your first student by email.
            </CardDescription>
          </CardHeader>
        </Card>
      )}
    </div>
  )
}
