export const dynamic = 'force-dynamic'

import { getAdminContext } from '@/lib/admin-access'
import { redirect } from 'next/navigation'
import AdminNav from '@/components/admin/admin-nav'
import CommandPalette from '@/components/command-palette'
import AppTopBar from '@/components/app-topbar'

/**
 * Server-side guard for every /admin page (everyone signs in at /auth/login, which lives
 * outside this route group). A visitor may enter only if they have a row in
 * the `admins` table — that table is the entire admin allow-list. What each
 * admin can SEE is scoped by role (super admin vs staff) in Row Level Security.
 */
/** Signed-in areas are not for search engines. */
export const metadata = { robots: { index: false, follow: false } }

export default async function AdminPanelLayout({
  children,
  modal,
}: {
  children: React.ReactNode
  /** Intercepted pages (lesson, assignment, quiz…) shown as popups. */
  modal: React.ReactNode
}) {
  const ctx = await getAdminContext()

  if (!ctx) {
    redirect('/auth/login')
  }
  // First sign-in with an auto-generated password: choose your own first.
  if (ctx.mustChangePassword) {
    redirect('/auth/change-password')
  }

  const account = {
    panel: 'company' as const,
    name: ctx.fullName,
    email: ctx.email,
    roleLabel: ctx.isSuperAdmin ? 'Super admin' : 'Staff',
  }

  return (
    <div className="flex h-screen bg-background">
      <AdminNav role={ctx.role} account={account} />
      {/* pt-14 on mobile clears the fixed top bar from AdminNav. */}
      <main className="flex-1 overflow-auto bg-surface pt-14 md:pt-0">
        <AppTopBar {...account} />
        <div className="mx-auto w-full max-w-7xl">{children}</div>
        {modal}
      </main>
      <CommandPalette role="admin" />
    </div>
  )
}
