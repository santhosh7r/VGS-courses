'use client'

import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Layers, Loader2, Pencil, Plus, Trash2, Users } from 'lucide-react'

export interface BatchRow {
  id: string
  number: number
  name: string
  student_count: number
}

import { batchLabel } from '@/lib/batches'
export { batchLabel }

/** Add / rename dialog shared by "Add batch" and "Edit". */
function BatchDialog({
  courseId,
  batch,
  suggestedNumber,
  trigger,
}: {
  courseId: string
  batch?: BatchRow
  suggestedNumber: number
  trigger: React.ReactNode
}) {
  const supabase = useMemo(() => createClient(), [])
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [name, setName] = useState(batch?.name ?? '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const onOpenChange = (next: boolean) => {
    if (busy) return
    setOpen(next)
    if (next) {
      setName(batch?.name ?? '')
      setError(null)
    }
  }

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) {
      setError('Give the batch a name, e.g. “Finance & Accounts”.')
      return
    }
    setBusy(true)
    setError(null)

    let dbError: { message: string; code?: string } | null = null
    if (batch) {
      // Editing only renames; the number stays as it is.
      ;({ error: dbError } = await supabase.from('batches').update({ name: name.trim() }).eq('id', batch.id))
    } else {
      // Number is automatic: next after the highest in this course (read fresh,
      // retried if someone else added a batch at the same moment).
      for (let attempt = 0; attempt < 3; attempt++) {
        const { data: last } = await supabase
          .from('batches')
          .select('number')
          .eq('course_id', courseId)
          .order('number', { ascending: false })
          .limit(1)
        const next = (last?.[0]?.number ?? 0) + 1
        ;({ error: dbError } = await supabase
          .from('batches')
          .insert({ course_id: courseId, number: next, name: name.trim() }))
        if (!dbError || dbError.code !== '23505') break
      }
    }
    setBusy(false)
    if (dbError) {
      setError(dbError.message)
      return
    }
    setOpen(false)
    router.refresh()
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="flex max-h-[calc(100dvh-2rem)] flex-col gap-0 overflow-hidden p-0 sm:max-h-[88vh] sm:max-w-md">
        <DialogHeader className="shrink-0 px-6 pb-4 pr-12 pt-6 sm:px-7 sm:pt-7">
          <DialogTitle>{batch ? 'Edit batch' : 'Add batch'}</DialogTitle>
          <DialogDescription>
            Batches split a course into groups, e.g. “Finance &amp; Accounts”.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={save} className="flex min-h-0 flex-1 flex-col">
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-6 pb-6 pt-1 sm:px-7">
          <div>
            <label htmlFor="batch-name" className="mb-1.5 block text-sm font-medium">
              Name
            </label>
            <Input
              id="batch-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Finance & Accounts"
              autoFocus
              required
            />
            <p className="mt-1.5 text-xs text-muted-foreground">
              {batch
                ? `Keeps its number: Batch ${batch.number}.`
                : `Numbered automatically — this will be Batch ${suggestedNumber}.`}
            </p>
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
          </div>
          <DialogFooter className="shrink-0 gap-2 border-t border-border bg-card px-6 py-4 sm:px-7">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={busy}>
              Cancel
            </Button>
            <Button type="submit" disabled={busy}>
              {busy && <Loader2 className="h-4 w-4 animate-spin" />}
              {batch ? 'Save batch' : 'Add batch'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

/** Course → Batches tab. */
export default function BatchManager({ courseId, batches }: { courseId: string; batches: BatchRow[] }) {
  const supabase = useMemo(() => createClient(), [])
  const router = useRouter()
  const sorted = [...batches].sort((a, b) => a.number - b.number)
  const nextNumber = sorted.length ? Math.max(...sorted.map((b) => b.number)) + 1 : 1
  const totalStudents = sorted.reduce((sum, b) => sum + b.student_count, 0)

  const remove = async (id: string) => {
    const { error } = await supabase.from('batches').delete().eq('id', id)
    if (error) alert(error.message)
    router.refresh()
  }

  return (
    <Card>
      <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <CardTitle className="flex items-center gap-2">
            <Layers className="h-5 w-5 text-primary" />
            Batches
          </CardTitle>
          <CardDescription className="mt-1.5">
            {sorted.length} batch{sorted.length === 1 ? '' : 'es'} · {totalStudents} student
            {totalStudents === 1 ? '' : 's'} placed in a batch
          </CardDescription>
        </div>
        <BatchDialog
          courseId={courseId}
          suggestedNumber={nextNumber}
          trigger={
            <Button className="w-full sm:w-auto">
              <Plus className="h-4 w-4" />
              Add batch
            </Button>
          }
        />
      </CardHeader>
      <CardContent>
        {sorted.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border px-6 py-10 text-center">
            <p className="font-medium">No batches yet</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Add batches like “1 · Finance &amp; Accounts” or “2 · Physiotherapy”.
            </p>
          </div>
        ) : (
          <ul className="space-y-2">
            {sorted.map((b) => (
              <li
                key={b.id}
                className="flex items-center gap-4 rounded-2xl border border-border bg-card px-4 py-3"
              >
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary-tint font-display text-lg text-primary">
                  {b.number}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{b.name || `Batch ${b.number}`}</p>
                  <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Users className="h-3.5 w-3.5" />
                    {b.student_count} student{b.student_count === 1 ? '' : 's'}
                  </p>
                </div>
                <BatchDialog
                  courseId={courseId}
                  batch={b}
                  suggestedNumber={nextNumber}
                  trigger={
                    <Button variant="outline" size="sm">
                      <Pencil className="h-3.5 w-3.5" />
                      Edit
                    </Button>
                  }
                />
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Remove ${batchLabel(b)}`}
                      className="text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Remove {batchLabel(b)}?</AlertDialogTitle>
                      <AlertDialogDescription>
                        Its {b.student_count} student{b.student_count === 1 ? '' : 's'} stay in the course
                        and keep all their progress; they just won&apos;t be in a batch.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction
                        onClick={() => remove(b.id)}
                        className="bg-destructive text-white hover:bg-destructive/90"
                      >
                        Remove batch
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}
