'use client'

import { useRouter } from 'next/navigation'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'

/**
 * Shows a full page (rendered through an intercepting route) as a popup over
 * the current page. Closing it goes back. Opening the URL directly still shows
 * the normal full page.
 *
 * Inside the popup, the page's own "Back to …" link is hidden (data-page-back)
 * because closing the popup does that job.
 */
export default function RouteModal({ title, children }: { title: string; children: React.ReactNode }) {
  const router = useRouter()
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) router.back()
      }}
    >
      <DialogContent className="max-h-[92vh] w-[calc(100%-2rem)] overflow-y-auto bg-surface p-0 sm:max-w-5xl [&_[data-page-back]]:hidden">
        <DialogTitle className="sr-only">{title}</DialogTitle>
        {children}
      </DialogContent>
    </Dialog>
  )
}
