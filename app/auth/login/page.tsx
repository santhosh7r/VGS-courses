'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import AuthShell from '@/components/auth/auth-shell'
import { Input } from '@/components/ui/input'
import { PasswordInput } from '@/components/ui/password-input'
import { MailCheck, Loader2, ArrowRight, ShieldCheck } from 'lucide-react'

/**
 * The one sign-in page for students, staff and super admins.
 *
 * There is no self sign-up: the company team creates every account with a
 * temporary password, and new users set their own on first sign-in.
 * Includes a "forgot password" flow.
 */
export default function LoginPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  // Set after a reset email is sent — swaps the form for a confirmation notice.
  const [notice, setNotice] = useState<string | null>(null)

  /* ---- Email + password sign-in ----------------------------------------- */
  const signIn = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    if (!email || !password) {
      setError('Enter your email and password.')
      return
    }
    setLoading(true)
    const supabase = createClient()
    const { data: signedIn, error: signInError } = await supabase.auth.signInWithPassword({ email, password })
    if (signInError || !signedIn.user) {
      setLoading(false)
      setError(signInError?.message ?? 'Sign in failed.')
      return
    }
    // One sign-in for everyone: super admins and staff go to the company
    // panel, students to their dashboard.
    const { data: admin } = await supabase
      .from('admins')
      .select('id, must_change_password')
      .eq('id', signedIn.user.id)
      .maybeSingle()
    let mustChange = admin?.must_change_password === true
    if (!admin) {
      const { data: student } = await supabase
        .from('students')
        .select('must_change_password')
        .eq('id', signedIn.user.id)
        .maybeSingle()
      mustChange = student?.must_change_password === true
    }
    setLoading(false)
    // replace() so Back can never return to the login screen after sign-in.
    // New staff and students first replace their auto-generated password.
    router.replace(mustChange ? '/auth/change-password' : admin ? '/company' : '/dashboard')
    router.refresh()
  }

  /* ---- Forgot password --------------------------------------------------- */
  const sendReset = async () => {
    setError(null)
    if (!email) {
      setError('Enter your email above, then tap “Forgot password?” again.')
      return
    }
    setLoading(true)
    const supabase = createClient()
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/callback?next=/auth/setup-password`,
    })
    setLoading(false)
    if (resetError) {
      setError(resetError.message)
      return
    }
    setNotice(`If ${email} is an approved account, we’ve emailed a password reset link.`)
  }

  return (
    <AuthShell>
      {notice ? (
        <div className="py-4 text-center">
          <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-primary/10 text-primary">
            <MailCheck className="h-6 w-6" />
          </div>
          <h2 className="mt-4 text-lg font-semibold text-foreground">Check your email</h2>
          <p className="mt-1.5 text-sm text-muted-foreground">{notice}</p>
          <Button
            variant="outline"
            className="mt-6 w-full"
            onClick={() => {
              setNotice(null)
              setError(null)
            }}
          >
            Back to sign in
          </Button>
        </div>
      ) : (
        <>
          <div className="mb-6">
            <h2 className="font-display text-[40px] leading-none text-foreground">Welcome back</h2>
            <p className="mt-2.5 text-sm text-muted-foreground">
              Students, staff and admins all sign in here.
            </p>
          </div>

          {/* Invite-only notice */}
          <div className="mb-5 flex items-center gap-2 rounded-xl border border-border bg-surface px-3.5 py-3 text-xs text-muted-foreground">
            <ShieldCheck className="h-4 w-4 shrink-0 text-primary" />
            Access is restricted to approved learners and team members.
          </div>

          <form onSubmit={signIn} className="space-y-4">
            <div>
              <label htmlFor="email" className="mb-1.5 block text-sm font-medium">
                Email
              </label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label htmlFor="password" className="text-sm font-medium">
                  Password
                </label>
                <button
                  type="button"
                  onClick={sendReset}
                  disabled={loading}
                  className="text-xs text-primary hover:underline disabled:opacity-50"
                >
                  Forgot password?
                </button>
              </div>
              <PasswordInput
                id="password"
                autoComplete="current-password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            {error && <p className="text-sm text-destructive">{error}</p>}

            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Please wait…
                </>
              ) : (
                <>
                  Sign In
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </Button>
          </form>
        </>
      )}

      <p className="mt-6 border-t border-border pt-5 text-center text-sm text-muted-foreground">
        Don’t have an account?{' '}
        <span className="font-medium text-foreground">Contact your programme team for access.</span>
      </p>
    </AuthShell>
  )
}
