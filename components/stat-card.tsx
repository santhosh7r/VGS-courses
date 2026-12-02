import type { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

const TONES = {
  default: 'bg-muted text-foreground',
  primary: 'bg-primary-tint text-primary',
  success: 'bg-emerald-500/10 text-emerald-600',
  warning: 'bg-amber-500/12 text-amber-600',
  info: 'bg-sky-500/10 text-sky-600',
} as const

/** Compact KPI tile used on every dashboard and detail page. */
export default function StatCard({
  icon: Icon,
  label,
  value,
  hint,
  tone = 'default',
  className,
}: {
  icon: LucideIcon
  label: string
  value: React.ReactNode
  hint?: React.ReactNode
  tone?: keyof typeof TONES
  className?: string
}) {
  return (
    <div className={cn('flex items-center gap-4 rounded-2xl border border-border bg-card p-4 shadow-premium sm:p-5', className)}>
      <span className={cn('grid h-11 w-11 shrink-0 place-items-center rounded-xl', TONES[tone])}>
        <Icon className="h-5 w-5" />
      </span>
      <div className="min-w-0">
        <p className="truncate text-xs font-medium text-muted-foreground">{label}</p>
        <p className="truncate text-2xl font-semibold tabular-nums leading-tight tracking-tight">{value}</p>
        {hint && <p className="truncate text-xs text-muted-foreground">{hint}</p>}
      </div>
    </div>
  )
}
