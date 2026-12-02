'use client'

import { useState } from 'react'
import { Download, ExternalLink, FileText, Link2, Loader2, Presentation } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { LESSON_FILES_BUCKET, RESOURCE_LABEL, formatBytes } from '@/lib/lesson-files'
import { cn } from '@/lib/utils'

export interface ResourceItem {
  id: string
  title: string
  resource_type: string
  file_url: string | null
  storage_path?: string | null
  file_name?: string | null
  file_size?: number | null
}

const ICON: Record<string, typeof FileText> = { pdf: FileText, presentation: Presentation, document: FileText }

/**
 * One downloadable lesson resource. Uploaded files are private, so the button
 * fetches a short-lived signed URL and downloads it; plain links just open.
 */
export default function ResourceDownload({ resource, className }: { resource: ResourceItem; className?: string }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const isFile = Boolean(resource.storage_path)
  const Icon = isFile ? (ICON[resource.resource_type] ?? FileText) : Link2

  const download = async () => {
    if (!resource.storage_path) return
    setBusy(true)
    setError(null)
    const { data, error: signError } = await createClient()
      .storage.from(LESSON_FILES_BUCKET)
      .createSignedUrl(resource.storage_path, 60, { download: resource.file_name || true })
    setBusy(false)
    if (signError || !data?.signedUrl) {
      setError('Could not download this file. Please try again.')
      return
    }
    window.location.href = data.signedUrl
  }

  const meta = [RESOURCE_LABEL[resource.resource_type] ?? 'File', isFile ? formatBytes(resource.file_size) : null]
    .filter(Boolean)
    .join(' · ')

  const body = (
    <>
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary-tint text-primary">
        <Icon className="h-[18px] w-[18px]" />
      </span>
      <span className="min-w-0 flex-1 text-left">
        <span className="block truncate text-sm font-medium">{resource.title}</span>
        <span className="block truncate text-xs text-muted-foreground">{error ?? meta}</span>
      </span>
      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-border bg-card text-muted-foreground group-hover:text-foreground">
        {busy ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : isFile ? (
          <Download className="h-4 w-4" />
        ) : (
          <ExternalLink className="h-4 w-4" />
        )}
      </span>
    </>
  )

  const cls = cn(
    'group flex w-full items-center gap-3 rounded-2xl border border-border bg-card px-3.5 py-3 transition-colors hover:border-foreground/20 hover:bg-muted/40',
    className,
  )

  return isFile ? (
    <button type="button" onClick={download} disabled={busy} className={cls} aria-label={`Download ${resource.title}`}>
      {body}
    </button>
  ) : (
    <a href={resource.file_url ?? '#'} target="_blank" rel="noopener noreferrer" className={cls}>
      {body}
    </a>
  )
}
