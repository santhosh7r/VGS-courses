import { redirect } from 'next/navigation'
import { BookOpen } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import PageHeader from '@/components/page-header'
import EmptyState from '@/components/empty-state'
import NewCourseDialog from '@/components/admin/new-course-dialog'

export default async function CourseManagementPage() {
  const supabase = await createClient()
  // RLS restricts this to the courses the signed-in administrator can manage.
  const { data: courses, error } = await supabase
    .from('courses')
    .select('id')
    .order('is_archived', { ascending: true })
    .order('order_index', { ascending: true })
    .order('id', { ascending: true })
    .limit(1)

  if (error) throw new Error('Unable to load courses. Please try again.')
  if (courses?.[0]) redirect(`/company/course-management/${courses[0].id}`)

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <PageHeader
        title="Course Management"
        description="Manage lessons, assignments, batches and students in one place."
        back={{ href: '/company/courses', label: 'All courses' }}
      />
      <EmptyState
        icon={BookOpen}
        title="No courses to manage yet"
        description="Create a course, or ask your administrator to assign you one."
        action={<NewCourseDialog label="Create course" />}
      />
    </div>
  )
}
