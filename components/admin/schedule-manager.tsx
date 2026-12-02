'use client'

import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import EmptyState from '@/components/empty-state'
import ScheduleEventDialog, { eventTypeMeta, type ScheduledEvent } from '@/components/admin/schedule-event-dialog'
import { formatISTTime, formatISTWeekdayDateTime } from '@/lib/date-utils'
import { CalendarClock, Trash2 } from 'lucide-react'

/** Course → Schedule tab: button + dialog to add, list of upcoming / past items. */
export default function ScheduleManager({
  courseId,
  events: initial,
}: {
  courseId: string
  events: ScheduledEvent[]
}) {
  const router = useRouter()
  const [events, setEvents] = useState(initial)
  const now = Date.now()

  const { upcoming, past } = useMemo(() => {
    const sorted = [...events].sort((a, b) => a.starts_at.localeCompare(b.starts_at))
    return {
      upcoming: sorted.filter((e) => new Date(e.ends_at ?? e.starts_at).getTime() >= now),
      past: sorted.filter((e) => new Date(e.ends_at ?? e.starts_at).getTime() < now).reverse(),
    }
  }, [events, now])

  const remove = async (id: string) => {
    if (!confirm('Delete this scheduled item?')) return
    await createClient().from('calendar_events').delete().eq('id', id)
    setEvents((xs) => xs.filter((e) => e.id !== id))
    router.refresh()
  }

  const Row = ({ ev, muted = false }: { ev: ScheduledEvent; muted?: boolean }) => {
    const m = eventTypeMeta(ev.event_type)
    return (
      <li className="flex items-center gap-4 px-4 py-3 sm:px-5">
        <span
          className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${muted ? 'bg-muted text-muted-foreground' : 'bg-primary-tint text-primary'}`}
        >
          <m.icon className="h-[18px] w-[18px]" />
        </span>
        <div className="min-w-0 flex-1">
          <p className={`truncate text-sm font-medium ${muted ? 'text-muted-foreground' : ''}`}>{ev.title}</p>
          <p className="truncate text-xs text-muted-foreground">
            {m.label} · {formatISTWeekdayDateTime(ev.starts_at)}
            {ev.ends_at ? ` – ${formatISTTime(ev.ends_at)}` : ''}
          </p>
          {ev.description && <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">{ev.description}</p>}
        </div>
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={() => remove(ev.id)}
          aria-label={`Delete ${ev.title}`}
          className="text-muted-foreground hover:text-destructive"
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </li>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          {upcoming.length} upcoming · {past.length} past · shown on every student&apos;s calendar
        </p>
        <ScheduleEventDialog
          courseId={courseId}
          onCreated={(ev) => setEvents((xs) => [...xs, ev])}
          className="shrink-0"
        />
      </div>

      {events.length === 0 ? (
        <EmptyState
          icon={CalendarClock}
          title="Nothing scheduled yet"
          description="Add classes, live sessions and tasks. They appear on every student's calendar for this course."
        />
      ) : (
        <>
          <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-premium">
            <h3 className="border-b border-border px-4 py-3 text-sm font-semibold sm:px-5">Upcoming</h3>
            {upcoming.length ? (
              <ul className="divide-y divide-border">
                {upcoming.map((ev) => (
                  <Row key={ev.id} ev={ev} />
                ))}
              </ul>
            ) : (
              <p className="px-5 py-6 text-sm text-muted-foreground">No upcoming items.</p>
            )}
          </section>
          {past.length > 0 && (
            <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-premium">
              <h3 className="border-b border-border px-4 py-3 text-sm font-semibold text-muted-foreground sm:px-5">
                Past
              </h3>
              <ul className="divide-y divide-border">
                {past.map((ev) => (
                  <Row key={ev.id} ev={ev} muted />
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </div>
  )
}
