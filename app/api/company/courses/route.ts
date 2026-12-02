import { NextRequest, NextResponse } from 'next/server'
import { getAdminContext } from '@/lib/admin-access'
import { createServiceClient } from '@/lib/supabase/service'

/**
 * POST /api/admin/courses  { title, description?, duration_weeks? }
 *
 * Super admins AND staff can create courses. A course created by a staff
 * member is assigned to them straight away (staff_courses), so it appears in
 * their panel and Row Level Security lets them manage it.
 *
 * Runs with the service role because a staff member cannot see a course
 * until the staff_courses row exists — doing both writes server-side keeps it
 * atomic from the user's point of view. The caller is verified first.
 */
export async function POST(request: NextRequest) {
  const admin = await getAdminContext()
  if (!admin) {
    return NextResponse.json({ error: 'Admin or staff access is required.' }, { status: 403 })
  }

  let body: Record<string, unknown>
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 })
  }

  const title = String(body.title ?? '').trim()
  const description = String(body.description ?? '').trim()
  const weeks = Number.parseInt(String(body.duration_weeks ?? '8'), 10)
  if (!title) return NextResponse.json({ error: 'Course title is required.' }, { status: 400 })
  if (title.length > 200) return NextResponse.json({ error: 'Course title is too long.' }, { status: 400 })
  const durationWeeks = Number.isFinite(weeks) ? Math.min(52, Math.max(1, weeks)) : 8

  const service = createServiceClient()

  // Place new courses after any existing ones.
  const { data: last } = await service
    .from('courses')
    .select('order_index')
    .order('order_index', { ascending: false })
    .limit(1)
  const nextOrder = last && last.length > 0 ? (last[0].order_index ?? 0) + 1 : 0

  const { data: course, error: courseError } = await service
    .from('courses')
    .insert({ title, description, duration_weeks: durationWeeks, order_index: nextOrder })
    .select('id')
    .single()

  if (courseError || !course) {
    return NextResponse.json(
      { error: courseError?.message ?? 'Could not create the course.' },
      { status: 500 },
    )
  }

  if (!admin.isSuperAdmin) {
    const { error: assignError } = await service
      .from('staff_courses')
      .insert({ staff_id: admin.userId, course_id: course.id })
    if (assignError) {
      // Don't leave an orphaned course the staff member can't see.
      await service.from('courses').delete().eq('id', course.id)
      return NextResponse.json(
        { error: `Could not assign the course to you: ${assignError.message}` },
        { status: 500 },
      )
    }
  }

  return NextResponse.json({ ok: true, id: course.id })
}
