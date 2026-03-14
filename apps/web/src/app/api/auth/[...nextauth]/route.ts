import { handlers } from '@/lib/auth'
import { NextRequest, NextResponse } from 'next/server'
import { fixedWindowCheck } from '@/lib/rate-limiter'

export const runtime = 'nodejs'

// Rate limit: 20 requests/minute per IP on all auth endpoints
async function checkAuthRateLimit(req: NextRequest): Promise<NextResponse | null> {
  const ip =
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
    req.headers.get('x-real-ip') ??
    '127.0.0.1'

  const result = await fixedWindowCheck({
    ruleName: 'system:auth',
    identifier: ip,
    limit: 20,
    windowMs: 60_000,
    cost: 1,
  })

  if (!result.allowed) {
    return NextResponse.json(
      { error: 'Too many requests. Please try again later.' },
      {
        status: 429,
        headers: {
          'Retry-After': String(Math.ceil((result.resetAt.getTime() - Date.now()) / 1000)),
          'X-RateLimit-Limit': '20',
          'X-RateLimit-Remaining': '0',
          'X-RateLimit-Reset': String(Math.floor(result.resetAt.getTime() / 1000)),
        },
      }
    )
  }

  return null
}

export async function GET(req: NextRequest) {
  const limited = await checkAuthRateLimit(req)
  if (limited) return limited
  return handlers.GET(req)
}

export async function POST(req: NextRequest) {
  const limited = await checkAuthRateLimit(req)
  if (limited) return limited
  return handlers.POST(req)
}
