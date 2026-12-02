'use client'

import { useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import ResourceDownload, { type ResourceItem } from '@/components/resource-download'
import {
  LESSON_FILES_BUCKET,
  LESSON_FILE_ACCEPT,
  MAX_LESSON_FILE_BYTES,
  formatBytes,
  resourceTypeForFile,
  safeFileName,
} from '@/lib/lesson-files'
import { cn } from '@/lib/utils'
import { FileUp, Link2, Loader2, Paperclip, Trash2, UploadCloud } from 'lucide-react'

/**
 * Lesson resources: upload PDFs / slides / documents (students download them)
 * or attach a link. Files go to the private "lesson-files" bucket under
 * <courseId>/<lessonId>/… — Storage policies restrict access by course.
 */
export default function LessonResourceManager({
  lessonId,
  courseId,
  resources: initial,
}: {
  lessonId: string
  courseId: string
  resources: ResourceItem[]
}) {
  const router = useRouter()
  const inputRef = useRef<HTMLInputElement>(null)
  const [resources, setResources] = useState(initial)
  const [mode, setMode] = useState<'file' | 'link'>('file')
  const [file, setFile] = useState<File | null>(null)
  const [title, setTitle] = useState('')
  const [url, setUrl] = useState('')
  const [dragOver, setDragOver] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const pickFile = (f: File | null | undefined) => {
    setError(null)
    if (!f) return
    if (f.size > MAX_LESSON_FILE_BYTES) {
      setError(`That file is ${formatBytes(f.size)}. The limit is 50 MB.`)
      return
    }
    setFile(f)
    if (!title.trim()) setTitle(f.name.replace(/\.[^.]+$/, ''))
  }

  const reset = () => {
    setFile(null)
    setTitle('')
    setUrl('')
    if (inputRef.current) inputRef.current.value = ''
  }

  const add = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    const supabase = createClient()

    if (mode === 'file') {
      if (!file) return setError('Choose a PDF, PowerPoint or document to upload.')
      if (!title.trim()) return setError('Give the file a title students will see.')
      setBusy(true)
      const path = `${courseId}/${lessonId}/${crypto.randomUUID().slice(0, 8)}-${safeFileName(file.name)}`
      const { error: upErr } = await supabase.storage
        .from(LESSON_FILES_BUCKET)
        .upload(path, file, { contentType: file.type || undefined, upsert: false })
      if (upErr) {
        setBusy(false)
        return setError(
          /mime|type/i.test(upErr.message)
            ? 'That file type is not allowed. Upload PDF, PowerPoint, Word or Excel files.'
            : upErr.message,
        )
      }
      const { data, error: insErr } = await supabase
        .from('lesson_resources')
        .insert({
          lesson_id: lessonId,
          title: title.trim(),
          resource_type: resourceTypeForFile(file.name),
          file_url: null,
          storage_path: path,
          file_name: file.name,
          file_size: file.size,
        })
        .select('id, title, resource_type, file_url, storage_path, file_name, file_size')
        .single()
      setBusy(false)
      if (insErr || !data) {
        await supabase.storage.from(LESSON_FILES_BUCKET).remove([path])
        return setError(insErr?.message ?? 'Could not save the file.')
      }
      setResources((r) => [...r, data as ResourceItem])
      reset()
      router.refresh()
      return
    }

    // Link mode
    if (!title.trim() || !url.trim()) return setError('Give the link a title and a URL.')
    setBusy(true)
    const { data, error: insErr } = await supabase
      .from('lesson_resources')
      .insert({ lesson_id: lessonId, title: title.trim(), resource_type: 'link', file_url: url.trim() })
      .select('id, title, resource_type, file_url, storage_path, file_name, file_size')
      .single()
    setBusy(false)
    if (insErr || !data) return setError(insErr?.message ?? 'Could not save the link.')
    setResources((r) => [...r, data as ResourceItem])
    reset()
    router.refresh()
  }

  const remove = async (res: ResourceItem) => {
    if (!confirm(`Remove “${res.title}”? Students will no longer see it.`)) return
    const supabase = createClient()
    if (res.storage_path) await supabase.storage.from(LESSON_FILES_BUCKET).remove([res.storage_path])
    await supabase.from('lesson_resources').delete().eq('id', res.id)
    setResources((r) => r.filter((x) => x.id !== res.id))
    router.refresh()
  }

  return (
    <Card className="max-w-3xl">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Paperclip className="h-5 w-5 text-primary" />
          Files &amp; resources
        </CardTitle>
        <CardDescription>
          Upload PDFs or slides for students to download, or attach a link.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        {/* Existing resources */}
        {resources.length > 0 ? (
          <ul className="space-y-2">
            {resources.map((r) => (
              <li key={r.id} className="flex items-center gap-2">
                <ResourceDownload resource={r} className="flex-1" />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => remove(r)}
                  aria-label={`Remove ${r.title}`}
                  className="shrink-0 text-muted-foreground hover:text-destructive"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">No files yet.</p>
        )}

        {/* Add new */}
        <form onSubmit={add} className="space-y-4 rounded-2xl border border-border bg-surface p-4">
          <div className="inline-flex rounded-full bg-muted p-1 text-sm">
            {(
              [
                ['file', 'Upload file', FileUp],
                ['link', 'Add link', Link2],
              ] as const
            ).map(([m, label, Icon]) => (
              <button
                key={m}
                type="button"
                onClick={() => {
                  setMode(m)
                  setError(null)
                }}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 font-medium transition-colors',
                  mode === m ? 'bg-card text-foreground shadow-premium' : 'text-muted-foreground hover:text-foreground',
                )}
              >
                <Icon className="h-4 w-4" />
                {label}
              </button>
            ))}
          </div>

          {mode === 'file' ? (
            <div
              onDragOver={(e) => {
                e.preventDefault()
                setDragOver(true)
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={(e) => {
                e.preventDefault()
                setDragOver(false)
                pickFile(e.dataTransfer.files?.[0])
              }}
              onClick={() => inputRef.current?.click()}
              className={cn(
                'flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-4 py-7 text-center transition-colors',
                dragOver ? 'border-primary bg-primary-tint/50' : 'border-input bg-card hover:border-foreground/25',
              )}
            >
              <UploadCloud className="mb-2 h-7 w-7 text-primary" />
              {file ? (
                <>
                  <p className="text-sm font-medium">{file.name}</p>
                  <p className="text-xs text-muted-foreground">{formatBytes(file.size)} · click to change</p>
                </>
              ) : (
                <>
                  <p className="text-sm font-medium">Drop a file here or click to browse</p>
                  <p className="text-xs text-muted-foreground">PDF, PowerPoint, Word or Excel · up to 50 MB</p>
                </>
              )}
              <input
                ref={inputRef}
                type="file"
                accept={LESSON_FILE_ACCEPT}
                className="hidden"
                onChange={(e) => pickFile(e.target.files?.[0])}
              />
            </div>
          ) : (
            <Input type="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://…" />
          )}

          <div>
            <label htmlFor="res-title" className="mb-1.5 block text-sm font-medium">
              Title students will see
            </label>
            <Input
              id="res-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={mode === 'file' ? 'e.g. Day 3 slides' : 'e.g. Prompting guide'}
            />
          </div>

          {error && <p className="text-sm text-destructive">{error}</p>}

          <Button type="submit" disabled={busy}>
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : mode === 'file' ? <FileUp className="h-4 w-4" /> : <Link2 className="h-4 w-4" />}
            {busy ? (mode === 'file' ? 'Uploading…' : 'Saving…') : mode === 'file' ? 'Upload file' : 'Add link'}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
