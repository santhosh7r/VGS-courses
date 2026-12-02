import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/service'
import { getAdminContext } from '@/lib/admin-access'
import { generatePassword } from '@/lib/generate-password'

/**
 * POST /api/company/students
 *
 * Super admins and staff (for their own courses) create a student login:
 *  1. Approve the email on the allowlist (public.allowed_students), which the
 *     handle_new_user trigger requires before any student account can exist.
 *  2. Create the auth user directly with an auto-generated password. The
 *     trigger seeds the student profile (name, course, batch).
 *  3. Flag the student to choose their own password on first sign-in.
 *
 * Returns the sign-in link, email and temporary password so the team can send
 * them to the student. There is no sign-up link.
 */
export async function POST(request: NextRequest) {
  // ---- 1. Authorise: the caller must be a signed-in admin -------------------
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'You are not signed in.' }, { status: 401 })
  }

  const admin = await getAdminContext()

  if (!admin) {
    return NextResponse.json({ error: 'Admin access is required.' }, { status: 403 })
  }

  // ---- 2. Validate input ----------------------------------------------------
  let body: Record<string, unknown>
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 })
  }

  const fullName = String(body.full_name ?? '').trim()
  const email = String(body.email ?? '')
    .trim()
    .toLowerCase()
  const courseId = body.course_id ? String(body.course_id) : null
  const batchId = courseId && body.batch_id ? String(body.batch_id) : null

  if (!fullName) {
    return NextResponse.json({ error: 'Full name is required.' }, { status: 400 })
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: 'Enter a valid email address.' }, { status: 400 })
  }
  // Staff may only add students to the courses they handle (RLS enforces
  // this too; checking here gives a clear message instead of a policy error).
  if (!admin.isSuperAdmin && (!courseId || !admin.courseIds.includes(courseId))) {
    return NextResponse.json(
      { error: 'Choose one of your courses for this student.' },
      { status: 403 },
    )
  }

  // ---- 3. Approve the email on the allowlist ---------------------------------
  // RLS lets the caller do this only for courses they manage. Done BEFORE the
  // user is created so the handle_new_user trigger finds the row.
  const { error: insertError } = await supabase.from('allowed_students').insert({
    email,
    full_name: fullName,
    course_id: courseId,
    batch_id: batchId,
    added_by: user.id,
  })

  if (insertError) {
    if (insertError.message?.includes('BATCH_COURSE_MISMATCH')) {
      return NextResponse.json({ error: 'That batch does not belong to the chosen course.' }, { status: 400 })
    }
    // 23505 = unique_violation on the lower(email) index.
    if (insertError.code === '23505') {
      return NextResponse.json(
        { error: 'A student with this email already exists.' },
        { status: 409 },
      )
    }
    console.error('[admin/students] allowlist insert failed:', insertError)
    return NextResponse.json(
      { error: `Could not add this student: ${insertError.message}` },
      { status: 500 },
    )
  }

  // ---- 4. Create the login with an auto-generated password ------------------
  const service = createServiceClient()
  const password = generatePassword()
  const { data: created, error: createError } = await service.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: fullName },
    app_metadata: { account_type: 'student' },
  })

  if (createError || !created.user) {
    // Don't leave an approved email without an account behind.
    await service.from('allowed_students').delete().eq('email', email).is('claimed_by', null)
    const msg = createError?.message ?? 'Could not create the student login.'
    const exists = /already|registered|exists/i.test(msg)
    return NextResponse.json(
      { error: exists ? 'An account with this email already exists.' : msg },
      { status: exists ? 409 : 500 },
    )
  }

  // ---- 5. They must choose their own password on first sign-in -------------
  const { error: flagError } = await service
    .from('students')
    .update({ must_change_password: true })
    .eq('id', created.user.id)
  if (flagError) {
    await service.auth.admin.deleteUser(created.user.id)
    await service.from('allowed_students').delete().eq('email', email)
    return NextResponse.json(
      { error: `Could not finish creating the student: ${flagError.message}` },
      { status: 500 },
    )
  }

  return NextResponse.json({
    ok: true,
    id: created.user.id,
    name: fullName,
    email,
    password,
    loginUrl: `${request.nextUrl.origin}/auth/login`,
  })
}
