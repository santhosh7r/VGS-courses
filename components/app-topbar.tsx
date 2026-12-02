'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { useTheme } from 'next-themes'
import { ChevronRight, LogOut, Moon, Search, Settings, Sun } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import NotificationBell from '@/components/notification-bell'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

export type Panel = 'company' | 'student'

interface Props {
  panel: Panel
  name: string
  email: string | null
  roleLabel: string
}

const BASE: Record<Panel, string> = { company: '/company', student: '/dashboard' }

/** Human titles for each first-level section, per panel. */
const SECTIONS: Record<Panel, Record<string, string>> = {
  company: {
    '': 'Dashboard',
    courses: 'Courses',
    'course-management': 'Course Management',
    calendar: 'Calendar',
    students: 'Students',
    staff: 'Staff',
    settings: 'Settings',
    notifications: 'Notifications',
    lessons: 'Courses',
    assignments: 'Courses',
    quizzes: 'Courses',
    submissions: 'Courses',
  },
  student: {
    '': 'Dashboard',
    courses: 'My Course',
    lessons: 'My Course',
    assignments: 'My Course',
    quizzes: 'My Course',
    calendar: 'Calendar',
    leaderboard: 'Leaderboard',
    settings: 'Settings',
    notifications: 'Notifications',
  },
}

const DETAIL: Record<string, string> = {
  courses: 'Course',
  lessons: 'Lesson',
  assignments: 'Assignment',
  quizzes: 'Quiz',
  submissions: 'Submission',
  students: 'Student',
}

/** "Courses › Lesson" style breadcrumb derived from the URL. */
function useCrumbs(panel: Panel) {
  const pathname = usePathname()
  const rest = pathname.replace(BASE[panel], '').split('/').filter(Boolean)
  const section = rest[0] ?? ''
  const sectionTitle = SECTIONS[panel][section] ?? 'Dashboard'
  const sectionHref =
    section && ['lessons', 'assignments', 'quizzes', 'submissions'].includes(section)
      ? `${BASE[panel]}/courses`
      : `${BASE[panel]}${section ? `/${section}` : ''}`
  const crumbs = [{ label: sectionTitle, href: sectionHref }]
  if (rest.length > 1 && section !== 'course-management') {
    const last = rest[rest.length - 1]
    const label =
      last === 'edit'
        ? 'Edit'
        : last === 'results'
          ? 'Results'
          : last.startsWith('new-')
            ? `New ${last.slice(4)}`
            : DETAIL[section] ?? 'Details'
    crumbs.push({ label, href: pathname })
  }
  return crumbs
}

const initials = (name: string, email: string | null) =>
  (name || email || '?')
    .split(/[\s@._-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join('')

/** Avatar button + account menu (theme, settings, sign out). */
export function UserMenu({ panel, name, email, roleLabel }: Props) {
  const router = useRouter()
  const { resolvedTheme, setTheme } = useTheme()
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])
  const isDark = mounted && resolvedTheme === 'dark'

  const signOut = async () => {
    await createClient().auth.signOut()
    router.push('/auth/login')
    router.refresh()
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label="Account menu"
          className="flex items-center gap-2.5 rounded-full border border-border bg-card py-1 pl-1 pr-3 shadow-premium transition-colors hover:bg-muted"
        >
          <span className="grid h-8 w-8 place-items-center rounded-full bg-foreground text-xs font-semibold text-background">
            {initials(name, email)}
          </span>
          <span className="hidden max-w-[140px] truncate text-left text-sm font-medium lg:block">
            {name || email}
          </span>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={8} className="w-64 rounded-xl p-1.5">
        <DropdownMenuLabel className="px-2.5 py-2 font-normal">
          <p className="truncate text-sm font-semibold">{name || 'Account'}</p>
          {email && <p className="truncate text-xs text-muted-foreground">{email}</p>}
          <span className="mt-2 inline-flex rounded-full bg-primary-tint px-2 py-0.5 text-[11px] font-semibold text-primary">
            {roleLabel}
          </span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild className="cursor-pointer rounded-lg px-2.5 py-2">
          <Link href={`${BASE[panel]}/settings`}>
            <Settings className="h-4 w-4" />
            Settings
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem
          className="cursor-pointer rounded-lg px-2.5 py-2"
          onSelect={(e) => {
            e.preventDefault()
            setTheme(isDark ? 'light' : 'dark')
          }}
        >
          {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          {isDark ? 'Light mode' : 'Dark mode'}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={signOut} className="cursor-pointer rounded-lg px-2.5 py-2 text-destructive focus:text-destructive">
          <LogOut className="h-4 w-4" />
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/** Desktop top bar: breadcrumb · search · notifications · account. */
export default function AppTopBar(props: Props) {
  const crumbs = useCrumbs(props.panel)

  return (
    <header className="sticky top-0 z-20 hidden h-16 items-center gap-4 border-b border-border bg-background/85 px-6 backdrop-blur-md md:flex lg:px-8">
      <nav aria-label="Breadcrumb" className="flex min-w-0 flex-1 items-center gap-1.5 text-sm">
        {crumbs.map((c, i) => (
          <span key={c.href + i} className="flex min-w-0 items-center gap-1.5">
            {i > 0 && <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />}
            {i === crumbs.length - 1 ? (
              <span className="truncate font-semibold text-foreground">{c.label}</span>
            ) : (
              <Link href={c.href} className="truncate text-muted-foreground hover:text-foreground">
                {c.label}
              </Link>
            )}
          </span>
        ))}
      </nav>

      <button
        type="button"
        onClick={() => window.dispatchEvent(new Event('open-command-palette'))}
        className="flex h-10 w-64 items-center gap-2 rounded-full border border-border bg-card px-3.5 text-sm text-muted-foreground shadow-premium transition-colors hover:border-foreground/20 xl:w-80"
      >
        <Search className="h-4 w-4" />
        <span className="flex-1 text-left">Search…</span>
        <kbd className="rounded-md border border-border bg-muted px-1.5 py-0.5 font-mono text-[10px]">⌘K</kbd>
      </button>

      <NotificationBell allHref={`${BASE[props.panel]}/notifications`} />
      <UserMenu {...props} />
    </header>
  )
}
