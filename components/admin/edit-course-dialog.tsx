'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Loader2, Pencil } from 'lucide-react'

export interface EditableCourse {
  id: string
  title: string
  description: string | null
  duration_weeks: number | null
}

/**
 * Edit a course's name, description and duration in a popup.
 * Super admins can edit any course; staff only the courses assigned to them
 * (Row Level Security enforces this).
 */
export default function EditCourseDialog({ course }: { course: EditableCourse }) {
  const router = useRouter()
  const initial = () => ({
    title: course.title,
    description: course.description ?? '',
    durationWeeks: String(course.duration_weeks ?? ''),
  })
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState(initial)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const onOpenChange = (next: boolean) => {
    if (busy) return
    setOpen(next)
    if (next) {
      setForm(initial())
      setError(null)
    }
  }

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    const title = form.title.trim()
    if (!title) return setError('Give the course a name.')
    const weeks = parseInt(form.durationWeeks, 10)
    if (!Number.isFinite(weeks) || weeks < 1 || weeks > 52) {
      return setError('Duration must be between 1 and 52 weeks.')
    }
    setBusy(true)
    setError(null)
    const { data, error: dbError } = await createClient()
      .from('courses')
      .update({ title, description: form.description.trim() || null, duration_weeks: weeks })
      .eq('id', course.id)
      .select('id')
    setBusy(false)
    if (dbError || !data?.length) {
      return setError(dbError?.message ?? 'You can only edit courses assigned to you.')
    }
    setOpen(false)
    router.refresh()
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={`Edit ${course.title}`}
          title="Edit course"
          className="shrink-0 text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          <Pencil className="h-4 w-4" />
        </Button>
      </DialogTrigger>
      <DialogContent className="flex max-h-[calc(100dvh-2rem)] flex-col gap-0 overflow-hidden p-0 sm:max-h-[88vh] sm:max-w-lg">
        <DialogHeader className="shrink-0 px-6 pb-4 pr-12 pt-6 sm:px-7 sm:pt-7">
          <DialogTitle>Edit course</DialogTitle>
          <DialogDescription>Update the course name, description and duration.</DialogDescription>
        </DialogHeader>
        <form onSubmit={save} className="flex min-h-0 flex-1 flex-col">
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-6 pb-6 pt-1 sm:px-7">
            <div>
              <label htmlFor={`ec-title-${course.id}`} className="mb-1.5 block text-sm font-medium">
                Course name
              </label>
              <Input
                id={`ec-title-${course.id}`}
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                autoFocus
                required
              />
            </div>
            <div>
              <label htmlFor={`ec-desc-${course.id}`} className="mb-1.5 block text-sm font-medium">
                Description <span className="font-normal text-muted-foreground">(optional)</span>
              </label>
              <Textarea
                id={`ec-desc-${course.id}`}
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                placeholder="What this course covers…"
                className="min-h-24"
              />
            </div>
            <div className="max-w-[180px]">
              <label htmlFor={`ec-weeks-${course.id}`} className="mb-1.5 block text-sm font-medium">
                Duration (weeks)
              </label>
              <Input
                id={`ec-weeks-${course.id}`}
                type="number"
                min={1}
                max={52}
                value={form.durationWeeks}
                onChange={(e) => setForm((f) => ({ ...f, durationWeeks: e.target.value }))}
                required
              />
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
          </div>
          <DialogFooter className="shrink-0 gap-2 border-t border-border bg-card px-6 py-4 sm:px-7">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={busy}>
              Cancel
            </Button>
            <Button type="submit" disabled={busy}>
              {busy && <Loader2 className="h-4 w-4 animate-spin" />}
              Save changes
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
