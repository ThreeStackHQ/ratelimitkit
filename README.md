# 🛡️ RateLimitKit

> Rate limiting as a service for indie SaaS — Upstash Rate Limit wrapped in a proper product at $9/mo

Add production-grade rate limiting to any API in 2 lines of code.

## Features

- **Multiple strategies** — Sliding window, fixed window, token bucket
- **Flexible scoping** — Per-IP, per-user, per-API-key, or global
- **Real-time dashboard** — Visualize checks, violations, and top consumers
- **Drop-in SDK** — `@ratelimitkit/sdk` works with any Node.js framework
- **Violation alerts** — Email alerts when limits are repeatedly exceeded

## Pricing

| Plan | Checks/mo | Price |
|------|-----------|-------|
| Free | 100k | $0 |
| Pro | 5M | $9/mo |
| Business | Unlimited | $29/mo |

## Quick Start

```bash
npm install @ratelimitkit/sdk
```

```typescript
import { RateLimitKit } from '@ratelimitkit/sdk'

const ratelimit = new RateLimitKit({ apiKey: 'rlk_xxx' })

// In your API handler
const { allowed, remaining, resetAt } = await ratelimit.check('my-api', {
  identifier: req.ip  // or req.userId, req.apiKey, etc.
})

if (!allowed) {
  return res.status(429).json({ error: 'Rate limit exceeded', resetAt })
}
```

## Development

```bash
pnpm install
cp .env.example .env.local
pnpm db:push
pnpm dev
```

## Stack

- **Framework:** Next.js 14, TypeScript
- **Database:** PostgreSQL + Drizzle ORM
- **Rate limit state:** Redis (Upstash compatible)
- **Auth:** NextAuth.js v5 (Google + Magic Link)
- **Payments:** Stripe
- **Email:** Resend
- **Monorepo:** pnpm + Turborepo

## Deployment

Deploy to `ratelimitkit.threestack.io` via Coolify.
DNS: A record → 46.62.246.46 (Cloudflare proxied)
