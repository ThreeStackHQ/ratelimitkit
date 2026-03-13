import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { db, rateLimitRules, workspaceMembers } from '@ratelimitkit/db'
import { eq } from 'drizzle-orm'

export const runtime = 'nodejs'

// GET /api/rules — list all rules for workspace
export async function GET() {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const membership = await db.query.workspaceMembers.findFirst({
    where: eq(workspaceMembers.userId, session.user.id),
  })
  if (!membership) {
    return NextResponse.json({ error: 'No workspace' }, { status: 400 })
  }

  const rules = await db.query.rateLimitRules.findMany({
    where: eq(rateLimitRules.workspaceId, membership.workspaceId),
  })

  return NextResponse.json(rules)
}

// POST /api/rules — create a new rate limit rule
export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const membership = await db.query.workspaceMembers.findFirst({
    where: eq(workspaceMembers.userId, session.user.id),
  })
  if (!membership) {
    return NextResponse.json({ error: 'No workspace' }, { status: 400 })
  }

  let body: {
    name: string
    identifier?: string
    limit: number
    windowMs: number
    strategy?: 'sliding_window' | 'fixed_window' | 'token_bucket'
    burstLimit?: number
  }
  try {
    body = await req.json()
    if (!body.name || !body.limit || !body.windowMs) {
      return NextResponse.json(
        { error: 'Required: name, limit, windowMs' },
        { status: 400 }
      )
    }
    if (body.limit <= 0 || body.windowMs <= 0) {
      return NextResponse.json(
        { error: 'limit and windowMs must be > 0' },
        { status: 400 }
      )
    }
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  const [rule] = await db
    .insert(rateLimitRules)
    .values({
      workspaceId: membership.workspaceId,
      name: body.name,
      identifier: (body.identifier as 'ip' | 'user_id' | 'api_key' | 'global') ?? 'api_key',
      limit: body.limit,
      windowMs: body.windowMs,
      strategy: body.strategy ?? 'sliding_window',
      burstLimit: body.burstLimit,
      isActive: true,
    })
    .returning()

  return NextResponse.json(rule, { status: 201 })
}
