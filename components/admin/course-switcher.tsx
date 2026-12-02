'use client'

import { useTransition } from 'react'
import { useRouter } from 'next/navigation'
import CourseCombobox, { type CourseOption } from '@/components/admin/course-combobox'

/** Navigate between courses using the same permission-scoped list as Courses. */
export default function CourseSwitcher({
  courses,
  courseId,
}: {
  courses: CourseOption[]
  courseId: string
}) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()

  return (
    <div className="w-full min-w-0 sm:w-80" aria-busy={pending}>
      <label htmlFor="managed-course" className="mb-2 block text-sm font-medium">
        Change course
      </label>
      <fieldset disabled={pending} className="min-w-0 disabled:opacity-60">
        <CourseCombobox
          id="managed-course"
          courses={courses}
          value={courseId}
          onChange={(id) => {
            if (id === courseId) return
            startTransition(() => router.push(`/company/course-management/${encodeURIComponent(id)}`))
          }}
        />
      </fieldset>
      <span className="sr-only" role="status">{pending ? 'Loading course…' : ''}</span>
    </div>
  )
}
