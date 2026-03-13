import Link from 'next/link'

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-bg text-slate-100">
      {/* Nav */}
      <nav className="border-b border-border px-6 py-4">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-2xl">🛡️</span>
            <span className="text-xl font-bold text-white">RateLimitKit</span>
          </div>
          <div className="hidden md:flex items-center gap-8 text-sm text-slate-400">
            <Link href="#features" className="hover:text-white transition-colors">Features</Link>
            <Link href="#pricing" className="hover:text-white transition-colors">Pricing</Link>
            <Link href="/docs" className="hover:text-white transition-colors">Docs</Link>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/auth/signin"
              className="text-sm text-slate-400 hover:text-white transition-colors"
            >
              Sign In
            </Link>
            <Link
              href="/auth/signin"
              className="bg-accent hover:bg-accent-hover text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
            >
              Get Started Free
            </Link>
          </div>
        </div>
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

        {/* Code snippet */}
        <div className="max-w-xl mx-auto bg-surface border border-border rounded-xl p-6 text-left mb-10 font-mono text-sm">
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

        <div className="flex items-center justify-center gap-4">
          <Link
            href="/auth/signin"
            className="bg-accent hover:bg-accent-hover text-white font-semibold px-8 py-3 rounded-lg transition-colors"
          >
            Start for free →
          </Link>
          <Link href="/docs" className="text-slate-400 hover:text-white transition-colors">
            Read the docs
          </Link>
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
                    ? 'bg-accent hover:bg-accent-hover text-white'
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
            className="inline-block bg-accent hover:bg-accent-hover text-white font-semibold px-8 py-3 rounded-lg transition-colors"
          >
            Get started free →
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border px-6 py-8 mt-8">
        <div className="max-w-6xl mx-auto flex items-center justify-between text-sm text-slate-500">
          <div className="flex items-center gap-2">
            <span>🛡️</span>
            <span>RateLimitKit by ThreeStack</span>
          </div>
          <div>© 2026 ThreeStack. All rights reserved.</div>
        </div>
      </footer>
    </div>
  )
}
