import { cn } from '@/lib/utils'

const TONES = {
  neutral: 'bg-muted text-muted-foreground',
  primary: 'bg-primary-tint text-primary',
  success: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
  info: 'bg-sky-500/10 text-sky-700 dark:text-sky-400',
  warning: 'bg-amber-500/12 text-amber-700 dark:text-amber-400',
  danger: 'bg-destructive/10 text-destructive',
} as const

export type PillTone = keyof typeof TONES

/** Small rounded status label used in list rows and page headers. */
export function StatusPill({
  tone = 'neutral',
  children,
  className,
}: {
  tone?: PillTone
  children: React.ReactNode
  className?: string
}) {
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-medium leading-5',
        TONES[tone],
        className,
      )}
    >
      {children}
    </span>
  )
}

/** Maps a submission status to the learner-facing label + tone. */
export function assignmentStatusMeta(status?: string | null): { label: string; tone: PillTone } {
  if (status === 'approved') return { label: 'Approved', tone: 'success' }
  if (status === 'submitted') return { label: 'Submitted', tone: 'info' }
  if (status === 'rejected') return { label: 'Needs changes', tone: 'danger' }
  return { label: 'Not started', tone: 'neutral' }
}

export function AssignmentStatusPill({ status, className }: { status?: string | null; className?: string }) {
  const m = assignmentStatusMeta(status)
  return (
    <StatusPill tone={m.tone} className={className}>
      {m.label}
    </StatusPill>
  )
}
