import Link from 'next/link'
import { CheckCircle2 } from 'lucide-react'
import BrandLogo, { Spark } from '@/components/brand-logo'

const COPY = {
  student: {
    title: 'Learn AI by doing,',
    italic: 'one day at a time.',
    points: [
      'Prompt engineering that gets reliable results',
      'Agentic AI: how agents plan, use tools and act',
      'Automate the boring work in your day-to-day',
    ],
  },
  admin: {
    title: 'Run the programme',
    italic: 'with clarity.',
    points: [
      'Create courses, lessons, quizzes and assignments',
      'Review, grade and give feedback in one place',
      'Track every learner’s progress and Execution Score',
    ],
  },
} as const

/**
 * Split-screen frame shared by every sign-in / sign-up screen.
 * Left: brand panel (desktop only). Right: the form, vertically centred.
 */
export default function AuthShell({
  children,
  variant = 'student',
}: {
  children: React.ReactNode
  variant?: 'student' | 'admin'
}) {
  const copy = COPY[variant]

  return (
    <div className="grid min-h-screen bg-background lg:grid-cols-[1.05fr_1fr]">
      {/* Brand panel */}
      <aside className="relative hidden flex-col justify-between overflow-hidden border-r border-border bg-surface p-10 lg:flex xl:p-14">
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-48 -right-48">
          <div className="h-[560px] w-[560px] rounded-full border border-border" />
          <div className="absolute inset-[80px] rounded-full border border-border" />
          <div className="absolute inset-[160px] rounded-full border border-border" />
          <div className="absolute inset-[230px] rounded-full bg-primary/10 blur-2xl" />
        </div>

        <Link href="/" className="relative w-fit" aria-label="Rethink Passion home">
          <BrandLogo variant="wordmark" className="h-7" />
        </Link>

        <div className="relative max-w-md">
          {variant === 'admin' && (
            <span className="mb-5 inline-flex rounded-full bg-primary-tint px-3 py-1 text-xs font-semibold text-primary">
              Company
            </span>
          )}
          <h2 className="font-display text-[52px] leading-[0.95] xl:text-[60px]">
            {copy.title}
            <span className="block italic">{copy.italic}</span>
          </h2>
          <ul className="mt-8 space-y-3">
            {copy.points.map((p) => (
              <li key={p} className="flex items-start gap-3 text-[15px] text-muted-foreground">
                <CheckCircle2 className="mt-0.5 h-[18px] w-[18px] shrink-0 text-primary" />
                {p}
              </li>
            ))}
          </ul>
        </div>

        <div className="relative flex items-center justify-between text-xs text-muted-foreground">
          <span>
            &copy; {new Date().getFullYear()}{' '}
            <a
              href="https://www.velozityglobal.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-foreground underline-offset-4 transition-colors hover:text-primary hover:underline"
            >
              Velozity Global Solutions
            </a>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Spark className="h-3 w-3 text-primary" />
            Learn by doing
          </span>
        </div>
      </aside>

      {/* Form */}
      <main className="flex flex-col items-center justify-center px-5 py-10 sm:px-8">
        <div className="w-full max-w-[400px] animate-fade-rise">
          <Link href="/" className="mb-10 inline-block lg:hidden" aria-label="Rethink Passion home">
            <BrandLogo variant="wordmark" className="h-6" />
          </Link>
          {children}
        </div>
      </main>
    </div>
  )
}
