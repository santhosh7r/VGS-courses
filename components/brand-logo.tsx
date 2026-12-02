/* eslint-disable @next/next/no-img-element */
import { cn } from '@/lib/utils'

/*
 * Rethink Passion uses the text-only wordmark with Velozity's red slashes.
 * The compact emblem is the official Velozity company mark.
 * SVG viewports remove unused canvas margins without redrawing the artwork.
 */

/** Four-point spark, used as a small decorative glyph across the UI. */
export function Spark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className} fill="currentColor">
      <path d="M12 1.5c.5 5.6 4.9 10 10.5 10.5-5.6.5-10 4.9-10.5 10.5C11.5 16.9 7.1 12.5 1.5 12 7.1 11.5 11.5 7.1 12 1.5Z" />
    </svg>
  )
}

/** Official Velozity emblem. Size it with `className` (default 36px). */
export function BrandMark({ className }: { className?: string }) {
  return (
    <img
      src="/brand/velozity-mark.svg"
      alt="Velozity Global Solutions"
      width={36}
      height={36}
      className={cn('size-9 shrink-0 select-none', className)}
      draggable={false}
    />
  )
}

/** Text-only wordmark. Both variants retain compatibility with existing callers. */
export default function BrandLogo({
  className,
  onDark = false,
}: {
  className?: string
  onDark?: boolean
  variant?: 'full' | 'wordmark'
}) {
  const base = cn('h-9 w-auto shrink-0 select-none', className)
  const light = '/brand/rethink-passion-wordmark.svg'
  const dark = '/brand/rethink-passion-wordmark-on-dark.svg'
  if (onDark) {
    return <img src={dark} alt="Rethink Passion" width={2058} height={344} className={base} draggable={false} />
  }
  return (
    <>
      <img
        src={light}
        alt="Rethink Passion"
        width={2058}
        height={344}
        className={cn(base, 'dark:hidden')}
        draggable={false}
      />
      <img
        src={dark}
        alt="Rethink Passion"
        width={2058}
        height={344}
        className={cn(base, 'hidden dark:block')}
        draggable={false}
      />
    </>
  )
}
