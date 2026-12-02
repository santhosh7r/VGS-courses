'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import CourseCombobox from '@/components/admin/course-combobox'
import { UserPlus, Loader2, Check, Plus } from 'lucide-react'
import { CopyButton, CredentialRow } from '@/components/admin/credentials'
import { cn } from '@/lib/utils'

interface Course {
  id: string
  title: string
}

interface AddResult {
  name: string
  email: string
  password: string
  loginUrl: string
}

/**
 * "Add student" button + dialog (super admins and staff).
 *
 * Posts to /api/company/students, which creates the student's login with an
 * auto-generated password. The team then sends the sign-in link, email and
 * temporary password; the student must set their own password on first
 * sign-in. There is no sign-up link.
 */
export default function StudentCreator({
  courses,
  batches = [],
  requireCourse = false,
}: {
  courses: Course[]
  /** All batches the caller can see; filtered to the chosen course. */
  batches?: { id: string; course_id: string; number: number; name: string }[]
  /** Staff must place every new student in one of their courses. */
  requireCourse?: boolean
}) {
  const router = useRouter()
  const [form, setForm] = useState({ full_name: '', email: '', course_id: '', batch_id: '' })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<AddResult | null>(null)
  const [open, setOpen] = useState(false)

  const EMPTY = { full_name: '', email: '', course_id: '', batch_id: '' }

  const reset = () => {
    setForm(EMPTY)
    setError(null)
    setResult(null)
  }

  const handleOpenChange = (next: boolean) => {
    if (busy) return
    setOpen(next)
    if (!next) reset()
  }

  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }))

  // Batches of the chosen course, shaped for the searchable picker.
  const batchOptions = batches
    .filter((b) => b.course_id === form.course_id)
    .sort((a, b) => a.number - b.number)
    .map((b) => ({ id: b.id, title: `${b.number} · ${b.name || `Batch ${b.number}`}` }))

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setResult(null)

    if (!form.full_name.trim() || !form.email.trim()) {
      setError('Full name and email are required.')
      return
    }
    if (requireCourse && !form.course_id) {
      setError('Choose the course this student will join.')
      return
    }

    setBusy(true)
    try {
      const res = await fetch('/api/company/students', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data?.error ?? 'Could not add this student.')
        return
      }
      setResult({
        name: data.name ?? form.full_name,
        email: data.email ?? form.email,
        password: data.password,
        loginUrl: data.loginUrl ?? `${window.location.origin}/auth/login`,
      })
      setForm(EMPTY)
      router.refresh()
    } catch {
      setError('Network error — please try again.')
    } finally {
      setBusy(false)
    }
  }

  const shareText = result
    ? `Hi ${result.name.split(' ')[0] || 'there'}, your Rethink Passion student account is ready.\n\n` +
      `Sign in: ${result.loginUrl}\nEmail: ${result.email}\nTemporary password: ${result.password}\n\n` +
      `You'll be asked to set your own password the first time you sign in.`
    : ''

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button className="w-full sm:w-auto">
          <Plus className="h-4 w-4" />
          Add student
        </Button>
      </DialogTrigger>

      <DialogContent className="flex max-h-[calc(100dvh-2rem)] flex-col gap-0 overflow-hidden p-0 sm:max-h-[88vh] sm:max-w-xl">
        <DialogHeader className="shrink-0 px-6 pb-4 pr-12 pt-6 sm:px-7 sm:pt-7">
          <DialogTitle className="flex items-center gap-2">
            <span
              className={cn(
                'grid h-9 w-9 place-items-center rounded-xl',
                result ? 'bg-emerald-500/10 text-emerald-600' : 'bg-primary-tint text-primary',
              )}
            >
              {result ? <Check className="h-[18px] w-[18px]" /> : <UserPlus className="h-[18px] w-[18px]" />}
            </span>
            {result ? 'Student account created' : 'Add a student'}
          </DialogTitle>
          <DialogDescription>
            {result
              ? `Send these login details to ${result.name || 'the student'} privately. They'll set their own password the first time they sign in.`
              : 'Creates the login with a temporary password. You send the student the sign-in link, email and password.'}
          </DialogDescription>
        </DialogHeader>

        {result ? (
          <div className="flex min-h-0 flex-1 flex-col">
            <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-6 pt-1 sm:px-7">
              <div className="space-y-2">
                <CredentialRow label="Sign-in link" value={result.loginUrl} />
                <CredentialRow label="Email" value={result.email} />
                <CredentialRow label="Temporary password" value={result.password} mono />
              </div>
              <p className="mt-3 text-xs text-muted-foreground">
                The password is shown only now. The student must change it the first time they sign in.
              </p>
            </div>
            <DialogFooter className="shrink-0 gap-2 border-t border-border bg-card px-6 py-4 sm:justify-between sm:px-7">
              <CopyButton text={shareText} label="Copy all login details" className="h-10 px-5" />
              <div className="flex flex-col-reverse gap-2 sm:flex-row">
              <Button type="button" variant="outline" onClick={reset}>
                <Plus className="h-4 w-4" />
                Add another
              </Button>
              <Button type="button" variant="secondary" onClick={() => handleOpenChange(false)}>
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
                <label htmlFor="sc-name" className="mb-1.5 block text-sm font-medium">
                  Full name
                </label>
                <Input
                  id="sc-name"
                  value={form.full_name}
                  onChange={(e) => set({ full_name: e.target.value })}
                  placeholder="Jane Doe"
                  autoFocus
                  required
                />
              </div>
              <div>
                <label htmlFor="sc-email" className="mb-1.5 block text-sm font-medium">
                  Email
                </label>
                <Input
                  id="sc-email"
                  type="email"
                  value={form.email}
                  onChange={(e) => set({ email: e.target.value })}
                  placeholder="jane@example.com"
                  required
                />
              </div>
              <div>
                <label htmlFor="sc-course" className="mb-1.5 block text-sm font-medium">
                  Course
                </label>
                <CourseCombobox
                  id="sc-course"
                  courses={courses}
                  value={form.course_id}
                  onChange={(course_id) => set({ course_id, batch_id: '' })}
                  emptyLabel={requireCourse ? undefined : 'Assign later'}
                />
              </div>
              <div>
                <label htmlFor="sc-batch" className="mb-1.5 block text-sm font-medium">
                  Batch
                </label>
                {!form.course_id ? (
                  <p className="flex h-10 items-center rounded-xl border border-dashed border-input px-3.5 text-sm text-muted-foreground">
                    Choose a course first
                  </p>
                ) : batchOptions.length === 0 ? (
                  <p className="flex h-10 items-center rounded-xl border border-dashed border-input px-3.5 text-sm text-muted-foreground">
                    This course has no batches yet
                  </p>
                ) : (
                  <CourseCombobox
                    id="sc-batch"
                    courses={batchOptions}
                    value={form.batch_id}
                    onChange={(batch_id) => set({ batch_id })}
                    emptyLabel="No batch"
                    placeholder="Search batches…"
                  />
                )}
              </div>
            </div>

            {error && <p className="text-sm text-destructive">{error}</p>}

            </div>
            <DialogFooter className="shrink-0 gap-2 border-t border-border bg-card px-6 py-4 sm:px-7">
              <Button type="button" variant="outline" onClick={() => handleOpenChange(false)} disabled={busy}>
                Cancel
              </Button>
              <Button type="submit" disabled={busy}>
                {busy ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Creating account…
                  </>
                ) : (
                  <>
                    <UserPlus className="h-4 w-4" />
                    Create student account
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
