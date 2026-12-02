import { createClient } from '@/lib/supabase/server'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import Link from 'next/link'
import {
  formatISTShortDateTimeNoPad,
  formatISTWeekday,
  getISTDateKey,
  istStartOfDayDaysAgo,
} from '@/lib/date-utils'
import {
  Users, UserCheck, BookOpen, ClipboardCheck, Activity, Zap, Trophy,
} from 'lucide-react'
import { CourseEngagementChart, ActivityTrendChart } from '@/components/admin/analytics-charts'
import PageHeader from '@/components/page-header'
import StatCard from '@/components/stat-card'
import ShowMore from '@/components/show-more'
import EmptyState from '@/components/empty-state'

export const dynamic = 'force-dynamic'

const ACTIVITY_LABEL: Record<string, string> = {
  login: 'logged in',
  lesson_completed: 'completed a lesson',
  assignment_submitted: 'submitted an assignment',
  assignment_approved: 'had an assignment approved',
}

export default async function AdminAnalyticsPage() {
  const supabase = await createClient()
  // 7-day window anchored to the start of today in IST (00:00 IST six days ago).
  const since7 = istStartOfDayDaysAgo(6)

  const [students, courses, submissions, lessons, progressCount, recentWeek, recentFeed] =
    await Promise.all([
      supabase.from('students').select('id, full_name, xp, streak, status, course_id'),
      supabase.from('courses').select('id, title').order('order_index'),
      supabase.from('submissions').select('id, status'),
      supabase.from('lessons').select('id, course_id'),
      supabase.from('lesson_progress').select('id', { count: 'exact', head: true }),
      supabase.from('activity_log').select('student_id, created_at').gte('created_at', since7.toISOString()),
      supabase
        .from('activity_log')
        .select('id, type, created_at, xp_delta, students (full_name)')
        .order('created_at', { ascending: false })
        .limit(12),
    ])

  const studentList = students.data || []
  const courseList = courses.data || []
  const subs = submissions.data || []
  const lessonRows = lessons.data || []
  const weekActivity = recentWeek.data || []
  const feed = recentFeed.data || []

  const totalStudents = studentList.length
  const activeStudents = studentList.filter(s => s.status === 'active').length
  const totalXp = studentList.reduce((sum, s) => sum + (s.xp || 0), 0)

  // Course completion %: lessons completed vs lessons available to assigned students.
  const lessonsByCourse = new Map<string, number>()
  for (const l of lessonRows) {
    lessonsByCourse.set(l.course_id, (lessonsByCourse.get(l.course_id) || 0) + 1)
  }
  let possible = 0
  for (const s of studentList) {
    if (s.course_id) possible += lessonsByCourse.get(s.course_id) || 0
  }
  const completionPct = possible > 0 ? Math.round(((progressCount.count || 0) / possible) * 100) : 0

  const approved = subs.filter(s => s.status === 'approved').length
  const approvalPct = subs.length > 0 ? Math.round((approved / subs.length) * 100) : 0

  // Daily active users — today and the 7-day trend, bucketed by IST calendar day.
  const todayKey = getISTDateKey()
  const dauToday = new Set(
    weekActivity.filter(a => getISTDateKey(a.created_at) === todayKey).map(a => a.student_id)
  ).size

  const trend: { day: string; users: number }[] = []
  for (let i = 6; i >= 0; i--) {
    const d = istStartOfDayDaysAgo(i)
    const key = getISTDateKey(d)
    const users = new Set(
      weekActivity.filter(a => getISTDateKey(a.created_at) === key).map(a => a.student_id)
    ).size
    trend.push({ day: formatISTWeekday(d), users })
  }

  const engagement = courseList.map(c => ({
    name: c.title.length > 14 ? c.title.slice(0, 13) + '…' : c.title,
    students: studentList.filter(s => s.course_id === c.id).length,
  }))

  const leaderboard = [...studentList]
    .filter(s => s.status === 'active')
    .sort((a, b) => (b.xp || 0) - (a.xp || 0))
    .slice(0, 8)

  return (
    <div className="space-y-6 p-4 sm:p-6 lg:p-8">
      <PageHeader
        title="Dashboard"
        description="Platform analytics & engagement"
        actions={
          <Button asChild variant="outline">
            <Link href="/company/students">
              <Users className="h-4 w-4" />
              Manage students
            </Link>
          </Button>
        }
      />

      {/* KPI cards */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 xl:grid-cols-6">
        <StatCard icon={Users} label="Total students" value={totalStudents} tone="primary" />
        <StatCard icon={UserCheck} label="Active students" value={activeStudents} tone="success" />
        <StatCard icon={Activity} label="Active today" value={dauToday} tone="info" />
        <StatCard icon={BookOpen} label="Course completion" value={`${completionPct}%`} tone="primary" />
        <StatCard icon={ClipboardCheck} label="Approval rate" value={`${approvalPct}%`} tone="success" />
        <StatCard icon={Zap} label="Total XP" value={totalXp.toLocaleString()} tone="warning" />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-2">
        <Card className="gap-4">
          <CardHeader>
            <CardTitle className="text-base">Daily active users</CardTitle>
            <CardDescription>Distinct students active each day (last 7 days)</CardDescription>
          </CardHeader>
          <CardContent>
            <ActivityTrendChart data={trend} />
          </CardContent>
        </Card>
        <Card className="gap-4">
          <CardHeader>
            <CardTitle className="text-base">Students per course</CardTitle>
            <CardDescription>Enrollment across all courses</CardDescription>
          </CardHeader>
          <CardContent>
            <CourseEngagementChart data={engagement} />
          </CardContent>
        </Card>
      </div>

      {/* Leaderboard + recent activity */}
      <div className="grid grid-cols-1 items-start gap-4 sm:gap-6 lg:grid-cols-2">
        <Card className="gap-4">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Trophy className="h-4 w-4 text-amber-500" />
              Top performers
            </CardTitle>
            <CardDescription>Highest XP across the platform</CardDescription>
          </CardHeader>
          <CardContent>
            {leaderboard.length > 0 ? (
              <div className="divide-y divide-border">
                {leaderboard.map((s, i) => (
                  <div key={s.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                    <span className="flex min-w-0 items-center gap-3">
                      <span
                        className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-bold ${
                          i === 0
                            ? 'bg-amber-500/15 text-amber-600'
                            : i === 1
                              ? 'bg-slate-400/20 text-slate-500'
                              : i === 2
                                ? 'bg-primary-tint text-primary'
                                : 'bg-muted text-muted-foreground'
                        }`}
                      >
                        {i + 1}
                      </span>
                      <Link href={`/company/students/${s.id}`} className="truncate font-medium hover:underline">
                        {s.full_name || 'Unnamed student'}
                      </Link>
                    </span>
                    <span className="flex shrink-0 items-center gap-3 text-muted-foreground tabular-nums">
                      <span className="hidden sm:inline">🔥 {s.streak}d</span>
                      <span className="font-semibold text-foreground">{s.xp} XP</span>
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState icon={Trophy} title="No students yet" description="Top performers appear once students earn XP." />
            )}
          </CardContent>
        </Card>

        <Card className="gap-4">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Activity className="h-4 w-4 text-sky-600" />
              Recent activity
            </CardTitle>
            <CardDescription>Latest student actions</CardDescription>
          </CardHeader>
          <CardContent>
            {feed.length > 0 ? (
              <ShowMore initial={8} noun="activities" className="divide-y divide-border">
                {feed.map((a: any) => (
                  <div key={a.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                    <span className="min-w-0 truncate">
                      <span className="font-medium">{a.students?.full_name || 'A student'}</span>{' '}
                      <span className="text-muted-foreground">{ACTIVITY_LABEL[a.type] || a.type}</span>
                    </span>
                    <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                      {formatISTShortDateTimeNoPad(a.created_at)}
                    </span>
                  </div>
                ))}
              </ShowMore>
            ) : (
              <EmptyState icon={Activity} title="No activity yet" description="Student actions will show up here." />
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
