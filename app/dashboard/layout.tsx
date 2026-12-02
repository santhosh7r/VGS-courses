export const dynamic = 'force-dynamic'

import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { headers } from 'next/headers'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Ban } from 'lucide-react'
import DashboardNav from '@/components/dashboard/dashboard-nav'
import CommandPalette from '@/components/command-palette'
import AppTopBar from '@/components/app-topbar'
import { getISTDateKey } from '@/lib/date-utils'

/** Signed-in areas are not for search engines. */
export const metadata = { robots: { index: false, follow: false } }

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/auth/login')
  }

  // Admins belong in the admin panel, not the student dashboard.
  const { data: admin } = await supabase
    .from('admins')
    .select('id')
    .eq('id', user.id)
    .maybeSingle()

  if (admin) {
    redirect('/company')
  }

  const { data: student } = await supabase
    .from('students')
    .select('full_name, status, last_login_at, onboarding_completed, must_change_password')
    .eq('id', user.id)
    .maybeSingle()

  // First sign-in with the auto-generated password: choose your own first.
  if (student?.must_change_password) {
    redirect('/auth/change-password')
  }

  // Suspended students keep their account but lose all access.
  if (student?.status === 'suspended') {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <Card className="max-w-md border-destructive/40">
          <CardHeader className="text-center">
            <div className="flex justify-center mb-3">
              <div className="rounded-full bg-destructive/10 p-3">
                <Ban className="w-7 h-7 text-destructive" />
              </div>
            </div>
            <CardTitle>Account Suspended</CardTitle>
            <CardDescription>
              Your account has been suspended by an administrator.
            </CardDescription>
          </CardHeader>
          <CardContent className="text-center text-sm text-muted-foreground">
            Please contact your administrator to restore access.
          </CardContent>
        </Card>
      </div>
    )
  }

  // New students must finish onboarding before entering the dashboard.
  if (student && !student.onboarding_completed) {
    redirect('/onboarding')
  }

  // Record one "login" activity per IST calendar day (powers streaks + login history).
  const today = getISTDateKey()
  if (student && (!student.last_login_at || getISTDateKey(student.last_login_at) < today)) {
    const ua = (await headers()).get('user-agent') || ''
    const device = /mobile|android|iphone|ipad/i.test(ua) ? 'Mobile' : 'Desktop'
    await supabase
      .from('activity_log')
      .insert({ student_id: user.id, type: 'login', detail: { device }, xp_delta: 0 })
  }

  const account = {
    panel: 'student' as const,
    name: student?.full_name || '',
    email: user.email ?? null,
    roleLabel: 'Student',
  }

  return (
    <div className="flex h-screen bg-background">
      <DashboardNav account={account} />
      {/* pt-14 on mobile clears the fixed top bar from DashboardNav. */}
      <main className="flex-1 overflow-auto bg-surface pt-14 md:pt-0">
        <AppTopBar {...account} />
        <div className="mx-auto w-full max-w-7xl">{children}</div>
      </main>
      <CommandPalette role="student" />
    </div>
  )
}
