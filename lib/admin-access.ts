import { createClient } from '@/lib/supabase/server'

export type AdminRole = 'super_admin' | 'staff'

export interface AdminContext {
  userId: string
  email: string | null
  fullName: string
  role: AdminRole
  isSuperAdmin: boolean
  /** Courses a staff member handles. Empty for super admins (they see all). */
  courseIds: string[]
  /** New staff must replace their auto-generated password before using the panel. */
  mustChangePassword: boolean
}

/**
 * Who is the signed-in admin, and what may they manage?
 *
 * Returns null when the caller is not an admin at all. Data scoping itself is
 * enforced by Row Level Security (see supabase/migrations/*_staff_roles.sql);
 * this helper is for UI decisions and server-side guards.
 *
 * Until the staff-roles migration has been applied there is no `role` column,
 * so every admin is treated as a super admin (the pre-RBAC behaviour).
 */
export async function getAdminContext(): Promise<AdminContext | null> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return null

  const { data: admin } = await supabase.from('admins').select('*').eq('id', user.id).maybeSingle()
  if (!admin) return null

  const role: AdminRole = admin.role === 'staff' ? 'staff' : 'super_admin'
  let courseIds: string[] = []
  if (role === 'staff') {
    const { data: rows } = await supabase
      .from('staff_courses')
      .select('course_id')
      .eq('staff_id', user.id)
    courseIds = (rows ?? []).map((r) => r.course_id as string)
  }

  return {
    userId: user.id,
    email: user.email ?? null,
    fullName: admin.full_name ?? 'Administrator',
    role,
    isSuperAdmin: role === 'super_admin',
    courseIds,
    mustChangePassword: admin.must_change_password === true,
  }
}
