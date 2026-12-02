'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import AvatarPicker from '@/components/avatar-picker'
import { Check, GraduationCap, Loader2 } from 'lucide-react'

/** One-step onboarding: set up your profile, then into the dashboard. */
export default function OnboardingFlow({
  initialName,
  initialAvatar,
}: {
  initialName: string
  initialAvatar: string
}) {
  const router = useRouter()
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [form, setForm] = useState({
    full_name: initialName,
    avatar_url: initialAvatar,
    bio: '',
    country: '',
    timezone: typeof Intl !== 'undefined' ? Intl.DateTimeFormat().resolvedOptions().timeZone : '',
  })

  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }))
  const valid = form.full_name.trim().length > 1

  const finish = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!valid) return
    setError(null)
    setSaving(true)
    const { error: rpcError } = await createClient().rpc('update_my_profile', {
      p: { ...form, full_name: form.full_name.trim(), onboarding_completed: true },
    })
    setSaving(false)
    if (rpcError) {
      setError(rpcError.message)
      return
    }
    router.replace('/dashboard')
    router.refresh()
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-2xl">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <GraduationCap className="h-5 w-5" />
          </div>
          <span className="font-bold text-lg">Rethink Passion</span>
        </div>

        <form onSubmit={finish} className="rounded-2xl border border-border bg-card p-6 shadow-premium sm:p-8">
          <div className="animate-fade-rise">
            <h1 className="font-display text-3xl font-bold">Welcome to Rethink Passion</h1>
            <p className="text-muted-foreground mt-1">Let’s set up your profile.</p>

            <div className="mt-8 space-y-6">
              <AvatarPicker
                value={form.avatar_url}
                name={form.full_name}
                onChange={(url) => set({ avatar_url: url })}
              />
              <div>
                <label htmlFor="ob-name" className="text-sm font-medium mb-1.5 block">
                  Full name
                </label>
                <Input
                  id="ob-name"
                  value={form.full_name}
                  onChange={(e) => set({ full_name: e.target.value })}
                  placeholder="Your name"
                  required
                />
              </div>
              <div>
                <label htmlFor="ob-bio" className="text-sm font-medium mb-1.5 block">
                  Short bio
                </label>
                <Textarea
                  id="ob-bio"
                  value={form.bio}
                  onChange={(e) => set({ bio: e.target.value })}
                  placeholder="A sentence about you and what you want to build."
                  className="min-h-20"
                />
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="ob-country" className="text-sm font-medium mb-1.5 block">
                    Country
                  </label>
                  <Input
                    id="ob-country"
                    value={form.country}
                    onChange={(e) => set({ country: e.target.value })}
                    placeholder="India"
                  />
                </div>
                <div>
                  <label htmlFor="ob-tz" className="text-sm font-medium mb-1.5 block">
                    Time zone
                  </label>
                  <Input id="ob-tz" value={form.timezone} onChange={(e) => set({ timezone: e.target.value })} />
                </div>
              </div>
            </div>
          </div>

          {error && <p className="mt-4 text-sm text-destructive">{error}</p>}

          <div className="mt-8 flex justify-end">
            <Button type="submit" disabled={!valid || saving}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {saving ? 'Finishing…' : 'Enter Rethink Passion'}
              {!saving && <Check className="h-4 w-4" />}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
