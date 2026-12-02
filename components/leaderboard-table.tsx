import { Flame, Zap } from 'lucide-react'

export interface LeaderboardRow {
  id: string
  full_name: string | null
  xp: number
  streak: number
}

/**
 * Ranked list of students by XP — shared by the student leaderboard page and
 * the admin course view. Pass `currentUserId` to highlight the viewer's row.
 */
export default function LeaderboardTable({
  rows,
  currentUserId,
  emptyMessage = 'No rankings yet.',
}: {
  rows: LeaderboardRow[]
  currentUserId?: string
  emptyMessage?: string
}) {
  if (rows.length === 0) {
    return <p className="py-6 text-center text-sm text-muted-foreground">{emptyMessage}</p>
  }

  return (
    <div className="divide-y divide-border overflow-hidden rounded-xl border border-border">
      {rows.map((r, i) => {
        const isMe = currentUserId != null && r.id === currentUserId
        return (
          <div
            key={r.id}
            className={`flex items-center justify-between gap-3 px-3 py-2.5 sm:px-4 ${
              isMe ? 'bg-primary-tint' : ''
            }`}
          >
            <div className="flex min-w-0 items-center gap-3">
              <span
                className={`grid h-8 w-8 shrink-0 place-items-center rounded-full text-sm font-bold tabular-nums ${
                  i === 0
                    ? 'bg-amber-500/15 text-amber-600'
                    : i === 1
                      ? 'bg-slate-400/20 text-slate-500'
                      : i === 2
                        ? 'bg-primary/15 text-primary'
                        : 'bg-muted text-muted-foreground'
                }`}
              >
                {i + 1}
              </span>
              <span className="truncate font-medium">
                {r.full_name || 'Student'}
                {isMe && <span className="text-primary"> (you)</span>}
              </span>
            </div>
            <div className="flex shrink-0 items-center gap-3 text-sm tabular-nums sm:gap-4">
              <span className="flex items-center gap-1 text-primary">
                <Flame className="h-4 w-4" />
                {r.streak}d
              </span>
              <span className="flex items-center gap-1 font-semibold">
                <Zap className="h-4 w-4 text-amber-500" />
                {r.xp} XP
              </span>
            </div>
          </div>
        )
      })}
    </div>
  )
}
