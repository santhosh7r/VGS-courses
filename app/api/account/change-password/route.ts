import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/service'

/**
 * POST { password }
 *
 * Changes the signed-in user's password through their own session, then
 * clears the must_change_password flag (set for new staff and student
 * accounts, which start with an auto-generated password).
 * Doing both here means the flag can only be cleared by actually changing
 * the password.
 */
export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Please sign in again.' }, { status: 401 })

  let password = ''
  try {
    password = String((await request.json())?.password ?? '')
  } catch {
    /* empty body */
  }
  if (password.length < 8) {
    return NextResponse.json({ error: 'Use at least 8 characters.' }, { status: 400 })
  }

  const { error: updateError } = await supabase.auth.updateUser({ password })
  if (updateError) {
    const msg = /different from the old/i.test(updateError.message)
      ? 'Choose a new password, not the one you were given.'
      : updateError.message
    return NextResponse.json({ error: msg }, { status: 400 })
  }

  const service = createServiceClient()
  const { data: admin } = await service.from('admins').select('id').eq('id', user.id).maybeSingle()
  const { error: flagError } = await service
    .from(admin ? 'admins' : 'students')
    .update({ must_change_password: false })
    .eq('id', user.id)
  if (flagError) return NextResponse.json({ error: flagError.message }, { status: 500 })

  return NextResponse.json({ ok: true, next: admin ? '/company' : '/dashboard' })
}
