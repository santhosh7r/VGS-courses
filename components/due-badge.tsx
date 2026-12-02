import { CalendarClock } from 'lucide-react'
import { cn } from '@/lib/utils'
import { formatISTDate, formatISTTime, getISTDateKey } from '@/lib/date-utils'

export type DueTone = 'overdue' | 'soon' | 'later' | 'done'

/** Whole IST calendar days from today to the due date (negative = past). */
function istDayDiff(due: Date, now: Date): number {
  const a = Date.parse(getISTDateKey(now) + 'T00:00:00Z')
  const b = Date.parse(getISTDateKey(due) + 'T00:00:00Z')
  return Math.round((b - a) / 86_400_000)
}

/** Human label + tone for a due date. Reference only — nothing is locked. */
export function dueInfo(dueISO: string, now: Date = new Date()): { label: string; tone: DueTone } {
  const due = new Date(dueISO)
  const days = istDayDiff(due, now)
  const time = formatISTTime(due)
  if (due.getTime() < now.getTime()) {
    return { label: `Overdue · was due ${formatISTDate(due)}`, tone: 'overdue' }
  }
  if (days === 0) return { label: `Due today · ${time}`, tone: 'soon' }
  if (days === 1) return { label: `Due tomorrow · ${time}`, tone: 'soon' }
  if (days <= 7) return { label: `Due in ${days} days · ${formatISTDate(due)}`, tone: 'later' }
  return { label: `Due ${formatISTDate(due)}`, tone: 'later' }
}

const TONES: Record<DueTone, string> = {
  overdue: 'border-destructive/25 bg-destructive/10 text-destructive',
  soon: 'border-primary/25 bg-primary-tint text-primary',
  later: 'border-border bg-surface text-muted-foreground',
  done: 'border-border bg-surface text-muted-foreground',
}

/**
 * Small pill that keeps reminding students of a deadline.
 * `done` (e.g. quiz already taken) shows the date calmly instead of "Overdue".
 */
export default function DueBadge({
  due,
  done = false,
  className,
}: {
  due: string | null | undefined
  done?: boolean
  className?: string
}) {
  if (!due) return null
  const info = done ? { label: `Was due ${formatISTDate(due)}`, tone: 'done' as const } : dueInfo(due)
  return (
    <span
      className={cn(
        'inline-flex w-fit items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium leading-none',
        TONES[info.tone],
        className,
      )}
    >
      <CalendarClock className="h-3.5 w-3.5 shrink-0" />
      {info.label}
    </span>
  )
}
