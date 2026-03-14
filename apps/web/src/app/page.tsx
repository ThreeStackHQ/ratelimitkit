'use client'

import Link from 'next/link'
import { useState } from 'react'

const frameworkSnippets: Record<string, string> = {
  'Next.js': `import { RateLimitKit } from '@ratelimitkit/sdk'
import { NextRequest } from 'next/server'

const rk = new RateLimitKit({ apiKey: 'rlk_...' })

export async function middleware(req: NextRequest) {
  const { allowed } = await rk.check('api', {
    identifier: req.ip!,
  })
  if (!allowed)
    return new Response('Too Many Requests', { status: 429 })
}`,
  Express: `import { RateLimitKit } from '@ratelimitkit/sdk'

const rk = new RateLimitKit({ apiKey: 'rlk_...' })

app.use(async (req, res, next) => {
  const { allowed } = await rk.check('api', {
    identifier: req.ip,
  })
  if (!allowed)
    return res.status(429).json({ error: 'Rate limited' })
  next()
})`,
  Fastify: `import { RateLimitKit } from '@ratelimitkit/sdk'

const rk = new RateLimitKit({ apiKey: 'rlk_...' })

fastify.addHook('preHandler', async (request, reply) => {
  const { allowed } = await rk.check('api', {
    identifier: request.ip,
  })
  if (!allowed) {
    reply.code(429).send({ error: 'Rate limited' })
  }
})`,
  Hono: `import { RateLimitKit } from '@ratelimitkit/sdk'

const rk = new RateLimitKit({ apiKey: 'rlk_...' })

app.use('*', async (c, next) => {
  const { allowed } = await rk.check('api', {
    identifier: c.req.header('x-forwarded-for') ?? 'anon',
  })
  if (!allowed)
    return c.text('Too Many Requests', 429)
  await next()
})`,
}

const comparisonRows = [
  { feature: 'Rate Limit Dashboard', rlk: '✅', diy: '❌', upstash: '❌' },
  { feature: 'Analytics', rlk: '✅', diy: '❌', upstash: 'Basic' },
  { feature: 'Setup time', rlk: '2 min', diy: '4+ hours', upstash: '30 min' },
  { feature: 'Price', rlk: '$9/mo', diy: '~$20/mo infra', upstash: '$0–20/mo' },
  { feature: 'Support', rlk: '✅', diy: '❌', upstash: 'Community' },
  { feature: 'Violation alerts', rlk: '✅', diy: 'Build it', upstash: '❌' },
  { feature: 'Multi-strategy', rlk: '✅', diy: 'Build it', upstash: 'Fixed only' },
]

const testimonials = [
  {
    quote: 'Spent 3 hours trying to wire up rate limiting in Redis. Set up RateLimitKit in 5 minutes. Should have started here.',
    author: 'Alex Chen',
    role: 'Indie hacker, SaaS founder',
    avatar: '👨‍💻',
  },
  {
    quote: "The dashboard is genuinely great. I caught a scraper hammering my AI endpoint — saved me $200 in GPT costs that month.",
    author: 'Mira Patel',
    role: 'Solo founder, API-first startup',
    avatar: '👩‍💻',
  },
  {
    quote: "I run 4 micro-SaaS projects. RateLimitKit protects all of them for $9/mo. It's the best $9 I spend.",
    author: 'Tom Eriksson',
    role: 'Developer & bootstrapper',
    avatar: '🧑‍🚀',
  },
]

