'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Archive, ArchiveRestore, Loader2 } from 'lucide-react'

/**
 * Archive (with a short confirmation) or restore a course. Super admins only.
 * Archiving hides the course from the active list and course pickers; nothing
 * is deleted and enrolled students keep access to its content.
 */
export default function ArchiveCourseButton({
  course,
}: {
  course: { id: string; title: string; is_archived: boolean }
}) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const setArchived = async (archived: boolean) => {
    setBusy(true)
    setError(null)
    const { data, error: dbError } = await createClient()
      .from('courses')
      .update({ is_archived: archived, archived_at: archived ? new Date().toISOString() : null })
      .eq('id', course.id)
      .select('id')
    setBusy(false)
    if (dbError || !data?.length) {
      setError(dbError?.message ?? 'Could not update the course.')
      return false
    }
    router.refresh()
    return true
  }

  if (course.is_archived) {
    return (
      <Button
        variant="ghost"
        size="icon-sm"
        onClick={() => setArchived(false)}
        disabled={busy}
        aria-label={`Restore ${course.title}`}
        title={error ?? 'Restore to active'}
        className="shrink-0 text-muted-foreground hover:bg-muted hover:text-foreground"
      >
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArchiveRestore className="h-4 w-4" />}
      </Button>
    )
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (busy) return
        setOpen(next)
        if (next) setError(null)
      }}
    >
      <DialogTrigger asChild>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={`Archive ${course.title}`}
          title="Archive course"
          className="shrink-0 text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          <Archive className="h-4 w-4" />
        </Button>
      </DialogTrigger>
      <DialogContent className="flex max-h-[calc(100dvh-2rem)] flex-col gap-0 overflow-hidden p-0 sm:max-h-[88vh] sm:max-w-md">
        <DialogHeader className="shrink-0 px-6 pb-4 pr-12 pt-6 sm:px-7 sm:pt-7">
          <span className="mb-2 grid h-10 w-10 place-items-center rounded-xl bg-muted text-foreground">
            <Archive className="h-5 w-5" />
          </span>
          <DialogTitle>Archive this course?</DialogTitle>
          <DialogDescription>
            <span className="font-medium text-foreground">{course.title}</span> moves to the Archived tab.
          </DialogDescription>
        </DialogHeader>
        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-6 pb-6 pt-1 sm:px-7">
          <ul className="list-disc space-y-1 rounded-xl border border-border bg-surface p-4 pl-9 text-sm text-muted-foreground">
            <li>Nothing is deleted. Lessons, assignments, quizzes and progress stay.</li>
            <li>Enrolled students can still open the course content.</li>
            <li>It won&apos;t appear when adding students or assigning staff.</li>
            <li>You can restore it any time.</li>
          </ul>
          {error && <p className="text-sm text-destructive">{error}</p>}
        </div>
        <DialogFooter className="shrink-0 gap-2 border-t border-border bg-card px-6 py-4 sm:px-7">
          <Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={busy}>
            Cancel
          </Button>
          <Button
            type="button"
            onClick={async () => {
              if (await setArchived(true)) setOpen(false)
            }}
            disabled={busy}
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Archive className="h-4 w-4" />}
            Archive course
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
