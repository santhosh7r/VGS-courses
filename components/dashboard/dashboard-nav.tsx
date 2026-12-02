'use client'

import { LayoutDashboard, BookOpen, CalendarDays, Trophy, Settings } from 'lucide-react'
import AppSidebar, { type Account, type NavItem } from '@/components/app-sidebar'

const NAV: NavItem[] = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, exact: true },
  { href: '/dashboard/courses', label: 'My Course', icon: BookOpen },
  { href: '/dashboard/calendar', label: 'Calendar', icon: CalendarDays },
  { href: '/dashboard/leaderboard', label: 'Leaderboard', icon: Trophy },
  { href: '/dashboard/settings', label: 'Settings', icon: Settings },
]

/** Student dashboard sidebar. */
export default function DashboardNav({ account }: { account: Account }) {
  return <AppSidebar items={NAV} account={account} storageKey="sb:dash:collapsed" />
}
