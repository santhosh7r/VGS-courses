import { Card, CardContent } from '@/components/ui/card'
import { executionTier } from '@/lib/execution-score'
import { Gauge } from 'lucide-react'
import { cn } from '@/lib/utils'

interface Factor {
  label: string
  value: number // 0–100
}

/**
 * Execution Score™ widget — an animated progress ring plus factor breakdown.
 * `compact` renders a smaller ring with the bars beside it (dashboard row).
 */
export default function ExecutionScore({
  score,
  factors = [],
  compact = false,
  className,
}: {
  score: number
  factors?: Factor[]
  compact?: boolean
  className?: string
}) {
  const { label, color } = executionTier(score)
  const radius = 54
  const circumference = 2 * Math.PI * radius
  const offset = circumference - (score / 100) * circumference

  const ring = (
    <div className={cn('relative shrink-0', compact ? 'h-[104px] w-[104px]' : 'h-[140px] w-[140px]')}>
      <svg className="h-full w-full -rotate-90" viewBox="0 0 140 140">
        <circle cx="70" cy="70" r={radius} fill="none" stroke="var(--muted)" strokeWidth="12" />
        <circle
          cx="70"
          cy="70"
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth="12"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ transition: 'stroke-dashoffset 1s ease' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className={cn('font-bold tabular-nums', compact ? 'text-3xl' : 'text-4xl')}>{score}</span>
        <span className="text-[10px] uppercase tracking-wide text-muted-foreground">/ 100</span>
      </div>
    </div>
  )

  const bars = factors.length > 0 && (
    <div className={cn(compact ? 'mt-3 space-y-2' : 'mt-4 space-y-2.5')}>
      {factors.map((f) => (
        <div key={f.label}>
          <div className="mb-1 flex justify-between gap-2 text-xs">
            <span className="truncate text-muted-foreground">{f.label}</span>
            <span className="font-medium tabular-nums">{Math.round(f.value)}%</span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-primary transition-all duration-700"
              style={{ width: `${Math.min(100, Math.max(0, f.value))}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  )

  if (compact) {
    return (
      <div className={cn('rounded-2xl border border-border bg-card p-4 shadow-premium sm:p-5', className)}>
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-primary-tint text-primary">
              <Gauge className="h-3.5 w-3.5" />
            </span>
            <h2 className="truncate text-[15px] font-semibold">Execution Score™</h2>
          </div>
          <span
            className="shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-medium leading-5"
            style={{ color, background: `color-mix(in srgb, ${color} 12%, transparent)` }}
          >
            {label}
          </span>
        </div>
        <div className="mt-3 flex items-center gap-4 sm:gap-5">
          {ring}
          <div className="min-w-0 flex-1">
            <p className="text-xs text-muted-foreground">
              Consistency across lessons, assignments and streaks.
            </p>
            {bars}
          </div>
        </div>
      </div>
    )
  }

  return (
    <Card className={cn('overflow-hidden', className)}>
      <CardContent className="flex flex-col gap-6 p-6 sm:flex-row sm:items-center">
        {ring}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <Gauge className="h-4 w-4 text-primary" />
            <h3 className="font-semibold">Execution Score™</h3>
          </div>
          <p className="mt-0.5 text-sm font-medium" style={{ color }}>
            {label}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Your consistency across lessons, assignments and streaks.
          </p>
          {bars}
        </div>
      </CardContent>
    </Card>
  )
}
