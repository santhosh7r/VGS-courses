'use client'

import { LayoutDashboard, BookOpen, Users, Settings, UserCog, CalendarDays, PanelsTopLeft } from 'lucide-react'
import AppSidebar, { type Account, type NavItem } from '@/components/app-sidebar'

const NAV: (NavItem & { superOnly?: boolean })[] = [
  { href: '/company', label: 'Dashboard', icon: LayoutDashboard, exact: true },
  { href: '/company/courses', label: 'Courses', icon: BookOpen },
  { href: '/company/course-management', label: 'Course Management', icon: PanelsTopLeft },
  { href: '/company/calendar', label: 'Calendar', icon: CalendarDays },
  { href: '/company/students', label: 'Students', icon: Users },
  { href: '/company/staff', label: 'Staff', icon: UserCog, superOnly: true },
  { href: '/company/settings', label: 'Settings', icon: Settings },
]

/** Company panel sidebar (super admins see Staff; staff do not). */
export default function AdminNav({
  role = 'super_admin',
  account,
}: {
  role?: 'super_admin' | 'staff'
  account: Account
}) {
  const items = NAV.filter((i) => !i.superOnly || role === 'super_admin')
  return <AppSidebar items={items} account={account} storageKey="sb:admin:collapsed" />
}
