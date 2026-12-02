'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import CourseCombobox, { type CourseOption } from '@/components/admin/course-combobox'
import { cn } from '@/lib/utils'
import { generatePassword } from '@/lib/generate-password'
import { CopyButton, CredentialRow } from '@/components/admin/credentials'
import { Check, Copy, Eye, EyeOff, Loader2, Pencil, Plus, RefreshCw, Trash2, UserCog } from 'lucide-react'

export type { CourseOption } from '@/components/admin/course-combobox'

async function callStaffApi(method: 'POST' | 'PATCH' | 'DELETE', body: unknown) {
  const res = await fetch('/api/company/staff', {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data?.error ?? 'Something went wrong.')
  return data
}

/** "Add staff" button + dialog. Password is generated; credentials are copyable after creation. */
export function AddStaffButton({ courses }: { courses: CourseOption[] }) {
  const router = useRouter()
  const blank = () => ({ full_name: '', email: '', password: generatePassword(), course_ids: [] as string[] })
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState(blank)
  const [showPw, setShowPw] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [created, setCreated] = useState<{ name: string; email: string; password: string } | null>(null)

  const reset = () => {
    setForm(blank())
    setError(null)
    setShowPw(false)
    setCreated(null)
  }

  const onOpenChange = (next: boolean) => {
    if (busy) return
    setOpen(next)
    if (next) reset()
    if (!next && created) router.refresh()
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    if (form.course_ids.length === 0) {
      setError('Pick at least one course this staff member handles.')
      return
    }
    setBusy(true)
    try {
      await callStaffApi('POST', form)
      setCreated({ name: form.full_name.trim(), email: form.email.trim().toLowerCase(), password: form.password })
      router.refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add staff.')
    } finally {
      setBusy(false)
    }
  }

  const loginUrl = typeof window !== 'undefined' ? `${window.location.origin}/auth/login` : '/auth/login'
  const shareText = created
    ? `Hi ${created.name.split(' ')[0] || 'there'}, your Rethink Passion staff account is ready.\n\n` +
      `Sign in: ${loginUrl}\nEmail: ${created.email}\nPassword: ${created.password}\n\n` +
      `This is a temporary password: you'll be asked to set your own the first time you sign in.`
    : ''

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button className="w-full sm:w-auto">
          <Plus className="h-4 w-4" />
          Add staff
        </Button>
      </DialogTrigger>
      <DialogContent className="flex max-h-[calc(100dvh-2rem)] flex-col gap-0 overflow-hidden p-0 sm:max-h-[88vh] sm:max-w-xl">
        <DialogHeader className="shrink-0 px-6 pb-4 pr-12 pt-6 sm:px-7 sm:pt-7">
          <DialogTitle className="flex items-center gap-2">
            <span
              className={cn(
                'grid h-9 w-9 place-items-center rounded-xl',
                created ? 'bg-emerald-500/10 text-emerald-600' : 'bg-primary-tint text-primary',
              )}
            >
              {created ? <Check className="h-[18px] w-[18px]" /> : <UserCog className="h-[18px] w-[18px]" />}
            </span>
            {created ? 'Staff account created' : 'Add staff'}
          </DialogTitle>
          <DialogDescription>
            {created
              ? `Copy these login details and send them to ${created.name || 'the staff member'} privately. They'll set their own password the first time they sign in.`
              : 'Staff sign in on the same login page, set their own password the first time, and only see the courses you assign here.'}
          </DialogDescription>
        </DialogHeader>

        {created ? (
          <div className="flex min-h-0 flex-1 flex-col">
            <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-6 pt-1 sm:px-7 space-y-2">
              <CredentialRow label="Login page" value={loginUrl} />
              <CredentialRow label="Email" value={created.email} />
              <CredentialRow label="Password" value={created.password} mono />
            </div>
            <DialogFooter className="shrink-0 gap-2 border-t border-border bg-card px-6 py-4 sm:px-7">
              <CopyButton text={shareText} label="Copy all login details" className="h-10 px-5" />
              <div className="flex flex-col-reverse gap-2 sm:flex-row">
                <Button type="button" variant="outline" onClick={reset}>
                  <Plus className="h-4 w-4" />
                  Add another
                </Button>
                <Button type="button" variant="secondary" onClick={() => onOpenChange(false)}>
                  Done
                </Button>
              </div>
            </DialogFooter>
          </div>
        ) : (
          <form onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-6 pb-6 pt-1 sm:px-7">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="st-name" className="mb-1.5 block text-sm font-medium">
                  Full name
                </label>
                <Input
                  id="st-name"
                  value={form.full_name}
                  onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                  placeholder="Jane Doe"
                  autoFocus
                  required
                />
              </div>
              <div>
                <label htmlFor="st-email" className="mb-1.5 block text-sm font-medium">
                  Email
                </label>
                <Input
                  id="st-email"
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="jane@company.com"
                  required
                />
              </div>
            </div>

            <div>
              <label htmlFor="st-password" className="mb-1.5 block text-sm font-medium">
                Password <span className="font-normal text-muted-foreground">(auto-generated)</span>
              </label>
              <div className="flex items-center gap-2">
                <div className="relative min-w-0 flex-1">
                  <Input
                    id="st-password"
                    type={showPw ? 'text' : 'password'}
                    value={form.password}
                    readOnly
                    autoComplete="off"
                    className="pr-11 font-mono tracking-wide"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw((v) => !v)}
                    aria-label={showPw ? 'Hide password' : 'Show password'}
                    className="absolute right-1.5 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
                  >
                    {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={() => setForm({ ...form, password: generatePassword() })}
                  aria-label="Generate a new password"
                  title="Generate a new password"
                >
                  <RefreshCw className="h-4 w-4" />
                </Button>
                <CopyButton text={form.password} className="h-10" />
              </div>
              <p className="mt-1.5 text-xs text-muted-foreground">
                A temporary password is created for you to share. Staff must change it the first time they sign in.
              </p>
            </div>

            <div>
              <label htmlFor="st-courses" className="mb-1.5 block text-sm font-medium">
                Courses they handle
              </label>
              {courses.length === 0 ? (
                <p className="text-sm text-muted-foreground">Create a course first, then assign it here.</p>
              ) : (
                <CourseCombobox
                  id="st-courses"
                  multiple
                  courses={courses}
                  value={form.course_ids}
                  onChange={(course_ids) => setForm({ ...form, course_ids })}
                />
              )}
            </div>

            {error && <p className="text-sm text-destructive">{error}</p>}

            </div>
            <DialogFooter className="shrink-0 gap-2 border-t border-border bg-card px-6 py-4 sm:px-7">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={busy}>
                Cancel
              </Button>
              <Button type="submit" disabled={busy}>
                {busy ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Creating…
                  </>
                ) : (
                  <>
                    <Plus className="h-4 w-4" />
                    Create staff account
                  </>
                )}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}

/** Per-staff actions: edit assigned courses, remove account. */
export function StaffRowActions({
  staffId,
  staffName,
  courses,
  assigned,
}: {
  staffId: string
  staffName: string
  courses: CourseOption[]
  assigned: string[]
}) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [value, setValue] = useState<string[]>(assigned)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const onOpenChange = (next: boolean) => {
    if (busy) return
    setOpen(next)
    setError(null)
    if (next) setValue(assigned)
  }

  const save = async () => {
    if (value.length === 0) {
      setError('Pick at least one course.')
      return
    }
    setBusy(true)
    setError(null)
    try {
      await callStaffApi('PATCH', { staff_id: staffId, course_ids: value })
      setBusy(false)
      setOpen(false)
      router.refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save.')
      setBusy(false)
    }
  }

  const remove = async () => {
    try {
      await callStaffApi('DELETE', { staff_id: staffId })
      router.refresh()
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Could not remove staff.')
    }
  }

  return (
    <div className="flex items-center gap-2">
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogTrigger asChild>
          <Button variant="outline" size="sm">
            <Pencil className="h-3.5 w-3.5" />
            Edit courses
          </Button>
        </DialogTrigger>
        <DialogContent className="flex max-h-[calc(100dvh-2rem)] flex-col gap-0 overflow-hidden p-0 sm:max-h-[88vh] sm:max-w-lg">
          <DialogHeader className="shrink-0 px-6 pb-4 pr-12 pt-6 sm:px-7 sm:pt-7">
            <DialogTitle>Courses for {staffName}</DialogTitle>
            <DialogDescription>They will only see and manage the courses selected here.</DialogDescription>
          </DialogHeader>
          <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-6 pt-1 sm:px-7 space-y-3">
            <CourseCombobox multiple courses={courses} value={value} onChange={setValue} />
            {error && <p className="text-sm text-destructive">{error}</p>}
          </div>
          <DialogFooter className="shrink-0 gap-2 border-t border-border bg-card px-6 py-4 sm:px-7">
            <Button variant="outline" onClick={() => onOpenChange(false)} disabled={busy}>
              Cancel
            </Button>
            <Button onClick={save} disabled={busy}>
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
              Save courses
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button variant="ghost" size="icon-sm" aria-label={`Remove ${staffName}`} className="text-muted-foreground hover:text-destructive">
            <Trash2 className="h-4 w-4" />
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove {staffName}?</AlertDialogTitle>
            <AlertDialogDescription>
              Their login is deleted and they lose access to the admin panel immediately. Courses,
              students and grades are not affected.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={remove} className="bg-destructive text-white hover:bg-destructive/90">
              Remove staff
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
