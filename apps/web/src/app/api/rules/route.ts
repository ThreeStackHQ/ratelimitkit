import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { db, rateLimitRules, workspaceMembers } from '@ratelimitkit/db'
import { eq } from 'drizzle-orm'
import { z } from 'zod'

export const runtime = 'nodejs'

const createRuleSchema = z.object({
  name: z.string().min(1).max(255),
  identifier: z.enum(['ip', 'user_id', 'api_key', 'global']).optional().default('api_key'),
  limit: z.number().int().min(1).max(1_000_000),
  windowMs: z.number().int().min(1000).max(86_400_000),
  strategy: z.enum(['sliding_window', 'fixed_window', 'token_bucket']).optional().default('sliding_window'),
  burstLimit: z.number().int().min(1).optional(),
})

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

  let rawBody: unknown
  try {
    rawBody = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  const parsed = createRuleSchema.safeParse(rawBody)
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Validation error', details: parsed.error.flatten().fieldErrors },
      { status: 400 }
    )
  }

  const body = parsed.data

  const [rule] = await db
    .insert(rateLimitRules)
    .values({
      workspaceId: membership.workspaceId,
      name: body.name,
      identifier: body.identifier,
      limit: body.limit,
      windowMs: body.windowMs,
      strategy: body.strategy,
      burstLimit: body.burstLimit,
      isActive: true,
    })
    .returning()

  return NextResponse.json(rule, { status: 201 })
}
