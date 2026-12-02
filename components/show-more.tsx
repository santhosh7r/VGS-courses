'use client'

import { Children, useState } from 'react'
import { ChevronDown } from 'lucide-react'

/**
 * Renders the first `initial` children and a "Show all (n)" toggle for the
 * rest — keeps long lists (activity, notifications, assignments) scannable.
 */
export default function ShowMore({
  children,
  initial = 6,
  noun = 'items',
  className,
}: {
  children: React.ReactNode
  initial?: number
  noun?: string
  className?: string
}) {
  const [open, setOpen] = useState(false)
  const all = Children.toArray(children)
  const shown = open ? all : all.slice(0, initial)
  return (
    <div className={className}>
      {shown}
      {all.length > initial && (
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-border py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:border-foreground/25 hover:text-foreground"
        >
          {open ? 'Show less' : `Show all ${all.length} ${noun}`}
          <ChevronDown className={`h-4 w-4 transition-transform ${open ? 'rotate-180' : ''}`} />
        </button>
      )}
    </div>
  )
}
