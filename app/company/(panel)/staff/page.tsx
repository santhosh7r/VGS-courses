import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getAdminContext } from '@/lib/admin-access'
import { AddStaffButton, StaffRowActions } from '@/components/admin/staff-manager'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { ShieldCheck, TriangleAlert, Users } from 'lucide-react'

export const dynamic = 'force-dynamic'

/** Super-admin only: manage staff accounts and the courses each one handles. */
export default async function AdminStaffPage() {
  const ctx = await getAdminContext()
  if (!ctx) redirect('/auth/login')
  if (!ctx.isSuperAdmin) redirect('/company')

  const supabase = await createClient()
  const [{ data: courses }, staffRes, { data: links }] = await Promise.all([
    supabase.from('courses').select('id, title, is_archived').order('order_index', { ascending: true }),
    supabase
      .from('admins')
      .select('id, email, full_name, created_at, role')
      .eq('role', 'staff')
      .order('created_at', { ascending: true }),
    supabase.from('staff_courses').select('staff_id, course_id'),
  ])

  const migrationMissing = Boolean(staffRes.error)
  const staff = staffRes.data ?? []
  const courseList = courses ?? []
  const titleOf = (id: string) => courseList.find((c) => c.id === id)?.title ?? 'Unknown course'
  const coursesFor = (staffId: string) =>
    (links ?? []).filter((l) => l.staff_id === staffId).map((l) => l.course_id as string)

  const initials = (name: string) =>
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase())
      .join('') || '?'

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-4 sm:space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-[34px] leading-[1.05] tracking-[-0.015em] text-foreground sm:text-[42px]">
            Staff
          </h1>
          <p className="text-muted-foreground mt-1 sm:mt-2 text-sm sm:text-base">
            {staff.length} staff · each sees only the courses assigned to them
          </p>
        </div>
        {!migrationMissing && <AddStaffButton courses={courseList.filter((c: any) => !c.is_archived)} />}
      </div>

      {migrationMissing && (
        <Card className="border-amber-500/40">
          <CardContent className="flex items-start gap-3 text-sm">
            <TriangleAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
            <p>
              Staff roles aren&apos;t set up in the database yet. Run{' '}
              <code className="rounded bg-muted px-1.5 py-0.5">supabase/migrations/20261123_staff_roles.sql</code>{' '}
              in the Supabase SQL Editor, then reload this page.
            </p>
          </CardContent>
        </Card>
      )}

      {/* Super admin (you) */}
      <Card>
        <CardContent className="flex items-center gap-4">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-foreground text-sm font-semibold text-background">
            {initials(ctx.fullName)}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate font-medium">{ctx.fullName}</p>
            <p className="truncate text-sm text-muted-foreground">{ctx.email}</p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-tint px-3 py-1 text-xs font-semibold text-primary">
            <ShieldCheck className="h-3.5 w-3.5" />
            Super admin · all courses
          </span>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5 text-primary" />
            Staff members
          </CardTitle>
          <CardDescription>
            Staff can create courses and manage lessons, quizzes, assignments, grading and students,
            but only for their own courses. Only you can delete courses or manage staff.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {staff.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border px-6 py-10 text-center">
              <p className="font-medium">No staff yet</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Add a staff member and choose the courses they handle.
              </p>
            </div>
          ) : (
            <ul className="space-y-3">
              {staff.map((s) => {
                const assigned = coursesFor(s.id)
                return (
                  <li
                    key={s.id}
                    className="flex flex-col gap-4 rounded-2xl border border-border p-4 sm:flex-row sm:items-center"
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-4">
                      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-muted text-sm font-semibold">
                        {initials(s.full_name ?? '')}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate font-medium">{s.full_name}</p>
                        <p className="truncate text-sm text-muted-foreground">{s.email}</p>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {assigned.length === 0 ? (
                            <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-xs text-amber-700">
                              No courses assigned
                            </span>
                          ) : (
                            assigned.map((id) => (
                              <span
                                key={id}
                                className="rounded-full border border-border bg-surface px-2.5 py-0.5 text-xs"
                              >
                                {titleOf(id)}
                              </span>
                            ))
                          )}
                        </div>
                      </div>
                    </div>
                    <StaffRowActions
                      staffId={s.id}
                      staffName={s.full_name ?? 'this staff member'}
                      courses={courseList.filter((c: any) => !c.is_archived || assigned.includes(c.id))}
                      assigned={assigned}
                    />
                  </li>
                )
              })}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
