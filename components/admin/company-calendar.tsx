'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { formatISTTime, getISTDateKey } from '@/lib/date-utils'
import ScheduleEventDialog, { eventTypeMeta } from '@/components/admin/schedule-event-dialog'
import { CalendarDays, ChevronLeft, ChevronRight, FileClock } from 'lucide-react'

export interface CalEvent {
  id: string
  title: string
  description: string | null
  event_type: string
  starts_at: string
  ends_at: string | null
  course_id: string | null
  course_title: string | null
}

export interface CalDeadline {
  id: string
  title: string
  due_date: string
  course_title: string | null
  kind?: 'assignment' | 'quiz'
}

type Entry =
  | { kind: 'event'; key: string; at: string; ev: CalEvent }
  | { kind: 'deadline'; key: string; at: string; dl: CalDeadline }

const TONE: Record<string, string> = {
  class: 'bg-primary-tint text-primary border-primary/20',
  task: 'bg-amber-500/12 text-amber-700 border-amber-500/25 dark:text-amber-400',
  session: 'bg-sky-500/10 text-sky-700 border-sky-500/25 dark:text-sky-400',
  deadline: 'bg-foreground/[0.06] text-foreground border-foreground/15',
}
const DOT: Record<string, string> = {
  class: 'bg-primary',
  task: 'bg-amber-500',
  session: 'bg-sky-500',
  deadline: 'bg-foreground',
}

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const pad = (n: number) => String(n).padStart(2, '0')
const keyOf = (y: number, m: number, d: number) => `${y}-${pad(m + 1)}-${pad(d)}`

