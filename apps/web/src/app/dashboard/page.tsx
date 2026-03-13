import { auth } from '@/lib/auth'
import { db, workspaces, workspaceMembers, rateLimitChecks, violations, rateLimitRules, apiKeys } from '@ratelimitkit/db'
import { eq, and, gte, count, sql } from 'drizzle-orm'

export default async function DashboardPage() {
  const session = await auth()
  if (!session?.user?.id) return null

  const membership = await db.query.workspaceMembers.findFirst({
    where: eq(workspaceMembers.userId, session.user.id),
  })

  const workspace = membership
    ? await db.query.workspaces.findFirst({ where: eq(workspaces.id, membership.workspaceId) })
    : null
  if (!workspace) return <div className="p-8 text-slate-400">No workspace found.</div>

  const since24h = new Date(Date.now() - 24 * 60 * 60 * 1000)

  const [totalChecks24h, totalViolations24h, activeRules, activeKeys] = await Promise.all([
    db
      .select({ count: count() })
      .from(rateLimitChecks)
      .where(and(
        eq(rateLimitChecks.workspaceId, workspace.id),
        gte(rateLimitChecks.checkedAt, since24h)
      ))
      .then((r) => r[0]?.count ?? 0),

    db
      .select({ count: count() })
      .from(violations)
      .where(and(
        eq(violations.workspaceId, workspace.id),
        gte(violations.lastViolatedAt, since24h)
      ))
      .then((r) => r[0]?.count ?? 0),

    db
      .select({ count: count() })
      .from(rateLimitRules)
      .where(and(
        eq(rateLimitRules.workspaceId, workspace.id),
        eq(rateLimitRules.isActive, true)
      ))
      .then((r) => r[0]?.count ?? 0),

    db
      .select({ count: count() })
      .from(apiKeys)
      .where(and(
        eq(apiKeys.workspaceId, workspace.id),
        eq(apiKeys.isActive, true)
      ))
      .then((r) => r[0]?.count ?? 0),
  ])

  const usagePercent = Math.round((workspace.checksUsed / workspace.checksLimit) * 100)

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white mb-1">Overview</h1>
        <p className="text-slate-400 text-sm">{workspace.name}</p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        {[
          { label: 'Checks (24h)', value: totalChecks24h.toLocaleString(), color: 'text-accent' },
          { label: 'Violations (24h)', value: totalViolations24h.toLocaleString(), color: 'text-danger' },
          { label: 'Active Rules', value: String(activeRules), color: 'text-white' },
          { label: 'API Keys', value: String(activeKeys), color: 'text-white' },
        ].map((card) => (
          <div key={card.label} className="bg-surface border border-border rounded-xl p-5">
            <div className={`text-3xl font-bold mb-1 ${card.color}`}>{card.value}</div>
            <div className="text-sm text-slate-400">{card.label}</div>
          </div>
        ))}
      </div>

      {/* Monthly Usage */}
      <div className="bg-surface border border-border rounded-xl p-6 mb-6">
        <h2 className="text-white font-semibold mb-4">Monthly Usage</h2>
        <div className="flex items-center justify-between mb-2">
          <span className="text-slate-400 text-sm">
            {workspace.checksUsed.toLocaleString()} / {workspace.checksLimit.toLocaleString()} checks
          </span>
          <span className={`text-sm font-medium ${usagePercent > 80 ? 'text-warning' : 'text-accent'}`}>
            {usagePercent}%
          </span>
        </div>
        <div className="h-2 bg-border rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all ${usagePercent > 80 ? 'bg-warning' : 'bg-accent'}`}
            style={{ width: `${Math.min(usagePercent, 100)}%` }}
          />
        </div>
        <div className="mt-2 text-xs text-slate-500 capitalize">
          Plan: <span className="text-white">{workspace.plan}</span>
          {workspace.plan === 'free' && (
            <span className="ml-2">
              —{' '}
              <a href="/dashboard/billing" className="text-accent hover:underline">
                Upgrade for 5M+ checks
              </a>
            </span>
          )}
        </div>
      </div>

      {/* Quick Actions */}
      <div className="flex gap-3">
        <a
          href="/dashboard/rules"
          className="bg-accent hover:bg-accent-hover text-white text-sm font-medium px-5 py-2 rounded-lg transition-colors"
        >
          + New Rule
        </a>
        <a
          href="/dashboard/api-keys"
          className="bg-surface hover:bg-border text-slate-300 text-sm font-medium px-5 py-2 rounded-lg border border-border transition-colors"
        >
          + New API Key
        </a>
      </div>
    </div>
  )
}
