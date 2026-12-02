'use client'

import { useRef, useState } from 'react'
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
import YouTubeEmbed from '@/components/youtube-embed'
import { fromISTDateTimeLocalInput } from '@/lib/date-utils'
import {
  LESSON_FILES_BUCKET,
  LESSON_FILE_ACCEPT,
  MAX_LESSON_FILE_BYTES,
  formatBytes,
  resourceTypeForFile,
  safeFileName,
} from '@/lib/lesson-files'
import { BookOpen, FileText, Loader2, Plus, UploadCloud, X } from 'lucide-react'

const EMPTY = { title: '', description: '', content: '', videoUrl: '', scheduledAt: '', moduleId: '' }
const SELECT =
  'h-10 w-full rounded-xl border border-input bg-card px-3.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50'

/** "New lesson" button + dialog (replaces the separate new-lesson page). */
export default function NewLessonDialog({
  courseId,
  modules,
}: {
  courseId: string
  modules: { id: string; title: string }[]
}) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState(EMPTY)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [files, setFiles] = useState<File[]>([])
  const [dragOver, setDragOver] = useState(false)
  const [status, setStatus] = useState<string | null>(null)
  const fileInput = useRef<HTMLInputElement>(null)

  const addFiles = (list: FileList | null | undefined) => {
    if (!list) return
    const picked = Array.from(list)
    const tooBig = picked.filter((f) => f.size > MAX_LESSON_FILE_BYTES)
    if (tooBig.length) setError(`${tooBig.map((f) => f.name).join(', ')} is over the 50 MB limit.`)
    else setError(null)
    setFiles((prev) => [...prev, ...picked.filter((f) => f.size <= MAX_LESSON_FILE_BYTES)])
    if (fileInput.current) fileInput.current.value = ''
  }

  const set = (patch: Partial<typeof EMPTY>) => setForm((f) => ({ ...f, ...patch }))
  const onOpenChange = (next: boolean) => {
    if (busy) return
    setOpen(next)
    if (next) {
      setForm(EMPTY)
      setError(null)
      setFiles([])
      setStatus(null)
    }
  }

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    if (!form.title.trim()) return setError('Give the lesson a title.')
    setBusy(true)
    const supabase = createClient()
    const { data: last } = await supabase
      .from('lessons')
      .select('order_index')
      .eq('course_id', courseId)
      .order('order_index', { ascending: false })
      .limit(1)
    const nextOrder = last && last.length > 0 ? last[0].order_index + 1 : 0
    const { data: lesson, error: insertError } = await supabase.from('lessons').insert({
      course_id: courseId,
      title: form.title.trim(),
      description: form.description,
      content: form.content,
      video_url: form.videoUrl || null,
      module_id: form.moduleId || null,
      scheduled_at: fromISTDateTimeLocalInput(form.scheduledAt),
      order_index: nextOrder,
    }).select('id').single()
    if (insertError || !lesson) {
      setBusy(false)
      return setError(insertError?.message ?? 'Could not create the lesson.')
    }

    // Upload any attached files and list them as lesson resources.
    const failed: string[] = []
    for (const [i, f] of files.entries()) {
      setStatus(`Uploading ${i + 1} of ${files.length}: ${f.name}`)
      const path = `${courseId}/${lesson.id}/${crypto.randomUUID().slice(0, 8)}-${safeFileName(f.name)}`
      const { error: upErr } = await supabase.storage
        .from(LESSON_FILES_BUCKET)
        .upload(path, f, { contentType: f.type || undefined, upsert: false })
      if (upErr) {
        failed.push(f.name)
        continue
      }
      const { error: resErr } = await supabase.from('lesson_resources').insert({
        lesson_id: lesson.id,
        title: f.name.replace(/\.[^.]+$/, ''),
        resource_type: resourceTypeForFile(f.name),
        file_url: null,
        storage_path: path,
        file_name: f.name,
        file_size: f.size,
      })
      if (resErr) {
        await supabase.storage.from(LESSON_FILES_BUCKET).remove([path])
        failed.push(f.name)
      }
    }
    setBusy(false)
    setStatus(null)
    router.refresh()
    if (failed.length) {
      // The lesson exists; tell the user which files to retry from the lesson page.
      setError(`Lesson created, but these files did not upload: ${failed.join(', ')}. Add them from the lesson's page.`)
      setFiles([])
      return
    }
    setOpen(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button>
          <Plus className="h-4 w-4" />
          New lesson
        </Button>
      </DialogTrigger>
      <DialogContent className="flex max-h-[calc(100dvh-2rem)] flex-col gap-0 overflow-hidden p-0 sm:max-h-[88vh] sm:max-w-2xl">
        <DialogHeader className="shrink-0 px-6 pb-4 pr-12 pt-6 sm:px-7 sm:pt-7">
          <DialogTitle className="flex items-center gap-2">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-primary-tint text-primary">
              <BookOpen className="h-[18px] w-[18px]" />
            </span>
            New lesson
          </DialogTitle>
          <DialogDescription>Attach PDFs or slides now (students can download them), or add them later from the lesson.</DialogDescription>
        </DialogHeader>

        <form onSubmit={save} className="flex min-h-0 flex-1 flex-col">

          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-6 pb-6 pt-1 sm:px-7">
          <div>
            <label htmlFor="nl-title" className="mb-1.5 block text-sm font-medium">
              Title
            </label>
            <Input
              id="nl-title"
              value={form.title}
              onChange={(e) => set({ title: e.target.value })}
              placeholder="e.g. Day 5 — Prompt chaining"
              autoFocus
              required
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="nl-module" className="mb-1.5 block text-sm font-medium">
                Module <span className="font-normal text-muted-foreground">(optional)</span>
              </label>
              <select id="nl-module" value={form.moduleId} onChange={(e) => set({ moduleId: e.target.value })} className={SELECT}>
                <option value="">No module</option>
                {modules.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="nl-when" className="mb-1.5 block text-sm font-medium">
                Class date <span className="font-normal text-muted-foreground">(optional)</span>
              </label>
              <Input
                id="nl-when"
                type="datetime-local"
                value={form.scheduledAt}
                onChange={(e) => set({ scheduledAt: e.target.value })}
              />
            </div>
          </div>

          <div>
            <label htmlFor="nl-video" className="mb-1.5 block text-sm font-medium">
              YouTube video URL <span className="font-normal text-muted-foreground">(optional)</span>
            </label>
            <Input
              id="nl-video"
              type="url"
              value={form.videoUrl}
              onChange={(e) => set({ videoUrl: e.target.value })}
              placeholder="https://youtube.com/watch?v=…"
            />
            <p className="mt-1.5 text-xs text-muted-foreground">Students watch it as an embedded player on the lesson page.</p>
            {form.videoUrl && (
              <div className="mt-3">
                <YouTubeEmbed url={form.videoUrl} title={form.title || 'Lesson video'} />
              </div>
            )}
          </div>

          <div>
            <label htmlFor="nl-desc" className="mb-1.5 block text-sm font-medium">
              Short description
            </label>
            <Textarea
              id="nl-desc"
              value={form.description}
              onChange={(e) => set({ description: e.target.value })}
              placeholder="Brief overview of this lesson…"
              className="min-h-20"
            />
          </div>

          <div>
            <p className="mb-1.5 text-sm font-medium">
              Files for students <span className="font-normal text-muted-foreground">(optional)</span>
            </p>
            <div
              onDragOver={(e) => {
                e.preventDefault()
                setDragOver(true)
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={(e) => {
                e.preventDefault()
                setDragOver(false)
                addFiles(e.dataTransfer.files)
              }}
              onClick={() => fileInput.current?.click()}
              className={`flex cursor-pointer items-center gap-3 rounded-2xl border-2 border-dashed px-4 py-4 transition-colors ${
                dragOver ? 'border-primary bg-primary-tint/50' : 'border-input bg-card hover:border-foreground/25'
              }`}
            >
              <UploadCloud className="h-6 w-6 shrink-0 text-primary" />
              <div className="text-left">
                <p className="text-sm font-medium">Drop PDFs or slides here, or click to browse</p>
                <p className="text-xs text-muted-foreground">PDF, PowerPoint, Word or Excel · up to 50 MB each</p>
              </div>
              <input
                ref={fileInput}
                type="file"
                multiple
                accept={LESSON_FILE_ACCEPT}
                className="hidden"
                onChange={(e) => addFiles(e.target.files)}
              />
            </div>
            {files.length > 0 && (
              <ul className="mt-2 space-y-1.5">
                {files.map((f, i) => (
                  <li key={`${f.name}-${i}`} className="flex items-center gap-2.5 rounded-xl border border-border bg-card px-3 py-2 text-sm">
                    <FileText className="h-4 w-4 shrink-0 text-primary" />
                    <span className="min-w-0 flex-1 truncate">{f.name}</span>
                    <span className="shrink-0 text-xs text-muted-foreground">{formatBytes(f.size)}</span>
                    <button
                      type="button"
                      onClick={() => setFiles((prev) => prev.filter((_, j) => j !== i))}
                      aria-label={`Remove ${f.name}`}
                      className="grid h-6 w-6 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div>
            <label htmlFor="nl-content" className="mb-1.5 block text-sm font-medium">
              Lesson content
            </label>
            <Textarea
              id="nl-content"
              value={form.content}
              onChange={(e) => set({ content: e.target.value })}
              placeholder="Write the main lesson content here."
              className="min-h-36 font-mono text-[13px]"
            />
          </div>

          {status && <p className="text-sm text-muted-foreground">{status}</p>}
          {error && <p className="text-sm text-destructive">{error}</p>}


          </div>
          <DialogFooter className="shrink-0 gap-2 border-t border-border bg-card px-6 py-4 sm:px-7">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={busy}>
              Cancel
            </Button>
            <Button type="submit" disabled={busy}>
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
              {files.length ? `Create lesson & upload ${files.length}` : 'Create lesson'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
