'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import EmptyState from '@/components/empty-state'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import Link from 'next/link'
import { Pencil, Trash, Layers, ChevronRight, BookOpen, Plus } from 'lucide-react'

interface Module {
  id: string
  title: string
  order_index: number
}

interface Lesson {
  id: string
  title: string
  is_published: boolean
  order_index: number
  module_id: string | null
}

/**
 * Create / rename / delete modules — the lesson groupings within a course.
 * Each module expands to show the lessons it contains.
 */
export default function ModuleManager({
  courseId,
  modules: initial,
  lessons = [],
}: {
  courseId: string
  modules: Module[]
  lessons?: Lesson[]
}) {
  const supabase = createClient()
  const router = useRouter()
  const [modules, setModules] = useState(initial)
  const [title, setTitle] = useState('')
  const [busy, setBusy] = useState(false)
  // One dialog for both "Add module" and "Rename" (editing = the module being renamed).
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<Module | null>(null)
  const [dialogError, setDialogError] = useState<string | null>(null)

  const openAdd = () => {
    setEditing(null)
    setTitle('')
    setDialogError(null)
    setDialogOpen(true)
  }
  const openRename = (m: Module) => {
    setEditing(m)
    setTitle(m.title)
    setDialogError(null)
    setDialogOpen(true)
  }
  const [expanded, setExpanded] = useState<Set<string>>(new Set())

  const toggle = (id: string) =>
    setExpanded((prev) => {
      const next = new Set(prev)
      if (next.has(id)) {
        next.delete(id)
      } else {
        next.add(id)
      }
      return next
    })

  const lessonsFor = (moduleId: string) =>
    lessons
      .filter((l) => l.module_id === moduleId)
      .sort((a, b) => a.order_index - b.order_index)

  const ungrouped = lessons
    .filter((l) => !l.module_id || !modules.some((m) => m.id === l.module_id))
    .sort((a, b) => a.order_index - b.order_index)

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) {
      setDialogError('Give the module a name.')
      return
    }
    if (editing) {
      setBusy(true)
      const { error } = await supabase.from('modules').update({ title: title.trim() }).eq('id', editing.id)
      setBusy(false)
      if (error) {
        setDialogError(error.message)
        return
      }
      setModules(modules.map((x) => (x.id === editing.id ? { ...x, title: title.trim() } : x)))
      setDialogOpen(false)
      router.refresh()
      return
    }
    setBusy(true)
    const nextOrder = modules.length
      ? Math.max(...modules.map(m => m.order_index)) + 1
      : 0
    const { data, error } = await supabase
      .from('modules')
      .insert({ course_id: courseId, title: title.trim(), order_index: nextOrder })
      .select()
      .single()
    setBusy(false)
    if (error || !data) {
      setDialogError(error?.message ?? 'Could not add the module.')
      return
    }
    setModules([...modules, data])
    setTitle('')
    setDialogOpen(false)
    router.refresh()
  }

  const rename = (m: Module) => openRename(m)

  const remove = async (id: string) => {
    if (!confirm('Delete this module? Its lessons stay but become ungrouped.')) return
    await supabase.from('modules').delete().eq('id', id)
    setModules(modules.filter(m => m.id !== id))
    router.refresh()
  }

  const sortedModules = modules.slice().sort((a, b) => a.order_index - b.order_index)

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          {modules.length} module{modules.length === 1 ? '' : 's'} · group lessons into sections
        </p>
        <Button onClick={openAdd} className="shrink-0">
          <Plus className="h-4 w-4" />
          Add module
        </Button>
      </div>

      <Dialog open={dialogOpen} onOpenChange={(o) => !busy && setDialogOpen(o)}>
        <DialogContent className="flex max-h-[calc(100dvh-2rem)] flex-col gap-0 overflow-hidden p-0 sm:max-h-[88vh] sm:max-w-md">
          <DialogHeader className="shrink-0 px-6 pb-4 pr-12 pt-6 sm:px-7 sm:pt-7">
            <DialogTitle>{editing ? 'Rename module' : 'Add module'}</DialogTitle>
            <DialogDescription>
              Modules group lessons into sections, e.g. “Module 1: Foundations”.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={save} className="flex min-h-0 flex-1 flex-col">
            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-6 pb-6 pt-1 sm:px-7">
            <div>
              <label htmlFor="module-title" className="mb-1.5 block text-sm font-medium">
                Module name
              </label>
              <Input
                id="module-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Module 1: Foundations"
                autoFocus
              />
            </div>
            {dialogError && <p className="text-sm text-destructive">{dialogError}</p>}
            </div>
            <DialogFooter className="shrink-0 gap-2 border-t border-border bg-card px-6 py-4 sm:px-7">
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)} disabled={busy}>
                Cancel
              </Button>
              <Button type="submit" disabled={busy}>
                {editing ? 'Save name' : (
                  <>
                    <Plus className="h-4 w-4" />
                    Add module
                  </>
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {sortedModules.length > 0 ? (
        <div className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card shadow-premium">
          {sortedModules.map((m, mi) => {
            const moduleLessons = lessonsFor(m.id)
            const isOpen = expanded.has(m.id)
            return (
              <div key={m.id}>
                <div className="flex min-h-16 items-center gap-3 px-3 py-3 sm:px-5">
                  <button
                    type="button"
                    onClick={() => toggle(m.id)}
                    aria-expanded={isOpen}
                    className="flex min-w-0 flex-1 items-center gap-3 text-left"
                  >
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-primary-tint text-sm font-semibold tabular-nums text-primary">
                      {mi + 1}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{m.title}</span>
                      <span className="block text-xs text-muted-foreground">
                        {moduleLessons.length} lesson{moduleLessons.length !== 1 ? 's' : ''}
                      </span>
                    </span>
                    <ChevronRight
                      className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform ${
                        isOpen ? 'rotate-90' : ''
                      }`}
                    />
                  </button>
                  <div className="flex shrink-0 items-center gap-0.5">
                    <Button variant="ghost" size="icon-sm" onClick={() => rename(m)} title="Rename" aria-label="Rename module">
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => remove(m.id)}
                      title="Delete"
                      aria-label="Delete module"
                      className="text-muted-foreground hover:text-destructive"
                    >
                      <Trash className="h-4 w-4" />
                    </Button>
                  </div>
                </div>

                {isOpen && (
                  <div className="space-y-1 border-t border-border bg-surface px-3 py-3 sm:px-5 sm:pl-[4.25rem]">
                    {moduleLessons.length > 0 ? (
                      moduleLessons.map((l, i) => (
                        <LessonLink key={l.id} lesson={l} label={`Lesson ${i + 1}: ${l.title}`} />
                      ))
                    ) : (
                      <p className="py-1 text-sm text-muted-foreground">
                        No lessons in this module yet — assign one from a lesson&apos;s edit page.
                      </p>
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      ) : (
        <EmptyState
          icon={Layers}
          title="No modules yet"
          description="Add modules to group your lessons, then pick a module when creating or editing a lesson."
        />
      )}

      {ungrouped.length > 0 && (
        <div className="rounded-2xl border border-border bg-card p-3 shadow-premium sm:p-4">
          <p className="mb-2 flex items-center gap-2 px-1 text-sm font-medium text-muted-foreground">
            <Layers className="h-4 w-4" />
            Ungrouped lessons ({ungrouped.length})
          </p>
          <div className="space-y-1">
            {ungrouped.map((l) => (
              <LessonLink key={l.id} lesson={l} label={l.title} />
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

function LessonLink({ lesson, label }: { lesson: Lesson; label: string }) {
  return (
    <Link
      href={`/company/lessons/${lesson.id}`}
      className="flex items-center justify-between gap-3 rounded-lg px-2 py-2 text-sm transition-colors hover:bg-muted"
    >
      <span className="flex min-w-0 items-center gap-2">
        <BookOpen className="h-4 w-4 shrink-0 text-muted-foreground" />
        <span className="truncate">{label}</span>
      </span>
      <span
        className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${
          lesson.is_published
            ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
            : 'bg-muted text-muted-foreground'
        }`}
      >
        {lesson.is_published ? 'Published' : 'Draft'}
      </span>
    </Link>
  )
}
