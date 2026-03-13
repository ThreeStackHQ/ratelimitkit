import { NextRequest, NextResponse } from 'next/server'
import { db, apiKeys, rateLimitRules, rateLimitChecks, violations, workspaces } from '@ratelimitkit/db'
import { eq, and, sql } from 'drizzle-orm'
import { createHash } from 'crypto'
import { slidingWindowCheck, fixedWindowCheck, tokenBucketCheck } from '@/lib/rate-limiter'

export const runtime = 'nodejs'

export async function POST(req: NextRequest) {
  // 1. Authenticate via X-API-Key header
  const apiKey = req.headers.get('x-api-key')
  if (!apiKey) {
    return NextResponse.json({ error: 'Missing X-API-Key header' }, { status: 401 })
  }

  if (!apiKey.startsWith('rlk_')) {
    return NextResponse.json({ error: 'Invalid API key format' }, { status: 401 })
  }

  const keyHash = createHash('sha256').update(apiKey).digest('hex')

  const keyRecord = await db.query.apiKeys.findFirst({
    where: and(
      eq(apiKeys.keyHash, keyHash),
      eq(apiKeys.isActive, true)
    ),
  })

  if (!keyRecord) {
    return NextResponse.json({ error: 'Invalid or revoked API key' }, { status: 401 })
  }

  // 2. Parse body
  let body: { rule: string; identifier: string; cost?: number }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  const { rule: ruleName, identifier, cost = 1 } = body

  if (!ruleName || typeof ruleName !== 'string') {
    return NextResponse.json({ error: 'Missing required field: rule' }, { status: 400 })
  }
  if (!identifier || typeof identifier !== 'string') {
    return NextResponse.json({ error: 'Missing required field: identifier' }, { status: 400 })
  }
  if (identifier.length > 512) {
    return NextResponse.json({ error: 'identifier too long (max 512 chars)' }, { status: 400 })
  }

  const workspaceId = keyRecord.workspaceId

  // 3. Check plan limit (checksUsed vs checksLimit)
  const workspace = await db.query.workspaces.findFirst({
    where: eq(workspaces.id, workspaceId),
  })
  if (!workspace) {
    return NextResponse.json({ error: 'Workspace not found' }, { status: 404 })
  }
  if (workspace.checksUsed >= workspace.checksLimit) {
    return NextResponse.json(
      { error: 'Monthly check limit exceeded. Upgrade to Pro.', allowed: false, remaining: 0 },
      { status: 402 }
    )
  }

  // 4. Find the rule (by name, scoped to workspace)
  const rule = await db.query.rateLimitRules.findFirst({
    where: and(
      eq(rateLimitRules.workspaceId, workspaceId),
      eq(rateLimitRules.name, ruleName),
      eq(rateLimitRules.isActive, true)
    ),
  })
  if (!rule) {
    return NextResponse.json(
      { error: `Rule "${ruleName}" not found or inactive` },
      { status: 404 }
    )
  }

  // 5. Run rate limit check
  let result: { allowed: boolean; remaining: number; resetAt: Date; limit: number }

  const opts = {
    ruleName: `${workspaceId}:${rule.id}`,
    identifier,
    limit: rule.limit,
    windowMs: rule.windowMs,
    cost,
    burstLimit: rule.burstLimit ?? undefined,
  }

  switch (rule.strategy) {
    case 'fixed_window':
      result = await fixedWindowCheck(opts)
      break
    case 'token_bucket':
      result = await tokenBucketCheck(opts)
      break
    case 'sliding_window':
    default:
      result = await slidingWindowCheck(opts)
  }

  // 6. Async: log check + update usage (fire-and-forget, don't block response)
  Promise.all([
    db.update(workspaces)
      .set({ checksUsed: sql`${workspaces.checksUsed} + 1` })
      .where(eq(workspaces.id, workspaceId)),

    db.insert(rateLimitChecks).values({
      workspaceId,
      ruleId: rule.id,
      identifier,
      allowed: result.allowed,
      remaining: result.remaining,
      resetAt: result.resetAt,
    }),

    db.update(apiKeys)
      .set({ lastUsedAt: new Date() })
      .where(eq(apiKeys.id, keyRecord.id)),

    // Track violations
    !result.allowed
      ? db
          .insert(violations)
          .values({
            workspaceId,
            ruleId: rule.id,
            ruleName,
            identifier,
            violationCount: 1,
            firstViolatedAt: new Date(),
            lastViolatedAt: new Date(),
          })
          .onConflictDoNothing()
      : Promise.resolve(),
  ]).catch(console.error)

  // 7. Return response
  const response = {
    allowed: result.allowed,
    remaining: result.remaining,
    resetAt: result.resetAt.toISOString(),
    limit: result.limit,
    rule: ruleName,
  }

  const headers: Record<string, string> = {
    'X-RateLimit-Limit': String(result.limit),
    'X-RateLimit-Remaining': String(result.remaining),
    'X-RateLimit-Reset': String(Math.floor(result.resetAt.getTime() / 1000)),
  }

  if (!result.allowed) {
    headers['Retry-After'] = String(Math.ceil((result.resetAt.getTime() - Date.now()) / 1000))
    return NextResponse.json(response, { status: 429, headers })
  }

  return NextResponse.json(response, { status: 200, headers })
}
