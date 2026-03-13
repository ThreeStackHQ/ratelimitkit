import { NextRequest, NextResponse } from 'next/server'
import { db, apiKeys, rateLimitRules } from '@ratelimitkit/db'
import { eq, and } from 'drizzle-orm'
import { createHash } from 'crypto'
import { slidingWindowCheck, fixedWindowCheck, tokenBucketCheck } from '@/lib/rate-limiter'

export const runtime = 'nodejs'

export async function GET(req: NextRequest) {
  const apiKey = req.headers.get('x-api-key')
  if (!apiKey?.startsWith('rlk_')) {
    return NextResponse.json({ error: 'Missing or invalid X-API-Key' }, { status: 401 })
  }

  const keyHash = createHash('sha256').update(apiKey).digest('hex')
  const keyRecord = await db.query.apiKeys.findFirst({
    where: and(eq(apiKeys.keyHash, keyHash), eq(apiKeys.isActive, true)),
  })
  if (!keyRecord) {
    return NextResponse.json({ error: 'Invalid or revoked API key' }, { status: 401 })
  }

  const { searchParams } = new URL(req.url)
  const ruleName = searchParams.get('rule')
  const identifier = searchParams.get('identifier')

  if (!ruleName || !identifier) {
    return NextResponse.json({ error: 'Missing query params: rule, identifier' }, { status: 400 })
  }

  const rule = await db.query.rateLimitRules.findFirst({
    where: and(
      eq(rateLimitRules.workspaceId, keyRecord.workspaceId),
      eq(rateLimitRules.name, ruleName),
      eq(rateLimitRules.isActive, true)
    ),
  })
  if (!rule) {
    return NextResponse.json({ error: `Rule "${ruleName}" not found` }, { status: 404 })
  }

  const opts = {
    ruleName: `${keyRecord.workspaceId}:${rule.id}`,
    identifier,
    limit: rule.limit,
    windowMs: rule.windowMs,
    cost: 0, // Status check — don't consume
    burstLimit: rule.burstLimit ?? undefined,
  }

  // Use fixed window for status (it's non-mutating — no cost)
  const result = await fixedWindowCheck({ ...opts, cost: 0 })

  return NextResponse.json({
    allowed: result.remaining > 0,
    remaining: result.remaining,
    resetAt: result.resetAt.toISOString(),
    limit: result.limit,
    rule: ruleName,
  })
}
