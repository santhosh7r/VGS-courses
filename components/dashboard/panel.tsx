import type { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

/**
 * Standard content card for student pages: a compact header row (icon, title,
 * optional description and right-aligned action) above the body. Server-safe.
 */
export default function Panel({
  title,
  description,
  icon: Icon,
  action,
  children,
  className,
  bodyClassName,
  flush = false,
}: {
  title?: React.ReactNode
  description?: React.ReactNode
  icon?: LucideIcon
  action?: React.ReactNode
  children?: React.ReactNode
  className?: string
  bodyClassName?: string
  /** Body without padding — for edge-to-edge `divide-y` lists. */
  flush?: boolean
}) {
  return (
    <section className={cn('min-w-0 rounded-2xl border border-border bg-card shadow-premium', className)}>
      {(title || action) && (
        <header className="flex items-start justify-between gap-3 px-4 pt-4 sm:px-5 sm:pt-5">
          <div className="flex min-w-0 items-start gap-2.5">
            {Icon && (
              <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-primary-tint text-primary">
                <Icon className="h-3.5 w-3.5" />
              </span>
            )}
            <div className="min-w-0">
              {title && <h2 className="text-[15px] font-semibold leading-7 text-foreground">{title}</h2>}
              {description && <div className="text-xs text-muted-foreground sm:text-[13px]">{description}</div>}
            </div>
          </div>
          {action && <div className="flex shrink-0 items-center gap-2">{action}</div>}
        </header>
      )}
      <div className={cn(flush ? 'pt-3' : 'p-4 sm:p-5', title && !flush && 'pt-3 sm:pt-4', bodyClassName)}>
        {children}
      </div>
    </section>
  )
}
