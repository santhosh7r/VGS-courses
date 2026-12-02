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
import { fromISTDateTimeLocalInput } from '@/lib/date-utils'
import { ClipboardList, Loader2, Plus } from 'lucide-react'

const EMPTY = { title: '', description: '', instructions: '', pointsPossible: '100', dueDate: '' }

/** "New assignment" button + dialog (replaces the separate new-assignment page). */
export default function NewAssignmentDialog({ courseId }: { courseId: string }) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState(EMPTY)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const set = (patch: Partial<typeof EMPTY>) => setForm((f) => ({ ...f, ...patch }))
  const onOpenChange = (next: boolean) => {
    if (busy) return
    setOpen(next)
    if (next) {
      setForm(EMPTY)
      setError(null)
    }
  }

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    if (!form.title.trim()) return setError('Give the assignment a title.')
    const points = Number.parseInt(form.pointsPossible, 10)
    if (!Number.isFinite(points) || points < 0) return setError('Points must be 0 or more.')
    setBusy(true)
    const supabase = createClient()
    const { data: last } = await supabase
      .from('assignments')
      .select('order_index')
      .eq('course_id', courseId)
      .order('order_index', { ascending: false })
      .limit(1)
    const nextOrder = last && last.length > 0 ? last[0].order_index + 1 : 0
    const { error: insertError } = await supabase.from('assignments').insert({
      course_id: courseId,
      title: form.title.trim(),
      description: form.description,
      instructions: form.instructions,
      points_possible: points,
      due_date: fromISTDateTimeLocalInput(form.dueDate),
      order_index: nextOrder,
    })
    setBusy(false)
    if (insertError) return setError(insertError.message)
    setOpen(false)
    router.refresh()
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button>
          <Plus className="h-4 w-4" />
          New assignment
        </Button>
      </DialogTrigger>
      <DialogContent className="flex max-h-[calc(100dvh-2rem)] flex-col gap-0 overflow-hidden p-0 sm:max-h-[88vh] sm:max-w-2xl">
        <DialogHeader className="shrink-0 px-6 pb-4 pr-12 pt-6 sm:px-7 sm:pt-7">
          <DialogTitle className="flex items-center gap-2">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-primary-tint text-primary">
              <ClipboardList className="h-[18px] w-[18px]" />
            </span>
            New assignment
          </DialogTitle>
          <DialogDescription>A hands-on task students submit for review and grading.</DialogDescription>
        </DialogHeader>

        <form onSubmit={save} className="flex min-h-0 flex-1 flex-col">

          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-6 pb-6 pt-1 sm:px-7">
          <div>
            <label htmlFor="na-title" className="mb-1.5 block text-sm font-medium">
              Title
            </label>
            <Input
              id="na-title"
              value={form.title}
              onChange={(e) => set({ title: e.target.value })}
              placeholder="e.g. Day 5 — Build a research assistant prompt"
              autoFocus
              required
            />
          </div>

          <div>
            <label htmlFor="na-desc" className="mb-1.5 block text-sm font-medium">
              Description
            </label>
            <Textarea
              id="na-desc"
              value={form.description}
              onChange={(e) => set({ description: e.target.value })}
              placeholder="Brief overview of the assignment…"
              className="min-h-20"
            />
          </div>

          <div>
            <label htmlFor="na-instr" className="mb-1.5 block text-sm font-medium">
              Instructions
            </label>
            <Textarea
              id="na-instr"
              value={form.instructions}
              onChange={(e) => set({ instructions: e.target.value })}
              placeholder="Step-by-step requirements, what to submit, how it is graded…"
              className="min-h-36"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-[140px_1fr]">
            <div>
              <label htmlFor="na-points" className="mb-1.5 block text-sm font-medium">
                Points
              </label>
              <Input
                id="na-points"
                type="number"
                min={0}
                value={form.pointsPossible}
                onChange={(e) => set({ pointsPossible: e.target.value })}
              />
            </div>
            <div>
              <label htmlFor="na-due" className="mb-1.5 block text-sm font-medium">
                Due date <span className="font-normal text-muted-foreground">(optional)</span>
              </label>
              <Input id="na-due" type="datetime-local" value={form.dueDate} onChange={(e) => set({ dueDate: e.target.value })} />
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
              Create assignment
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
