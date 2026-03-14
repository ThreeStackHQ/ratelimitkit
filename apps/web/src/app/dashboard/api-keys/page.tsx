'use client'

import { useState, useEffect } from 'react'

interface ApiKey {
  id: string
  name: string
  keyPrefix: string
  isActive: boolean
  lastUsedAt: string | null
  createdAt: string
}

export default function ApiKeysPage() {
  const [keys, setKeys] = useState<ApiKey[]>([])
  const [loading, setLoading] = useState(true)
  const [showCreate, setShowCreate] = useState(false)
  const [newKeyName, setNewKeyName] = useState('')
  const [revealedKey, setRevealedKey] = useState<string | null>(null)

  useEffect(() => {
    fetch('/api/keys')
      .then(r => r.json())
      .then(data => { setKeys(Array.isArray(data) ? data : []); setLoading(false) })
      .catch(() => setLoading(false))
  }, [])

  async function createKey(e: React.FormEvent) {
    e.preventDefault()
    const res = await fetch('/api/keys', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: newKeyName }),
    })
    if (res.ok) {
      const data = await res.json()
      setRevealedKey(data.rawKey || data.key || null)
      setNewKeyName('')
      setShowCreate(false)
      // Refresh the key list
      fetch('/api/keys')
        .then(r => r.json())
        .then(data => setKeys(Array.isArray(data) ? data : []))
    }
  }

  async function revokeKey(id: string) {
    if (!confirm('Revoke this API key? This cannot be undone.')) return
    await fetch(`/api/keys/${id}`, { method: 'DELETE' })
    setKeys(prev => prev.map(k => k.id === id ? { ...k, isActive: false } : k))
  }

  function formatDate(d: string | null) {
    if (!d) return 'Never'
    return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
  }

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-white">API Keys</h1>
          <p className="text-slate-400 mt-1">Manage your RateLimitKit API keys</p>
        </div>
        <button
          onClick={() => setShowCreate(true)}
          className="bg-accent hover:bg-emerald-600 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
        >
          + New Key
        </button>
      </div>

      {/* Revealed Key Banner */}
      {revealedKey && (
        <div className="mb-6 bg-amber-500/10 border border-amber-500/30 rounded-xl p-4">
          <div className="flex items-start gap-3">
            <span className="text-amber-400 text-lg">⚠️</span>
            <div className="flex-1 min-w-0">
              <p className="text-amber-400 font-medium text-sm mb-2">Copy your API key — it will never be shown again</p>
              <div className="flex items-center gap-3 flex-wrap">
                <code className="bg-black/30 text-amber-300 px-3 py-2 rounded-lg text-sm font-mono flex-1 break-all min-w-0">
                  {revealedKey}
                </code>
                <button
                  onClick={() => { navigator.clipboard.writeText(revealedKey); alert('Copied!') }}
                  className="shrink-0 bg-amber-500/20 hover:bg-amber-500/30 text-amber-400 px-3 py-2 rounded-lg text-xs font-medium transition-colors"
                >
                  Copy
                </button>
              </div>
            </div>
            <button onClick={() => setRevealedKey(null)} className="text-slate-500 hover:text-white text-lg leading-none shrink-0">×</button>
          </div>
        </div>
      )}

      {/* Create Key Modal */}
      {showCreate && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-surface border border-border rounded-xl p-6 w-full max-w-sm mx-4">
            <h2 className="text-lg font-bold text-white mb-4">Create API Key</h2>
            <form onSubmit={createKey} className="space-y-4">
              <div>
                <label className="block text-sm text-slate-400 mb-1">Key Name</label>
                <input
                  value={newKeyName}
                  onChange={e => setNewKeyName(e.target.value)}
                  placeholder="e.g. Production App"
                  required
                  maxLength={100}
                  className="w-full bg-bg border border-border rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-accent"
                />
              </div>
              <div className="flex gap-3">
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
                  Create
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Keys Table */}
      {loading ? (
        <div className="text-slate-400 text-center py-16">Loading keys...</div>
      ) : keys.length === 0 ? (
        <div className="border border-border rounded-xl p-16 text-center">
          <div className="text-4xl mb-4">🔑</div>
          <p className="text-white font-medium mb-2">No API keys yet</p>
          <p className="text-slate-400 text-sm mb-6">Create an API key to start using RateLimitKit</p>
          <button
            onClick={() => setShowCreate(true)}
            className="bg-accent hover:bg-emerald-600 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
          >
            Create API Key
          </button>
        </div>
      ) : (
        <div className="border border-border rounded-xl overflow-hidden overflow-x-auto">
          <table className="w-full min-w-[600px]">
            <thead>
              <tr className="border-b border-border">
                <th className="text-left text-xs text-slate-400 font-medium px-4 py-3">Name</th>
                <th className="text-left text-xs text-slate-400 font-medium px-4 py-3">Key</th>
                <th className="text-left text-xs text-slate-400 font-medium px-4 py-3">Last Used</th>
                <th className="text-left text-xs text-slate-400 font-medium px-4 py-3">Status</th>
                <th className="text-left text-xs text-slate-400 font-medium px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {keys.map((key) => (
                <tr key={key.id} className="border-b border-border last:border-0 hover:bg-surface/50">
                  <td className="px-4 py-3">
                    <span className="text-white text-sm font-medium">{key.name}</span>
                    <div className="text-xs text-slate-500 mt-0.5">Created {formatDate(key.createdAt)}</div>
                  </td>
                  <td className="px-4 py-3">
                    <code className="text-slate-300 text-sm font-mono bg-surface px-2 py-1 rounded">
                      {key.keyPrefix}••••••••••••••
                    </code>
                  </td>
                  <td className="px-4 py-3">
                    <span className="text-slate-400 text-sm">{formatDate(key.lastUsedAt)}</span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`text-xs px-2 py-1 rounded-full font-medium ${key.isActive ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'}`}>
                      {key.isActive ? 'Active' : 'Revoked'}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    {key.isActive && (
                      <button
                        onClick={() => revokeKey(key.id)}
                        className="text-xs text-red-400 hover:text-red-300 transition-colors"
                      >
                        Revoke
                      </button>
                    )}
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