export default function LandingPage() {
  const [activeFramework, setActiveFramework] = useState('Next.js')
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  return (
    <div className="min-h-screen bg-bg text-slate-100">
      {/* Nav */}
      <nav className="border-b border-border px-6 py-4 sticky top-0 z-40 bg-bg/95 backdrop-blur">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-2xl">🛡️</span>
            <span className="text-xl font-bold text-white">RateLimitKit</span>
          </div>
          {/* Desktop nav */}
          <div className="hidden md:flex items-center gap-8 text-sm text-slate-400">
            <Link href="#features" className="hover:text-white transition-colors">Features</Link>
            <Link href="#compare" className="hover:text-white transition-colors">Compare</Link>
            <Link href="#pricing" className="hover:text-white transition-colors">Pricing</Link>
            <Link href="/docs" className="hover:text-white transition-colors">Docs</Link>
          </div>
          <div className="hidden md:flex items-center gap-3">
            <Link
              href="/auth/signin"
              className="text-sm text-slate-400 hover:text-white transition-colors"
            >
              Sign In
            </Link>
            <Link
              href="/auth/signin"
              className="bg-accent hover:bg-emerald-600 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
            >
              Get Started Free
            </Link>
          </div>
          {/* Mobile hamburger */}
          <button
            className="md:hidden flex flex-col gap-1.5 p-2"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label="Toggle menu"
          >
            <span className={`block w-5 h-0.5 bg-white transition-transform ${mobileMenuOpen ? 'rotate-45 translate-y-2' : ''}`} />
            <span className={`block w-5 h-0.5 bg-white transition-opacity ${mobileMenuOpen ? 'opacity-0' : ''}`} />
            <span className={`block w-5 h-0.5 bg-white transition-transform ${mobileMenuOpen ? '-rotate-45 -translate-y-2' : ''}`} />
          </button>
        </div>
        {/* Mobile menu */}
        {mobileMenuOpen && (
          <div className="md:hidden mt-4 pb-4 border-t border-border pt-4 flex flex-col gap-4 text-sm text-slate-400">
            <Link href="#features" onClick={() => setMobileMenuOpen(false)} className="hover:text-white transition-colors">Features</Link>
            <Link href="#compare" onClick={() => setMobileMenuOpen(false)} className="hover:text-white transition-colors">Compare</Link>
            <Link href="#pricing" onClick={() => setMobileMenuOpen(false)} className="hover:text-white transition-colors">Pricing</Link>
            <Link href="/docs" onClick={() => setMobileMenuOpen(false)} className="hover:text-white transition-colors">Docs</Link>
            <div className="flex gap-3 pt-2">
              <Link href="/auth/signin" className="flex-1 text-center border border-border text-slate-300 px-4 py-2 rounded-lg hover:text-white transition-colors">
                Sign In
              </Link>
              <Link href="/auth/signin" className="flex-1 text-center bg-accent hover:bg-emerald-600 text-white px-4 py-2 rounded-lg transition-colors">
                Get Started
              </Link>
            </div>
          </div>
        )}
      </nav>

      {/* Hero */}
      <section className="max-w-6xl mx-auto px-6 pt-24 pb-16 text-center">
        <div className="inline-flex items-center gap-2 bg-accent/10 text-accent text-sm px-4 py-2 rounded-full mb-8">
          <span className="w-2 h-2 rounded-full bg-accent animate-pulse" />
          100k checks/month free forever
        </div>
        <h1 className="text-5xl md:text-6xl font-bold text-white mb-6 leading-tight">
          Add rate limiting to any API<br />
          <span className="text-accent">in 2 lines of code.</span>
        </h1>
        <p className="text-xl text-slate-400 mb-10 max-w-2xl mx-auto">
          Production-grade sliding window, fixed window, and token bucket rate limiting.
          Per-IP, per-user, per-API-key. Real-time dashboard. $9/mo.
        </p>

        {/* Hero code snippet */}
        <div className="max-w-xl mx-auto bg-surface border border-border rounded-xl p-6 text-left mb-10 font-mono text-sm overflow-x-auto">
          <div className="text-slate-500 mb-2"># Install the SDK</div>
          <div className="text-accent mb-4">npm install @ratelimitkit/sdk</div>
          <div className="text-slate-500 mb-2"># In your API handler</div>
          <div className="text-slate-300">
            <span className="text-purple-400">const</span>{' '}
            <span className="text-white">ratelimit</span>{' '}
            <span className="text-slate-400">=</span>{' '}
            <span className="text-purple-400">new</span>{' '}
            <span className="text-accent">RateLimitKit</span>
            <span className="text-slate-400">{'({'}</span>
            <br />
            &nbsp;&nbsp;<span className="text-blue-400">apiKey</span>
            <span className="text-slate-400">:</span>{' '}
            <span className="text-yellow-300">&apos;rlk_xxx&apos;</span>
            <br />
            <span className="text-slate-400">{'}'}</span>
            <br /><br />
            <span className="text-purple-400">const</span>{' '}
            <span className="text-slate-400">{'{'}</span>{' '}
            <span className="text-white">allowed, remaining</span>{' '}
            <span className="text-slate-400">{'}'}</span>{' '}
            <span className="text-slate-400">=</span>{' '}
            <span className="text-purple-400">await</span>{' '}
            ratelimit.<span className="text-accent">check</span>
            <span className="text-slate-400">(</span>
            <span className="text-yellow-300">&apos;api&apos;</span>
            <span className="text-slate-400">,</span>{' '}
            <span className="text-slate-400">{'{'}</span>{' '}
            <span className="text-blue-400">identifier</span>
            <span className="text-slate-400">:</span>{' '}
            req.<span className="text-white">ip</span>{' '}
            <span className="text-slate-400">{'}'}</span>
            <span className="text-slate-400">)</span>
            <br /><br />
            <span className="text-purple-400">if</span>{' '}
            <span className="text-slate-400">(!</span>allowed
            <span className="text-slate-400">)</span>{' '}
            res.<span className="text-accent">status</span>
            <span className="text-slate-400">(</span>
            <span className="text-orange-400">429</span>
            <span className="text-slate-400">).</span>
            json<span className="text-slate-400">({'{'}</span>
            error<span className="text-slate-400">:</span>{' '}
            <span className="text-yellow-300">&apos;Rate limited&apos;</span>
            <span className="text-slate-400">{'}'}</span>
            <span className="text-slate-400">)</span>
          </div>
        </div>

        <div className="flex items-center justify-center gap-4 flex-wrap">
          <Link
            href="/auth/signin"
            className="bg-accent hover:bg-emerald-600 text-white font-semibold px-8 py-3 rounded-lg transition-colors"
          >
            Start for free →
          </Link>
          <Link href="/docs" className="text-slate-400 hover:text-white transition-colors">
            Read the docs
          </Link>
        </div>
      </section>

      {/* Social Proof Metrics */}
      <section className="max-w-6xl mx-auto px-6 py-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-center">
          {[
            { value: '10M+', label: 'checks processed', icon: '⚡' },
            { value: '99.9%', label: 'uptime SLA', icon: '🟢' },
            { value: '< 5ms', label: 'avg latency', icon: '🚀' },
          ].map((stat) => (
            <div key={stat.label} className="bg-surface border border-border rounded-xl p-6">
              <div className="text-3xl mb-2">{stat.icon}</div>
              <div className="text-3xl font-bold text-white mb-1">{stat.value}</div>
              <div className="text-slate-400 text-sm">{stat.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section id="features" className="max-w-6xl mx-auto px-6 py-20">
        <h2 className="text-3xl font-bold text-white text-center mb-4">
          Everything you need to rate limit your API
        </h2>
        <p className="text-slate-400 text-center mb-12">No Redis setup. No infrastructure. Just add rate limiting.</p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              icon: '🪟',
              title: 'Sliding Window',
              desc: 'Smooth rate limiting that prevents burst attacks at window boundaries. The most accurate strategy.',
            },
            {
              icon: '🪣',
              title: 'Token Bucket',
              desc: 'Allow controlled bursts while enforcing long-term rate limits. Great for AI APIs.',
            },
            {
              icon: '🔲',
              title: 'Fixed Window',
              desc: 'Simple and predictable. Count requests per time window. Low overhead, easy to reason about.',
            },
            {
              icon: '🎯',
              title: 'Flexible Scoping',
              desc: 'Limit per IP, per user ID, per API key, or globally. Mix and match per rule.',
            },
            {
              icon: '📊',
              title: 'Real-time Dashboard',
              desc: 'See checks/hour, violation rates, and top offenders. Know who is hammering your API.',
            },
            {
              icon: '🔔',
              title: 'Violation Alerts',
              desc: 'Email alerts when a specific IP or user repeatedly exceeds your limits.',
            },
          ].map((f) => (
            <div key={f.title} className="bg-surface border border-border rounded-xl p-6">
              <div className="text-3xl mb-4">{f.icon}</div>
              <h3 className="text-white font-semibold mb-2">{f.title}</h3>
              <p className="text-slate-400 text-sm">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Framework Integration Snippets */}
      <section className="max-w-6xl mx-auto px-6 py-20">
        <h2 className="text-3xl font-bold text-white text-center mb-4">Works with your stack</h2>
        <p className="text-slate-400 text-center mb-10">Copy-paste integration for every major Node.js framework.</p>

        {/* Framework tabs */}
        <div className="flex flex-wrap gap-2 mb-6 justify-center">
          {Object.keys(frameworkSnippets).map((fw) => (
            <button
              key={fw}
              onClick={() => setActiveFramework(fw)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                activeFramework === fw
                  ? 'bg-accent text-white'
                  : 'bg-surface border border-border text-slate-400 hover:text-white'
              }`}
            >
              {fw}
            </button>
          ))}
        </div>

        {/* Code block */}
        <div className="max-w-3xl mx-auto">
          <div className="bg-surface border border-border rounded-xl overflow-hidden">
            <div className="flex items-center gap-2 px-4 py-3 border-b border-border bg-black/20">
              <span className="w-3 h-3 rounded-full bg-red-500/60" />
              <span className="w-3 h-3 rounded-full bg-yellow-500/60" />
              <span className="w-3 h-3 rounded-full bg-green-500/60" />
              <span className="ml-2 text-xs text-slate-500 font-mono">{activeFramework.toLowerCase()}.ts</span>
            </div>
            <pre className="p-6 text-sm font-mono text-slate-300 overflow-x-auto leading-relaxed">
              <code>{frameworkSnippets[activeFramework]}</code>
            </pre>
          </div>
        </div>
      </section>

      {/* Comparison Table */}
      <section id="compare" className="max-w-6xl mx-auto px-6 py-20">
        <h2 className="text-3xl font-bold text-white text-center mb-4">How we compare</h2>
        <p className="text-slate-400 text-center mb-12">See why indie devs choose RateLimitKit over DIY solutions.</p>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px]">
            <thead>
              <tr className="border-b border-border">
                <th className="text-left text-sm text-slate-400 font-medium px-4 py-3 w-48">Feature</th>
                <th className="text-center text-sm font-semibold px-4 py-3">
                  <span className="text-accent">RateLimitKit</span>
                </th>
                <th className="text-center text-sm text-slate-400 font-medium px-4 py-3">DIY Redis</th>
                <th className="text-center text-sm text-slate-400 font-medium px-4 py-3">Upstash Rate Limit</th>
              </tr>
            </thead>
            <tbody>
              {comparisonRows.map((row, i) => (
                <tr
                  key={row.feature}
                  className={`border-b border-border last:border-0 ${i % 2 === 0 ? 'bg-surface/30' : ''}`}
                >
                  <td className="px-4 py-3 text-sm text-slate-300 font-medium">{row.feature}</td>
                  <td className="px-4 py-3 text-center">
                    <span className={`text-sm font-medium ${row.rlk === '✅' ? 'text-emerald-400' : 'text-white'}`}>
                      {row.rlk}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span className={`text-sm ${row.diy === '❌' ? 'text-red-400' : row.diy === '✅' ? 'text-emerald-400' : 'text-slate-400'}`}>
                      {row.diy}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span className={`text-sm ${row.upstash === '❌' ? 'text-red-400' : row.upstash === '✅' ? 'text-emerald-400' : 'text-slate-400'}`}>
                      {row.upstash}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Testimonials */}
      <section className="max-w-6xl mx-auto px-6 py-20">
        <h2 className="text-3xl font-bold text-white text-center mb-4">Loved by indie devs</h2>
        <p className="text-slate-400 text-center mb-12">Join thousands of developers protecting their APIs.</p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {testimonials.map((t) => (
            <div key={t.author} className="bg-surface border border-border rounded-xl p-6">
              <div className="text-accent text-2xl mb-4">&ldquo;</div>
              <p className="text-slate-300 text-sm leading-relaxed mb-6">{t.quote}</p>
              <div className="flex items-center gap-3">
                <span className="text-2xl">{t.avatar}</span>
                <div>
                  <div className="text-white text-sm font-medium">{t.author}</div>
                  <div className="text-slate-500 text-xs">{t.role}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="max-w-6xl mx-auto px-6 py-20">
        <h2 className="text-3xl font-bold text-white text-center mb-12">Simple pricing</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              name: 'Free',
              price: '$0',
              period: 'forever',
              checks: '100k checks/mo',
              rules: '3 rules',
              keys: '2 API keys',
              cta: 'Get started',
              featured: false,
            },
            {
              name: 'Pro',
              price: '$9',
              period: '/month',
              checks: '5M checks/mo',
              rules: '20 rules',
              keys: '10 API keys',
              cta: 'Start Pro',
              featured: true,
            },
            {
              name: 'Business',
              price: '$29',
              period: '/month',
              checks: 'Unlimited checks',
              rules: 'Unlimited rules',
              keys: 'Unlimited API keys',
              cta: 'Start Business',
              featured: false,
            },
          ].map((p) => (
            <div
              key={p.name}
              className={`rounded-xl p-6 border ${
                p.featured
                  ? 'bg-accent/10 border-accent'
                  : 'bg-surface border-border'
              }`}
            >
              {p.featured && (
                <div className="text-accent text-xs font-semibold mb-3 uppercase tracking-wider">
                  Most Popular
                </div>
              )}
              <h3 className="text-xl font-bold text-white mb-1">{p.name}</h3>
              <div className="flex items-baseline gap-1 mb-6">
                <span className="text-4xl font-bold text-white">{p.price}</span>
                <span className="text-slate-400">{p.period}</span>
              </div>
              <ul className="space-y-3 mb-8">
                {[p.checks, p.rules, p.keys].map((feat) => (
                  <li key={feat} className="flex items-center gap-2 text-slate-300 text-sm">
                    <span className="text-accent">✓</span> {feat}
                  </li>
                ))}
              </ul>
              <Link
                href="/auth/signin"
                className={`block text-center text-sm font-medium py-2 rounded-lg transition-colors ${
                  p.featured
                    ? 'bg-accent hover:bg-emerald-600 text-white'
                    : 'bg-border hover:bg-slate-700 text-white'
                }`}
              >
                {p.cta}
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* CTA Banner */}
      <section className="max-w-6xl mx-auto px-6 py-16">
        <div className="bg-accent/10 border border-accent/30 rounded-2xl p-12 text-center">
          <h2 className="text-3xl font-bold text-white mb-4">
            Start protecting your API today.
          </h2>
          <p className="text-slate-400 mb-8">No credit card required. 100k checks free forever.</p>
          <Link
            href="/auth/signin"
            className="inline-block bg-accent hover:bg-emerald-600 text-white font-semibold px-8 py-3 rounded-lg transition-colors"
          >
            Get started free →
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border px-6 py-8 mt-8">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4 text-sm text-slate-500">
          <div className="flex items-center gap-2">
            <span>🛡️</span>
            <span>RateLimitKit by ThreeStack</span>
          </div>
          <div className="flex items-center gap-6">
            <Link href="/docs" className="hover:text-slate-300 transition-colors">Docs</Link>
            <Link href="/auth/signin" className="hover:text-slate-300 transition-colors">Sign In</Link>
          </div>
          <div>© 2026 ThreeStack. All rights reserved.</div>
        </div>
      </footer>
    </div>
  )
}
