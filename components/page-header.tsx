import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { cn } from '@/lib/utils'

/**
 * Standard page header for every signed-in page (company + student).
 *   <PageHeader title="Students" description="9 signed up" actions={<Button/>} back={{ href, label }} />
 */
export default function PageHeader({
  title,
  description,
  actions,
  back,
  className,
}: {
  title: React.ReactNode
  description?: React.ReactNode
  actions?: React.ReactNode
  back?: { href: string; label: string }
  className?: string
}) {
  return (
    <div className={cn('mb-6 sm:mb-8', className)}>
      {back && (
        <Link
          href={back.href}
          data-page-back=""
          className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          {back.label}
        </Link>
      )}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h1 className="font-display text-[28px] leading-tight text-foreground sm:text-[34px]">{title}</h1>
          {description && <div className="mt-1.5 text-sm text-muted-foreground sm:text-[15px]">{description}</div>}
        </div>
        {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </div>
  )
}