/** Month calendar of every scheduled class / task / session + assignment deadlines. */
export default function CompanyCalendar({
  events,
  deadlines,
  courses,
}: {
  events: CalEvent[]
  deadlines: CalDeadline[]
  courses: { id: string; title: string }[]
}) {
  const todayKey = getISTDateKey()
  const [ty, tm] = todayKey.split('-').map(Number)
  const [cursor, setCursor] = useState({ y: ty, m: tm - 1 })
  const [selected, setSelected] = useState(todayKey)
  const [courseFilter, setCourseFilter] = useState('')

  // Group everything by IST day.
  const byDay = useMemo(() => {
    const map = new Map<string, Entry[]>()
    const push = (k: string, e: Entry) => map.set(k, [...(map.get(k) ?? []), e])
    for (const ev of events) {
      if (courseFilter && ev.course_id !== courseFilter) continue
      push(getISTDateKey(ev.starts_at), { kind: 'event', key: ev.id, at: ev.starts_at, ev })
    }
    const courseTitle = courses.find((c) => c.id === courseFilter)?.title
    for (const dl of deadlines) {
      if (courseFilter && dl.course_title !== courseTitle) continue
      push(getISTDateKey(dl.due_date), { kind: 'deadline', key: `dl-${dl.id}`, at: dl.due_date, dl })
    }
    for (const list of map.values()) list.sort((a, b) => a.at.localeCompare(b.at))
    return map
  }, [events, deadlines, courseFilter, courses])

  // 6-week grid starting on the Monday on/before the 1st.
  const cells = useMemo(() => {
    const first = new Date(Date.UTC(cursor.y, cursor.m, 1))
    const lead = (first.getUTCDay() + 6) % 7
    return Array.from({ length: 42 }, (_, i) => {
      const d = new Date(Date.UTC(cursor.y, cursor.m, 1 - lead + i))
      return {
        key: keyOf(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()),
        day: d.getUTCDate(),
        inMonth: d.getUTCMonth() === cursor.m,
      }
    })
  }, [cursor])

  const monthLabel = new Date(Date.UTC(cursor.y, cursor.m, 1)).toLocaleDateString('en-IN', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  })
  const shift = (delta: number) =>
    setCursor(({ y, m }) => {
      const d = new Date(Date.UTC(y, m + delta, 1))
      return { y: d.getUTCFullYear(), m: d.getUTCMonth() }
    })
  const goToday = () => {
    setCursor({ y: ty, m: tm - 1 })
    setSelected(todayKey)
  }

  const selectedEntries = byDay.get(selected) ?? []
  const selectedLabel = new Date(`${selected}T00:00:00Z`).toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  })

  const labelOf = (e: Entry) => (e.kind === 'event' ? e.ev.title : e.dl.title)
  const typeOf = (e: Entry) => (e.kind === 'event' ? e.ev.event_type : 'deadline')

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-3 shadow-premium sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon-sm" onClick={() => shift(-1)} aria-label="Previous month">
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button variant="outline" size="icon-sm" onClick={() => shift(1)} aria-label="Next month">
            <ChevronRight className="h-4 w-4" />
          </Button>
          <h2 className="ml-1 min-w-36 text-base font-semibold">{monthLabel}</h2>
          <Button variant="ghost" size="sm" onClick={goToday}>
            Today
          </Button>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {courses.length > 1 && (
            <select
              value={courseFilter}
              onChange={(e) => setCourseFilter(e.target.value)}
              aria-label="Filter by course"
              className="h-9 rounded-full border border-input bg-card px-3 text-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
              <option value="">All courses</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
          )}
          <ScheduleEventDialog courses={courses} />
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
        {/* Month grid */}
        <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-premium">
          <div className="grid grid-cols-7 border-b border-border bg-muted/40 text-center text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
            {WEEKDAYS.map((d) => (
              <div key={d} className="py-2">
                <span className="hidden sm:inline">{d}</span>
                <span className="sm:hidden">{d[0]}</span>
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7">
            {cells.map((c, i) => {
              const items = byDay.get(c.key) ?? []
              const isToday = c.key === todayKey
              const isSel = c.key === selected
              return (
                <button
                  key={c.key}
                  type="button"
                  onClick={() => setSelected(c.key)}
                  className={cn(
                    'flex min-h-16 flex-col items-stretch gap-1 border-border p-1.5 text-left transition-colors sm:min-h-24 sm:p-2',
                    i % 7 !== 6 && 'border-r',
                    i < 35 && 'border-b',
                    !c.inMonth && 'bg-muted/30 text-muted-foreground',
                    isSel ? 'bg-primary-tint/60' : 'hover:bg-muted/50',
                  )}
                >
                  <span
                    className={cn(
                      'grid h-6 w-6 place-items-center rounded-full text-xs font-medium',
                      isToday && 'bg-primary text-primary-foreground',
                    )}
                  >
                    {c.day}
                  </span>
                  {/* Phones: dots. Larger screens: labels. */}
                  <span className="flex flex-wrap gap-0.5 sm:hidden">
                    {items.slice(0, 4).map((e) => (
                      <span key={e.key} className={cn('h-1.5 w-1.5 rounded-full', DOT[typeOf(e)])} />
                    ))}
                  </span>
                  <span className="hidden space-y-1 sm:block">
                    {items.slice(0, 2).map((e) => (
                      <span
                        key={e.key}
                        className={cn('block truncate rounded-md border px-1.5 py-0.5 text-[11px] font-medium', TONE[typeOf(e)])}
                      >
                        {labelOf(e)}
                      </span>
                    ))}
                    {items.length > 2 && (
                      <span className="block px-1 text-[11px] text-muted-foreground">+{items.length - 2} more</span>
                    )}
                  </span>
                </button>
              )
            })}
          </div>
        </div>

        {/* Day agenda */}
        <aside className="rounded-2xl border border-border bg-card shadow-premium">
          <div className="border-b border-border px-4 py-3">
            <p className="text-sm font-semibold">{selectedLabel}</p>
            <p className="text-xs text-muted-foreground">
              {selectedEntries.length} item{selectedEntries.length === 1 ? '' : 's'}
            </p>
          </div>
          {selectedEntries.length === 0 ? (
            <div className="flex flex-col items-center px-4 py-10 text-center">
              <CalendarDays className="mb-2 h-7 w-7 text-muted-foreground/50" />
              <p className="text-sm text-muted-foreground">Nothing on this day.</p>
            </div>
          ) : (
            <ul className="divide-y divide-border">
              {selectedEntries.map((e) => {
                if (e.kind === 'deadline') {
                  return (
                    <li key={e.key} className="flex gap-3 px-4 py-3">
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-foreground/[0.06]">
                        <FileClock className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">{e.dl.title}</p>
                        <p className="truncate text-xs text-muted-foreground">
                          {e.dl.kind === 'quiz' ? 'Quiz' : 'Assignment'} due · {formatISTTime(e.dl.due_date)}
                          {e.dl.course_title ? ` · ${e.dl.course_title}` : ''}
                        </p>
                        <Link
                          href={e.dl.kind === 'quiz' ? `/company/quizzes/${e.dl.id}` : `/company/assignments/${e.dl.id}`}
                          className="text-xs font-medium text-primary hover:underline"
                        >
                          {e.dl.kind === 'quiz' ? 'Open quiz' : 'Open assignment'}
                        </Link>
                      </div>
                    </li>
                  )
                }
                const m = eventTypeMeta(e.ev.event_type)
                return (
                  <li key={e.key} className="flex gap-3 px-4 py-3">
                    <span className={cn('grid h-9 w-9 shrink-0 place-items-center rounded-xl border', TONE[e.ev.event_type] ?? TONE.class)}>
                      <m.icon className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{e.ev.title}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {m.label} · {formatISTTime(e.ev.starts_at)}
                        {e.ev.ends_at ? ` – ${formatISTTime(e.ev.ends_at)}` : ''}
                      </p>
                      {e.ev.course_title && e.ev.course_id && (
                        <Link
                          href={`/company/courses/${e.ev.course_id}`}
                          className="text-xs font-medium text-primary hover:underline"
                        >
                          {e.ev.course_title}
                        </Link>
                      )}
                      {e.ev.description && (
                        <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{e.ev.description}</p>
                      )}
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
          <div className="flex flex-wrap gap-x-3 gap-y-1 border-t border-border px-4 py-3 text-[11px] text-muted-foreground">
            {(['class', 'task', 'session', 'deadline'] as const).map((t) => (
              <span key={t} className="inline-flex items-center gap-1.5">
                <span className={cn('h-2 w-2 rounded-full', DOT[t])} />
                {t === 'deadline' ? 'Due date' : eventTypeMeta(t).label}
              </span>
            ))}
          </div>
        </aside>
      </div>
    </div>
  )
}
