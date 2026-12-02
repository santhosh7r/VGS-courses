'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

interface Course {
  id: string
  title: string
}

export interface BatchOption {
  id: string
  course_id: string
  number: number
  name: string
}

const SELECT =
  'h-10 w-full rounded-xl border border-input bg-card px-3 text-sm text-foreground outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-60'

/**
 * Per-student course + batch pickers on the company Students page.
 *
 * `students.course_id` grants access to exactly one course; `batch_id` places
 * the student in one batch of that course. Changing the course clears the
 * batch (enforced in the database too). "— No course —" revokes access.
 */
export default function StudentCourseAssigner({
  studentId,
  currentCourseId,
  currentBatchId = null,
  courses,
  batches = [],
  allowUnassign = true,
}: {
  studentId: string
  currentCourseId: string | null
  currentBatchId?: string | null
  courses: Course[]
  batches?: BatchOption[]
  /** Staff can move students between their own courses but not remove access. */
  allowUnassign?: boolean
}) {
  const supabase = createClient()
  const router = useRouter()
  const [courseId, setCourseId] = useState<string>(currentCourseId ?? '')
  const [batchId, setBatchId] = useState<string>(currentBatchId ?? '')
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle')

  const courseBatches = batches
    .filter((b) => b.course_id === courseId)
    .sort((a, b) => a.number - b.number)

  const save = async (patch: { course_id?: string | null; batch_id?: string | null }) => {
    setStatus('saving')
    const { error } = await supabase.from('students').update(patch).eq('id', studentId)
    if (error) {
      setStatus('error')
      return
    }
    setStatus('saved')
    router.refresh()
    setTimeout(() => setStatus('idle'), 2000)
  }

  const onCourse = (next: string) => {
    setCourseId(next)
    setBatchId('')
    save({ course_id: next === '' ? null : next, batch_id: null })
  }

  const onBatch = (next: string) => {
    setBatchId(next)
    save({ batch_id: next === '' ? null : next })
  }

  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-end">
      <select
        value={courseId}
        onChange={(e) => onCourse(e.target.value)}
        disabled={status === 'saving'}
        aria-label="Course"
        className={`${SELECT} sm:w-56`}
      >
        {allowUnassign && <option value="">— No course (no access) —</option>}
        {courses.map((course) => (
          <option key={course.id} value={course.id}>
            {course.title}
          </option>
        ))}
      </select>
      <select
        value={batchId}
        onChange={(e) => onBatch(e.target.value)}
        disabled={status === 'saving' || !courseId || courseBatches.length === 0}
        aria-label="Batch"
        className={`${SELECT} sm:w-52`}
      >
        <option value="">{!courseId ? '—' : courseBatches.length === 0 ? 'No batches yet' : 'No batch'}</option>
        {courseBatches.map((b) => (
          <option key={b.id} value={b.id}>
            {b.number} · {b.name || `Batch ${b.number}`}
          </option>
        ))}
      </select>
      <span className="w-16 shrink-0 text-xs">
        {status === 'saving' && <span className="text-muted-foreground">Saving…</span>}
        {status === 'saved' && <span className="text-green-600">Saved ✓</span>}
        {status === 'error' && <span className="text-destructive">Failed</span>}
      </span>
    </div>
  )
}
