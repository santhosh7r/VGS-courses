'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import AuthShell from '@/components/auth/auth-shell'
import { PasswordInput } from '@/components/ui/password-input'
import { Check, X, Loader2, ArrowRight, KeyRound } from 'lucide-react'

// Supabase project password policy: 8+ chars with each character class.
const rules = [
  { label: 'At least 8 characters', test: (p: string) => p.length >= 8 },
  { label: 'A lowercase letter', test: (p: string) => /[a-z]/.test(p) },
  { label: 'An uppercase letter', test: (p: string) => /[A-Z]/.test(p) },
  { label: 'A number', test: (p: string) => /[0-9]/.test(p) },
  { label: 'A special character (!@#$…)', test: (p: string) => /[^A-Za-z0-9]/.test(p) },
]

/**
 * First sign-in for staff and students: they were given an auto-generated
 * password, so they must choose their own before using the platform.
 */
export default function ChangePasswordPage() {
  const router = useRouter()
  const [email, setEmail] = useState<string | null>(null)
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    createClient()
      .auth.getUser()
      .then(({ data }) => {
        if (!data.user) router.replace('/auth/login')
        else setEmail(data.user.email ?? null)
      })
  }, [router])

  const passwordOk = rules.every((r) => r.test(password))
  const matches = password.length > 0 && password === confirm

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    if (!passwordOk) return setError('Your password does not meet all the requirements below.')
    if (!matches) return setError('The two passwords do not match.')
    setLoading(true)
    const res = await fetch('/api/account/change-password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    })
    const body = await res.json().catch(() => ({}))
    setLoading(false)
    if (!res.ok) {
      if (res.status === 401) return router.replace('/auth/login')
      return setError(body.error ?? 'Could not change your password.')
    }
    setDone(true)
    setTimeout(() => {
      router.replace(body.next ?? '/dashboard')
      router.refresh()
    }, 1000)
  }

  const signOut = async () => {
    await createClient().auth.signOut()
    router.replace('/auth/login')
  }

  return (
    <AuthShell>
      {done ? (
        <div className="py-6 text-center">
          <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-green-600/10 text-green-600">
            <Check className="h-6 w-6" />
          </div>
          <h2 className="mt-4 text-lg font-semibold text-foreground">Password changed</h2>
          <p className="mt-1.5 text-sm text-muted-foreground">Taking you in…</p>
        </div>
      ) : (
        <>
          <div className="mb-6 text-center">
            <div className="mx-auto mb-3 grid h-11 w-11 place-items-center rounded-xl bg-primary/10 text-primary">
              <KeyRound className="h-5 w-5" />
            </div>
            <h2 className="text-xl font-semibold text-foreground">Set your own password</h2>
            <p className="mt-2.5 text-sm text-muted-foreground">
              {email ? (
                <>
                  Welcome! <span className="font-medium text-foreground">{email}</span> was set up with a
                  temporary password. Choose your own to continue.
                </>
              ) : (
                'Your account was set up with a temporary password. Choose your own to continue.'
              )}
            </p>
          </div>

          <form onSubmit={submit} className="space-y-4">
            <div>
              <label htmlFor="password" className="mb-1.5 block text-sm font-medium">
                New password
              </label>
              <PasswordInput
                id="password"
                autoComplete="new-password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoFocus
                required
              />
              {password.length > 0 && (
                <ul className="mt-2 space-y-1">
                  {rules.map((rule) => {
                    const ok = rule.test(password)
                    return (
                      <li
                        key={rule.label}
                        className={`flex items-center gap-1.5 text-xs ${ok ? 'text-green-600' : 'text-muted-foreground'}`}
                      >
                        {ok ? <Check className="h-3 w-3" /> : <X className="h-3 w-3" />}
                        {rule.label}
                      </li>
                    )
                  })}
                </ul>
              )}
            </div>

            <div>
              <label htmlFor="confirm" className="mb-1.5 block text-sm font-medium">
                Confirm new password
              </label>
              <PasswordInput
                id="confirm"
                autoComplete="new-password"
                placeholder="••••••••"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                required
              />
              {confirm.length > 0 && password !== confirm && (
                <p className="mt-1.5 text-xs text-destructive">Passwords do not match.</p>
              )}
            </div>

            {error && <p className="text-sm text-destructive">{error}</p>}

            <Button type="submit" className="w-full" disabled={loading || !passwordOk || !matches}>
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Saving…
                </>
              ) : (
                <>
                  Change password &amp; continue
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </Button>
          </form>

          <p className="mt-6 text-center text-xs text-muted-foreground">
            Not you?{' '}
            <button type="button" onClick={signOut} className="font-medium text-foreground hover:underline">
              Sign out
            </button>
          </p>
        </>
      )}
    </AuthShell>
  )
}
