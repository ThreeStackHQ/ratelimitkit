'use client'

import { useState, useEffect } from 'react'

interface AnalyticsData {
  totalChecks: number
  totalAllowed: number
  totalBlocked: number
  blockRate: number
  checksPerHour: { hour: string; checks: number; blocked: number }[]
  topOffenders: { identifier: string; violations: number }[]
  topRules: { ruleName: string; checks: number; blocked: number }[]
}

export default function AnalyticsPage() {
  const [data, setData] = useState<AnalyticsData | null>(null)
  const [loading, setLoading] = useState(true)
  const [period, setPeriod] = useState<'24h' | '7d' | '30d'>('24h')

  useEffect(() => {
    setLoading(true)
    fetch(`/api/analytics?period=${period}`)
      .then(r => r.json())
      .then(d => { setData(d); setLoading(false) })
      .catch(() => setLoading(false))
  }, [period])

  function fmt(n: number): string {
    if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`
    if (n >= 1_000) return `${(n / 1_000).toFixed(1)}k`
    return String(n)
  }

  return (
    <div className="p-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-8 flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Analytics</h1>
          <p className="text-slate-400 mt-1">Monitor your rate limiting activity</p>
        </div>
        <div className="flex items-center gap-2 bg-surface border border-border rounded-lg p-1">
          {(['24h', '7d', '30d'] as const).map(p => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={`px-3 py-1.5 rounded text-sm font-medium transition-colors ${
                period === p ? 'bg-accent text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="text-slate-400 text-center py-24">Loading analytics...</div>
      ) : !data ? (
        <div className="border border-border rounded-xl p-16 text-center">
          <div className="text-4xl mb-4">📊</div>
          <p className="text-white font-medium mb-2">No analytics data yet</p>
          <p className="text-slate-400 text-sm">Start making API checks to see data here.</p>
        </div>
      ) : (
        <>
          {/* Stats Grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            {[
              { label: 'Total Checks', value: fmt(data.totalChecks), icon: '⚡', color: 'text-white' },
              { label: 'Allowed', value: fmt(data.totalAllowed), icon: '✅', color: 'text-emerald-400' },
              { label: 'Blocked', value: fmt(data.totalBlocked), icon: '🚫', color: 'text-red-400' },
              { label: 'Block Rate', value: `${(data.blockRate * 100).toFixed(1)}%`, icon: '📈', color: 'text-amber-400' },
            ].map(stat => (
              <div key={stat.label} className="bg-surface border border-border rounded-xl p-5">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-slate-400 text-xs">{stat.label}</span>
                  <span className="text-xl">{stat.icon}</span>
                </div>
                <div className={`text-2xl font-bold ${stat.color}`}>{stat.value}</div>
              </div>
            ))}
          </div>

          {/* Checks Over Time */}
          {data.checksPerHour && data.checksPerHour.length > 0 && (
            <div className="bg-surface border border-border rounded-xl p-6 mb-6">
              <h2 className="text-sm font-medium text-white mb-4">Checks over time</h2>
              <div className="flex items-end gap-1 h-24 overflow-x-auto">
                {data.checksPerHour.map((h, i) => {
                  const max = Math.max(...data.checksPerHour.map(x => x.checks), 1)
                  const heightPct = (h.checks / max) * 100
                  const blockedPct = h.checks > 0 ? (h.blocked / h.checks) * 100 : 0
                  return (
                    <div
                      key={i}
                      className="flex-1 min-w-[6px] flex flex-col justify-end gap-px"
                      title={`${h.hour}: ${h.checks} checks, ${h.blocked} blocked`}
                    >
                      <div
                        className="rounded-sm bg-red-500/50"
                        style={{ height: `${(heightPct * blockedPct) / 100}%` }}
                      />
                      <div
                        className="rounded-sm bg-accent/60"
                        style={{ height: `${heightPct * (1 - blockedPct / 100)}%` }}
                      />
                    </div>
                  )
                })}
              </div>
              <div className="flex items-center gap-4 mt-3 text-xs text-slate-500">
                <span className="flex items-center gap-1"><span className="w-3 h-2 rounded-sm bg-accent/60 inline-block" /> Allowed</span>
                <span className="flex items-center gap-1"><span className="w-3 h-2 rounded-sm bg-red-500/50 inline-block" /> Blocked</span>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Top Offenders */}
            <div className="bg-surface border border-border rounded-xl p-6">
              <h2 className="text-sm font-medium text-white mb-4">Top offenders</h2>
              {data.topOffenders && data.topOffenders.length > 0 ? (
                <div className="space-y-3">
                  {data.topOffenders.slice(0, 8).map((o, i) => (
                    <div key={i} className="flex items-center justify-between">
                      <code className="text-slate-300 text-xs font-mono truncate max-w-[200px]">{o.identifier}</code>
                      <span className="text-red-400 text-xs font-medium ml-2 shrink-0">{fmt(o.violations)} violations</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-slate-500 text-sm">No violations in this period. 🎉</p>
              )}
            </div>

            {/* Top Rules */}
            <div className="bg-surface border border-border rounded-xl p-6">
              <h2 className="text-sm font-medium text-white mb-4">Activity by rule</h2>
              {data.topRules && data.topRules.length > 0 ? (
                <div className="space-y-3">
                  {data.topRules.slice(0, 8).map((r, i) => (
                    <div key={i} className="flex items-center justify-between">
                      <span className="text-slate-300 text-xs font-mono truncate max-w-[200px]">{r.ruleName}</span>
                      <div className="flex items-center gap-3 ml-2 shrink-0">
                        <span className="text-slate-400 text-xs">{fmt(r.checks)} checks</span>
                        {r.blocked > 0 && (
                          <span className="text-red-400 text-xs">{fmt(r.blocked)} blocked</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-slate-500 text-sm">No rule activity in this period.</p>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  )
}
