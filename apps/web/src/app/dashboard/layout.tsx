import { auth } from '@/lib/auth'
import { redirect } from 'next/navigation'
import Link from 'next/link'

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await auth()
  if (!session?.user) redirect('/auth/signin')

  return (
    <div className="flex min-h-screen bg-bg">
      {/* Sidebar */}
      <aside className="w-64 border-r border-border flex flex-col">
        <div className="p-6 border-b border-border">
          <div className="flex items-center gap-2">
            <span className="text-xl">🛡️</span>
            <span className="font-bold text-white">RateLimitKit</span>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-1">
          {[
            { href: '/dashboard', label: 'Overview', icon: '📊' },
            { href: '/dashboard/rules', label: 'Rules', icon: '📋' },
            { href: '/dashboard/api-keys', label: 'API Keys', icon: '🔑' },
            { href: '/dashboard/analytics', label: 'Analytics', icon: '📈' },
            { href: '/dashboard/violations', label: 'Violations', icon: '⚠️' },
            { href: '/dashboard/billing', label: 'Billing', icon: '💳' },
          ].map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="flex items-center gap-3 px-3 py-2 rounded-lg text-slate-400 hover:text-white hover:bg-surface transition-colors text-sm"
            >
              <span>{item.icon}</span>
              <span>{item.label}</span>
            </Link>
          ))}
        </nav>

        <div className="p-4 border-t border-border">
          <div className="text-xs text-slate-500">
            {session.user.email}
          </div>
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 overflow-auto">{children}</main>
    </div>
  )
}
