'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'

// Types
interface Rule {
  id: string
  name: string
  strategy: 'sliding_window' | 'fixed_window' | 'token_bucket'
  limit: number
  windowMs: number
  identifierType?: string
  isActive: boolean
  burstLimit?: number
}

export default function RulesPage() {
  const [rules, setRules] = useState<Rule[]>([])
  const [loading, setLoading] = useState(true)
  const [showCreate, setShowCreate] = useState(false)
  const [form, setForm] = useState({
    name: '',
    identifier: 'ip',
    strategy: 'sliding_window',
    limit: 100,
    windowMs: 60000,
    burstLimit: '',
  })

  useEffect(() => {
    fetch('/api/rules')
      .then(r => r.json())
      .then(data => { setRules(Array.isArray(data) ? data : []); setLoading(false) })
      .catch(() => setLoading(false))
  }, [])

  const windowLabel = (ms: number) => {
    if (ms < 1000) return `${ms}ms`
    if (ms < 60000) return `${ms / 1000}s`
    if (ms < 3600000) return `${ms / 60000}m`
    return `${ms / 3600000}h`
  }

  const strategyColor: Record<string, string> = {
    sliding_window: 'bg-emerald-500/10 text-emerald-400',
    fixed_window: 'bg-blue-500/10 text-blue-400',
    token_bucket: 'bg-purple-500/10 text-purple-400',
  }

  async function createRule(e: React.FormEvent) {
    e.preventDefault()
    const res = await fetch('/api/rules', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: form.name,
        identifier: form.identifier,
        strategy: form.strategy,
        limit: Number(form.limit),
        windowMs: Number(form.windowMs),
        burstLimit: form.burstLimit ? Number(form.burstLimit) : undefined,
      }),
    })
    if (res.ok) {
      const rule = await res.json()
      setRules(prev => [...prev, rule])
      setShowCreate(false)
      setForm({ name: '', identifier: 'ip', strategy: 'sliding_window', limit: 100, windowMs: 60000, burstLimit: '' })
    }
  }

  async function toggleRule(id: string, current: boolean) {
    await fetch(`/api/rules/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isActive: !current }),
    })
    setRules(prev => prev.map(r => r.id === id ? { ...r, isActive: !current } : r))
  }

  async function deleteRule(id: string) {
    if (!confirm('Delete this rule?')) return
    await fetch(`/api/rules/${id}`, { method: 'DELETE' })
    setRules(prev => prev.filter(r => r.id !== id))
  }

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-white">Rate Limit Rules</h1>
          <p className="text-slate-400 mt-1">Define and manage your rate limiting rules</p>
        </div>
        <button
          onClick={() => setShowCreate(true)}
          className="bg-accent hover:bg-emerald-600 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
        >
          + New Rule
        </button>
      </div>

      {/* Create Rule Modal */}
      {showCreate && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-surface border border-border rounded-xl p-6 w-full max-w-md">
            <h2 className="text-lg font-bold text-white mb-4">Create Rule</h2>
            <form onSubmit={createRule} className="space-y-4">
              <div>
                <label className="block text-sm text-slate-400 mb-1">Rule Name</label>
                <input
                  value={form.name}
                  onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
                  placeholder="e.g. api-limit"
                  required
                  className="w-full bg-bg border border-border rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-accent"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm text-slate-400 mb-1">Identifier</label>
                  <select
                    value={form.identifier}
                    onChange={e => setForm(p => ({ ...p, identifier: e.target.value }))}
                    className="w-full bg-bg border border-border rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-accent"
                  >
                    <option value="ip">IP Address</option>
                    <option value="user">User ID</option>
                    <option value="api_key">API Key</option>
                    <option value="custom">Custom</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm text-slate-400 mb-1">Strategy</label>
                  <select
                    value={form.strategy}
                    onChange={e => setForm(p => ({ ...p, strategy: e.target.value }))}
                    className="w-full bg-bg border border-border rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-accent"
                  >
                    <option value="sliding_window">Sliding Window</option>
                    <option value="fixed_window">Fixed Window</option>
                    <option value="token_bucket">Token Bucket</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm text-slate-400 mb-1">Limit</label>
                  <input
                    type="number"
                    value={form.limit}
                    onChange={e => setForm(p => ({ ...p, limit: Number(e.target.value) }))}
                    min={1}
                    required
                    className="w-full bg-bg border border-border rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-accent"
                  />
                </div>
                <div>
                  <label className="block text-sm text-slate-400 mb-1">Window</label>
                  <select
                    value={form.windowMs}
                    onChange={e => setForm(p => ({ ...p, windowMs: Number(e.target.value) }))}
                    className="w-full bg-bg border border-border rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-accent"
                  >
                    <option value={1000}>1 second</option>
                    <option value={10000}>10 seconds</option>
                    <option value={60000}>1 minute</option>
                    <option value={300000}>5 minutes</option>
                    <option value={900000}>15 minutes</option>
                    <option value={3600000}>1 hour</option>
                    <option value={86400000}>24 hours</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm text-slate-400 mb-1">Burst Limit (optional)</label>
                <input
                  type="number"
                  value={form.burstLimit}
                  onChange={e => setForm(p => ({ ...p, burstLimit: e.target.value }))}
                  placeholder="Leave empty for no burst"
                  className="w-full bg-bg border border-border rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-accent"
                />
              </div>
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  className="flex-1 border border-border text-slate-400 px-4 py-2 rounded-lg text-sm hover:text-white transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 bg-accent hover:bg-emerald-600 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
                >
                  Create Rule
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Rules Table */}
      {loading ? (
        <div className="text-slate-400 text-center py-16">Loading rules...</div>
      ) : rules.length === 0 ? (
        <div className="border border-border rounded-xl p-16 text-center">
          <div className="text-4xl mb-4">📋</div>
          <p className="text-white font-medium mb-2">No rules yet</p>
          <p className="text-slate-400 text-sm mb-6">Create your first rate limit rule to get started</p>
          <button
            onClick={() => setShowCreate(true)}
            className="bg-accent hover:bg-emerald-600 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
          >
            Create Rule
          </button>
        </div>
      ) : (
        <div className="border border-border rounded-xl overflow-hidden overflow-x-auto">
          <table className="w-full min-w-[700px]">
            <thead>
              <tr className="border-b border-border">
                <th className="text-left text-xs text-slate-400 font-medium px-4 py-3">Name</th>
                <th className="text-left text-xs text-slate-400 font-medium px-4 py-3">Strategy</th>
                <th className="text-left text-xs text-slate-400 font-medium px-4 py-3">Limit / Window</th>
                <th className="text-left text-xs text-slate-400 font-medium px-4 py-3">Identifier</th>
                <th className="text-left text-xs text-slate-400 font-medium px-4 py-3">Status</th>
                <th className="text-left text-xs text-slate-400 font-medium px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {rules.map((rule) => (
                <tr key={rule.id} className="border-b border-border last:border-0 hover:bg-surface/50">
                  <td className="px-4 py-3">
                    <span className="text-white text-sm font-mono">{rule.name}</span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`text-xs px-2 py-1 rounded-full font-medium ${strategyColor[rule.strategy] || 'bg-slate-500/10 text-slate-400'}`}>
                      {rule.strategy.replace(/_/g, ' ')}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span className="text-slate-300 text-sm">{rule.limit} / {windowLabel(rule.windowMs)}</span>
                    {rule.burstLimit && (
                      <span className="text-xs text-slate-500 ml-2">burst: {rule.burstLimit}</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <span className="text-slate-400 text-sm">{rule.identifierType || 'custom'}</span>
                  </td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() => toggleRule(rule.id, rule.isActive)}
                      className={`relative w-10 h-5 rounded-full transition-colors ${rule.isActive ? 'bg-accent' : 'bg-slate-700'}`}
                    >
                      <span className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full transition-transform ${rule.isActive ? 'translate-x-5' : ''}`} />
                    </button>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <Link
                        href={`/dashboard/rules/${rule.id}`}
                        className="text-xs text-slate-400 hover:text-white transition-colors"
                      >
                        View
                      </Link>
                      <button
                        onClick={() => deleteRule(rule.id)}
                        className="text-xs text-red-400 hover:text-red-300 transition-colors"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
