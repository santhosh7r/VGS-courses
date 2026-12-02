'use client'

import { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import Link from 'next/link'
import type { LucideIcon } from 'lucide-react'
import { ChevronsLeft, Menu, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import BrandLogo, { BrandMark } from '@/components/brand-logo'
import NotificationBell from '@/components/notification-bell'
import { UserMenu, type Panel } from '@/components/app-topbar'

export interface NavItem {
  href: string
  label: string
  icon: LucideIcon
  exact?: boolean
}

export interface Account {
  panel: Panel
  name: string
  email: string | null
  roleLabel: string
}

/**
 * Sidebar shared by the company panel and the student dashboard.
 * Navigation only — account actions (theme, settings, sign out) live in the
 * top-bar account menu. On phones the sidebar becomes a drawer and a compact
 * header carries the menu button, logo, notifications and account menu.
 */
export default function AppSidebar({
  items,
  account,
  storageKey,
}: {
  items: NavItem[]
  account: Account
  storageKey: string
}) {
  const pathname = usePathname()
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)

  useEffect(() => {
    setCollapsed(localStorage.getItem(storageKey) === '1')
  }, [storageKey])

  useEffect(() => setMobileOpen(false), [pathname])

  const toggleCollapsed = () =>
    setCollapsed((c) => {
      localStorage.setItem(storageKey, c ? '0' : '1')
      return !c
    })

  const isActive = (href: string, exact?: boolean) =>
    exact ? pathname === href : pathname === href || pathname.startsWith(href + '/')

  const notificationsHref = account.panel === 'company' ? '/company/notifications' : '/dashboard/notifications'

  return (
    <TooltipProvider delayDuration={0}>
      {/* Phone header */}
      <header className="fixed inset-x-0 top-0 z-30 flex h-14 items-center gap-2 border-b border-border bg-background/90 px-3 backdrop-blur-md md:hidden">
        <button
          onClick={() => setMobileOpen(true)}
          aria-label="Open menu"
          className="grid h-9 w-9 place-items-center rounded-full text-foreground hover:bg-muted"
        >
          <Menu className="h-5 w-5" />
        </button>
        <BrandLogo variant="wordmark" className="h-5" />
        <div className="ml-auto flex items-center gap-2">
          <NotificationBell allHref={notificationsHref} />
          <UserMenu {...account} />
        </div>
      </header>

      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm md:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-sidebar-border bg-sidebar transition-all duration-300 ease-in-out md:static',
          collapsed ? 'md:w-[76px]' : 'md:w-64',
          mobileOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0',
        )}
      >
        {/* Brand — same height as the top bar so the two lines align */}
        <div
          className={cn(
            'flex h-16 shrink-0 items-center gap-2 border-b border-sidebar-border px-5',
            collapsed && 'md:justify-center md:px-0',
          )}
        >
          {collapsed ? (
            <>
              <BrandMark className="hidden size-8 md:inline-grid" />
              <BrandLogo variant="wordmark" className="h-6 md:hidden" />
            </>
          ) : (
            <BrandLogo variant="wordmark" className="h-6" />
          )}
          <button
            onClick={() => setMobileOpen(false)}
            className="ml-auto grid h-8 w-8 place-items-center rounded-full hover:bg-sidebar-accent md:hidden"
            aria-label="Close menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {!collapsed && (
            <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Menu
            </p>
          )}
          {items.map((item) => {
            const active = isActive(item.href, item.exact)
            const link = (
              <Link
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'relative flex h-10 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors',
                  active
                    ? 'bg-primary-tint text-primary'
                    : 'text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-foreground',
                  collapsed && 'md:justify-center md:px-0',
                )}
              >
                {active && !collapsed && (
                  <span className="absolute -left-3 top-2 h-6 w-1 rounded-r-full bg-primary" aria-hidden="true" />
                )}
                <item.icon className="h-[18px] w-[18px] shrink-0" />
                {(!collapsed || mobileOpen) && <span className="flex-1 truncate">{item.label}</span>}
              </Link>
            )
            return collapsed ? (
              <Tooltip key={item.href}>
                <TooltipTrigger asChild>{link}</TooltipTrigger>
                <TooltipContent side="right">{item.label}</TooltipContent>
              </Tooltip>
            ) : (
              <div key={item.href}>{link}</div>
            )
          })}
        </nav>

        <div className="hidden border-t border-sidebar-border p-3 md:block">
          <button
            onClick={toggleCollapsed}
            className={cn(
              'flex h-9 w-full items-center gap-2 rounded-xl px-3 text-xs font-medium text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-foreground',
              collapsed && 'justify-center px-0',
            )}
          >
            <ChevronsLeft className={cn('h-4 w-4 transition-transform', collapsed && 'rotate-180')} />
            {!collapsed && <span>Collapse sidebar</span>}
          </button>
        </div>
      </aside>
    </TooltipProvider>
  )
}
