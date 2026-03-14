import { NextRequest, NextResponse } from 'next/server'
import { db, apiKeys, rateLimitRules } from '@ratelimitkit/db'
import { eq, and } from 'drizzle-orm'
import { createHash } from 'crypto'
import { resetRateLimit } from '@/lib/rate-limiter'
import { z } from 'zod'

export const runtime = 'nodejs'

const resetBodySchema = z.object({
  rule: z.string().min(1).max(255),
  identifier: z.string().min(1).max(512),
})

export async function POST(req: NextRequest) {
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

  let rawBody: unknown
  try {
    rawBody = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  const parsed = resetBodySchema.safeParse(rawBody)
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Validation error', details: parsed.error.flatten().fieldErrors },
      { status: 400 }
    )
  }

  const { rule: ruleName, identifier } = parsed.data

  const rule = await db.query.rateLimitRules.findFirst({
    where: and(
      eq(rateLimitRules.workspaceId, keyRecord.workspaceId),
      eq(rateLimitRules.name, ruleName)
    ),
  })
  if (!rule) {
    return NextResponse.json({ error: `Rule "${ruleName}" not found` }, { status: 404 })
  }

  await resetRateLimit(`${keyRecord.workspaceId}:${rule.id}`, identifier)

  return NextResponse.json({ success: true, message: `Rate limit reset for ${identifier}` })
}
