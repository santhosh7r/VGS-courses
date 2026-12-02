'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { DateTimePicker } from '@/components/ui/datetime-picker'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import CourseCombobox from '@/components/admin/course-combobox'
import { fromISTDateTimeLocalInput } from '@/lib/date-utils'
import { cn } from '@/lib/utils'
import { CalendarPlus, ClipboardList, GraduationCap, Loader2, Plus, Video } from 'lucide-react'

export const EVENT_TYPES = [
  { value: 'class', label: 'Class', icon: GraduationCap },
  { value: 'task', label: 'Task', icon: ClipboardList },
  { value: 'session', label: 'Live session', icon: Video },
] as const

export const eventTypeMeta = (t: string) => EVENT_TYPES.find((x) => x.value === t) ?? EVENT_TYPES[0]

export interface ScheduledEvent {
  id: string
  title: string
  description: string | null
  event_type: string
  starts_at: string
  ends_at: string | null
  course_id?: string | null
}

const EMPTY = { title: '', description: '', event_type: 'class', starts_at: '', ends_at: '', course_id: '' }

/**
 * "Add to schedule" button + dialog. Inside a course page pass `courseId`;
 * on the company calendar pass `courses` so the user picks the course.
 * Times are entered in IST (same as the rest of the platform).
 */
export default function ScheduleEventDialog({
  courseId,
  courses = [],
  onCreated,
  label = 'Add to schedule',
  className,
}: {
  courseId?: string
  courses?: { id: string; title: string }[]
  onCreated?: (e: ScheduledEvent) => void
  label?: string
  className?: string
}) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState(EMPTY)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  // Remount the date pickers each time the dialog opens so they start empty.
  const [formKey, setFormKey] = useState(0)

  const onOpenChange = (next: boolean) => {
    if (busy) return
    setOpen(next)
    if (next) {
      setForm({ ...EMPTY, course_id: courseId ?? (courses.length === 1 ? courses[0].id : '') })
      setError(null)
      setFormKey((k) => k + 1)
    }
  }

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    const targetCourse = courseId ?? form.course_id
    if (!targetCourse) return setError('Choose the course this is for.')
    if (!form.title.trim()) return setError('Add a title.')
    if (!form.starts_at) return setError('Pick a start date and time.')

    setBusy(true)
    const supabase = createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()
    const { data, error: insertError } = await supabase
      .from('calendar_events')
      .insert({
        course_id: targetCourse,
        owner_student_id: null,
        created_by: user?.id ?? null,
        title: form.title.trim(),
        description: form.description.trim() || null,
        event_type: form.event_type,
        starts_at: fromISTDateTimeLocalInput(form.starts_at),
        ends_at: form.ends_at ? fromISTDateTimeLocalInput(form.ends_at) : null,
      })
      .select('id, title, description, event_type, starts_at, ends_at, course_id')
      .single()
    setBusy(false)
    if (insertError || !data) {
      setError(insertError?.message ?? 'Could not add this to the schedule.')
      return
    }
    onCreated?.(data as ScheduledEvent)
    setOpen(false)
    router.refresh()
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button className={className}>
          <Plus className="h-4 w-4" />
          {label}
        </Button>
      </DialogTrigger>
      <DialogContent className="flex max-h-[calc(100dvh-2rem)] flex-col gap-0 overflow-hidden p-0 sm:max-h-[88vh] sm:max-w-lg">
        <DialogHeader className="shrink-0 px-6 pb-4 pr-12 pt-6 sm:px-7 sm:pt-7">
          <DialogTitle className="flex items-center gap-2">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-primary-tint text-primary">
              <CalendarPlus className="h-[18px] w-[18px]" />
            </span>
            Add to schedule
          </DialogTitle>
          <DialogDescription>
            Classes, live sessions and tasks appear on every student&apos;s calendar for that course.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={save} className="flex min-h-0 flex-1 flex-col">

          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-6 pb-6 pt-1 sm:px-7">
          {!courseId && (
            <div>
              <label htmlFor="ev-course" className="mb-1.5 block text-sm font-medium">
                Course
              </label>
              <CourseCombobox
                id="ev-course"
                courses={courses}
                value={form.course_id}
                onChange={(course_id) => setForm((f) => ({ ...f, course_id }))}
              />
            </div>
          )}

          <div>
            <p className="mb-1.5 text-sm font-medium">Type</p>
            <div className="grid grid-cols-3 gap-2">
              {EVENT_TYPES.map((t) => (
                <button
                  key={t.value}
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, event_type: t.value }))}
                  aria-pressed={form.event_type === t.value}
                  className={cn(
                    'flex h-10 items-center justify-center gap-1.5 rounded-xl border text-sm font-medium transition-colors',
                    form.event_type === t.value
                      ? 'border-primary bg-primary-tint text-primary'
                      : 'border-border bg-card hover:border-foreground/25',
                  )}
                >
                  <t.icon className="h-4 w-4" />
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="ev-title" className="mb-1.5 block text-sm font-medium">
              Title
            </label>
            <Input
              id="ev-title"
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              placeholder="e.g. Live class: Prompt chaining"
              autoFocus
            />
          </div>

          <div>
            <label htmlFor="ev-desc" className="mb-1.5 block text-sm font-medium">
              Details <span className="font-normal text-muted-foreground">(optional)</span>
            </label>
            <Textarea
              id="ev-desc"
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              placeholder="What it covers, prep work, meeting link…"
              className="min-h-20"
            />
          </div>

          <div className="space-y-4">
            <div>
              <p className="mb-1.5 text-sm font-medium">Starts</p>
              <DateTimePicker
                key={`s-${formKey}`}
                value={form.starts_at}
                onChange={(v) => setForm((f) => ({ ...f, starts_at: v }))}
              />
            </div>
            <div>
              <p className="mb-1.5 text-sm font-medium">
                Ends <span className="font-normal text-muted-foreground">(optional)</span>
              </p>
              <DateTimePicker
                key={`e-${formKey}`}
                value={form.ends_at}
                onChange={(v) => setForm((f) => ({ ...f, ends_at: v }))}
              />
            </div>
          </div>

          {error && <p className="text-sm text-destructive">{error}</p>}


          </div>
          <DialogFooter className="shrink-0 gap-2 border-t border-border bg-card px-6 py-4 sm:px-7">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={busy}>
              Cancel
            </Button>
            <Button type="submit" disabled={busy}>
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
              Add to schedule
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
