'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { LESSON_FILES_BUCKET } from '@/lib/lesson-files'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { AlertTriangle, Loader2, Trash2 } from 'lucide-react'

export interface DeleteCourseSummary {
  lessons: number
  assignments: number
  batches: number
  students: number
}

/**
 * Permanently delete a course (super admins only; RLS enforces it).
 * Lessons, assignments, quizzes, batches, schedule and progress are removed by
 * the database cascade; students stay on the platform but are unassigned.
 * Uploaded lesson files are removed from Storage first.
 */
export default function DeleteCourseDialog({
  course,
  summary,
  variant = 'button',
  redirectTo,
}: {
  course: { id: string; title: string }
  summary?: DeleteCourseSummary
  /** 'icon' = small trash button for course cards; 'button' = full red button. */
  variant?: 'icon' | 'button'
  /** Where to go after deleting (defaults to refreshing the current page). */
  redirectTo?: string
}) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [typed, setTyped] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const matches = typed.trim().toLowerCase() === course.title.trim().toLowerCase()

  const onOpenChange = (next: boolean) => {
    if (busy) return
    setOpen(next)
    if (next) {
      setTyped('')
      setError(null)
    }
  }

  const remove = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!matches) return
    setBusy(true)
    setError(null)
    const supabase = createClient()

    // 1. Uploaded lesson files (the database cascade can't reach Storage).
    const { data: lessons } = await supabase.from('lessons').select('id').eq('course_id', course.id)
    const lessonIds = (lessons ?? []).map((l) => l.id)
    if (lessonIds.length) {
      const { data: files } = await supabase
        .from('lesson_resources')
        .select('storage_path')
        .in('lesson_id', lessonIds)
        .not('storage_path', 'is', null)
      const paths = (files ?? []).map((f) => f.storage_path as string)
      if (paths.length) await supabase.storage.from(LESSON_FILES_BUCKET).remove(paths)
    }

    // 2. The course itself. select() confirms a row was really deleted —
    //    RLS silently deletes nothing for someone without permission.
    const { data: deleted, error: dbError } = await supabase
      .from('courses')
      .delete()
      .eq('id', course.id)
      .select('id')

    if (dbError || !deleted?.length) {
      setBusy(false)
      setError(dbError?.message ?? 'Only a super admin can delete a course.')
      return
    }

    setBusy(false)
    setOpen(false)
    if (redirectTo) router.push(redirectTo)
    router.refresh()
  }

  const items = summary
    ? [
        `${summary.lessons} lesson${summary.lessons === 1 ? '' : 's'} and their files`,
        `${summary.assignments} assignment${summary.assignments === 1 ? '' : 's'} and submissions`,
        `${summary.batches} batch${summary.batches === 1 ? '' : 'es'}, quizzes, schedule and progress`,
      ]
    : ['All lessons and their files', 'Assignments and submissions', 'Batches, quizzes, schedule and progress']

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        {variant === 'icon' ? (
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={`Delete ${course.title}`}
            title="Delete course"
            className="shrink-0 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        ) : (
          <Button variant="destructive">
            <Trash2 className="h-4 w-4" />
            Delete course
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="flex max-h-[calc(100dvh-2rem)] flex-col gap-0 overflow-hidden p-0 sm:max-h-[88vh] sm:max-w-md">
        <DialogHeader className="shrink-0 px-6 pb-4 pr-12 pt-6 sm:px-7 sm:pt-7">
          <span className="mb-2 grid h-10 w-10 place-items-center rounded-xl bg-destructive/10 text-destructive">
            <AlertTriangle className="h-5 w-5" />
          </span>
          <DialogTitle>Delete this course?</DialogTitle>
          <DialogDescription>
            <span className="font-medium text-foreground">{course.title}</span> will be permanently deleted. This
            cannot be undone.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={remove} className="flex min-h-0 flex-1 flex-col">
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-6 pb-6 pt-1 sm:px-7">
            <div className="rounded-xl border border-border bg-surface p-4 text-sm">
              <p className="mb-2 font-medium">This also deletes:</p>
              <ul className="list-disc space-y-1 pl-5 text-muted-foreground">
                {items.map((i) => (
                  <li key={i}>{i}</li>
                ))}
              </ul>
              {summary && summary.students > 0 && (
                <p className="mt-3 text-muted-foreground">
                  {summary.students} student{summary.students === 1 ? '' : 's'} keep their account but will no
                  longer be on a course.
                </p>
              )}
            </div>
            <div>
              <label htmlFor={`confirm-${course.id}`} className="mb-1.5 block text-sm font-medium">
                Type the course name to confirm
              </label>
              <Input
                id={`confirm-${course.id}`}
                value={typed}
                onChange={(e) => setTyped(e.target.value)}
                placeholder={course.title}
                autoComplete="off"
                autoFocus
              />
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
          </div>
          <DialogFooter className="shrink-0 gap-2 border-t border-border bg-card px-6 py-4 sm:px-7">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={busy}>
              Cancel
            </Button>
            <Button type="submit" variant="destructive" disabled={!matches || busy}>
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
              {busy ? 'Deleting…' : 'Delete course'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
