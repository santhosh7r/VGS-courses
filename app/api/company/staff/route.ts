import { NextRequest, NextResponse } from 'next/server'
import { getAdminContext } from '@/lib/admin-access'
import { createServiceClient } from '@/lib/supabase/service'

/**
 * Staff management — SUPER ADMIN ONLY.
 *
 *   POST   { full_name, email, password, course_ids[] }  create a staff login
 *   PATCH  { staff_id, course_ids[] }                     replace assigned courses
 *   DELETE { staff_id }                                   remove the staff account
 *
 * Uses the service role (auth.admin.* + writes to admins/staff_courses), so
 * the caller is verified as a super admin first. A staff account is created
 * with app_metadata.account_type = 'admin'; the handle_new_user trigger turns
 * that into an admins row with role 'staff'. app_metadata can only be set
 * with the service role, so nobody can self-register as staff.
 */

async function requireSuperAdmin() {
  const ctx = await getAdminContext()
  if (!ctx) return { error: NextResponse.json({ error: 'Admin access is required.' }, { status: 403 }) }
  if (!ctx.isSuperAdmin) {
    return { error: NextResponse.json({ error: 'Only the super admin can manage staff.' }, { status: 403 }) }
  }
  return { ctx }
}

async function readJson(request: NextRequest): Promise<Record<string, unknown> | null> {
  try {
    return await request.json()
  } catch {
    return null
  }
}

const toCourseIds = (v: unknown): string[] =>
  Array.isArray(v) ? [...new Set(v.map(String).filter(Boolean))] : []

export async function POST(request: NextRequest) {
  const guard = await requireSuperAdmin()
  if (guard.error) return guard.error

  const body = await readJson(request)
  if (!body) return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 })

  const fullName = String(body.full_name ?? '').trim()
  const email = String(body.email ?? '').trim().toLowerCase()
  const password = String(body.password ?? '')
  const courseIds = toCourseIds(body.course_ids)

  if (!fullName) return NextResponse.json({ error: 'Full name is required.' }, { status: 400 })
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: 'Enter a valid email address.' }, { status: 400 })
  }
  if (password.length < 8) {
    return NextResponse.json({ error: 'Password must be at least 8 characters.' }, { status: 400 })
  }
  if (courseIds.length === 0) {
    return NextResponse.json({ error: 'Assign at least one course.' }, { status: 400 })
  }

  const service = createServiceClient()

  // GoTrue applies app_metadata only after inserting the user, so register the
  // email first — the handle_new_user trigger turns it into a staff admin.
  const { error: pendingError } = await service
    .from('pending_admins')
    .upsert({ email, full_name: fullName, role: 'staff' }, { onConflict: 'email' })
  if (pendingError) {
    return NextResponse.json(
      { error: `Could not prepare the staff account: ${pendingError.message}` },
      { status: 500 },
    )
  }

  const { data: created, error: createError } = await service.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: fullName },
    app_metadata: { account_type: 'admin', role: 'staff' },
  })

  if (createError || !created.user) {
    await service.from('pending_admins').delete().eq('email', email)
    const msg = createError?.message ?? 'Could not create the staff account.'
    const status = /already|registered|exists/i.test(msg) ? 409 : 400
    return NextResponse.json(
      { error: status === 409 ? 'An account with this email already exists.' : msg },
      { status },
    )
  }

  const staffId = created.user.id

  // The trigger normally creates the admins row; upsert to be safe.
  const { error: adminError } = await service
    .from('admins')
    .upsert(
      // The password was generated for them: they must choose their own on first sign-in.
      { id: staffId, email, full_name: fullName, role: 'staff', must_change_password: true },
      { onConflict: 'id' },
    )
  if (adminError) {
    await service.auth.admin.deleteUser(staffId)
    return NextResponse.json(
      { error: `Could not save the staff profile: ${adminError.message}. Has the staff-roles migration been run?` },
      { status: 500 },
    )
  }

  const { error: coursesError } = await service
    .from('staff_courses')
    .insert(courseIds.map((course_id) => ({ staff_id: staffId, course_id })))
  if (coursesError) {
    await service.auth.admin.deleteUser(staffId)
    return NextResponse.json(
      { error: `Could not assign courses: ${coursesError.message}` },
      { status: 500 },
    )
  }

  return NextResponse.json({ ok: true, id: staffId })
}

export async function PATCH(request: NextRequest) {
  const guard = await requireSuperAdmin()
  if (guard.error) return guard.error

  const body = await readJson(request)
  const staffId = String(body?.staff_id ?? '')
  const courseIds = toCourseIds(body?.course_ids)
  if (!staffId) return NextResponse.json({ error: 'Missing staff member.' }, { status: 400 })
  if (courseIds.length === 0) {
    return NextResponse.json({ error: 'Assign at least one course.' }, { status: 400 })
  }

  const service = createServiceClient()
  const { data: target } = await service.from('admins').select('id, role').eq('id', staffId).maybeSingle()
  if (!target || target.role !== 'staff') {
    return NextResponse.json({ error: 'Staff member not found.' }, { status: 404 })
  }

  const { error: delError } = await service.from('staff_courses').delete().eq('staff_id', staffId)
  if (delError) return NextResponse.json({ error: delError.message }, { status: 500 })

  const { error: insError } = await service
    .from('staff_courses')
    .insert(courseIds.map((course_id) => ({ staff_id: staffId, course_id })))
  if (insError) return NextResponse.json({ error: insError.message }, { status: 500 })

  return NextResponse.json({ ok: true })
}

export async function DELETE(request: NextRequest) {
  const guard = await requireSuperAdmin()
  if (guard.error) return guard.error

  const body = await readJson(request)
  const staffId = String(body?.staff_id ?? '')
  if (!staffId) return NextResponse.json({ error: 'Missing staff member.' }, { status: 400 })
  if (staffId === guard.ctx!.userId) {
    return NextResponse.json({ error: 'You cannot remove your own account.' }, { status: 400 })
  }

  const service = createServiceClient()
  const { data: target } = await service.from('admins').select('id, role').eq('id', staffId).maybeSingle()
  if (!target || target.role !== 'staff') {
    return NextResponse.json({ error: 'Only staff accounts can be removed here.' }, { status: 400 })
  }

  // Deleting the auth user cascades to admins → staff_courses.
  const { error } = await service.auth.admin.deleteUser(staffId)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  return NextResponse.json({ ok: true })
}
