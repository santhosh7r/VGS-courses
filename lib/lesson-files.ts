/** Lesson file uploads (Supabase Storage). Safe on server and client. */
export const LESSON_FILES_BUCKET = 'lesson-files'
export const MAX_LESSON_FILE_BYTES = 50 * 1024 * 1024
export const LESSON_FILE_ACCEPT = '.pdf,.ppt,.pptx,.doc,.docx,.xls,.xlsx,.zip'

export function resourceTypeForFile(name: string): 'pdf' | 'presentation' | 'document' {
  const ext = name.split('.').pop()?.toLowerCase() ?? ''
  if (ext === 'pdf') return 'pdf'
  if (ext === 'ppt' || ext === 'pptx') return 'presentation'
  return 'document'
}

export function formatBytes(bytes?: number | null): string {
  if (!bytes && bytes !== 0) return ''
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

/** Storage-safe file name: keeps letters, numbers, dot, dash, underscore. */
export function safeFileName(name: string): string {
  return name.normalize('NFKD').replace(/[^\w.\-]+/g, '_').replace(/_+/g, '_').slice(-120)
}

export const RESOURCE_LABEL: Record<string, string> = {
  pdf: 'PDF',
  presentation: 'Slides',
  document: 'Document',
  video: 'Video',
  code: 'Code',
  link: 'Link',
}
