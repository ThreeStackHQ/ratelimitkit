import { NextRequest, NextResponse } from 'next/server'
import { db, apiKeys, rateLimitRules } from '@ratelimitkit/db'
import { eq, and } from 'drizzle-orm'
import { createHash } from 'crypto'
import { resetRateLimit } from '@/lib/rate-limiter'

export const runtime = 'nodejs'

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

  const body = await req.json().catch(() => null)
  if (!body?.rule || !body?.identifier) {
    return NextResponse.json({ error: 'Missing required fields: rule, identifier' }, { status: 400 })
  }

  const rule = await db.query.rateLimitRules.findFirst({
    where: and(
      eq(rateLimitRules.workspaceId, keyRecord.workspaceId),
      eq(rateLimitRules.name, body.rule)
    ),
  })
  if (!rule) {
    return NextResponse.json({ error: `Rule "${body.rule}" not found` }, { status: 404 })
  }

  await resetRateLimit(`${keyRecord.workspaceId}:${rule.id}`, body.identifier)

  return NextResponse.json({ success: true, message: `Rate limit reset for ${body.identifier}` })
}
