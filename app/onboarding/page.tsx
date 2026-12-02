import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import OnboardingFlow from '@/components/onboarding-flow'

export const dynamic = 'force-dynamic'

export default async function OnboardingPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect('/auth/login')

  const { data: admin } = await supabase
    .from('admins')
    .select('id')
    .eq('id', user.id)
    .maybeSingle()
  if (admin) redirect('/company')

  const { data: student } = await supabase
    .from('students')
    .select('full_name, avatar_url, onboarding_completed, must_change_password')
    .eq('id', user.id)
    .maybeSingle()

  if (student?.must_change_password) redirect('/auth/change-password')

  if (student?.onboarding_completed) redirect('/dashboard')

  return (
    <OnboardingFlow
      initialName={student?.full_name || ''}
      initialAvatar={student?.avatar_url || ''}
    />
  )
}
