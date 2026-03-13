import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { db, rateLimitRules, workspaceMembers } from '@ratelimitkit/db'
import { eq, and } from 'drizzle-orm'

export const runtime = 'nodejs'

// PATCH /api/rules/[id] — update a rule
export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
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

  const rule = await db.query.rateLimitRules.findFirst({
    where: and(
      eq(rateLimitRules.id, params.id),
      eq(rateLimitRules.workspaceId, membership.workspaceId)
    ),
  })
  if (!rule) {
    return NextResponse.json({ error: 'Rule not found' }, { status: 404 })
  }

  const body = await req.json()
  const [updated] = await db
    .update(rateLimitRules)
    .set({
      ...(body.name !== undefined && { name: body.name }),
      ...(body.limit !== undefined && { limit: body.limit }),
      ...(body.windowMs !== undefined && { windowMs: body.windowMs }),
      ...(body.strategy !== undefined && { strategy: body.strategy }),
      ...(body.isActive !== undefined && { isActive: body.isActive }),
      ...(body.burstLimit !== undefined && { burstLimit: body.burstLimit }),
      updatedAt: new Date(),
    })
    .where(eq(rateLimitRules.id, params.id))
    .returning()

  return NextResponse.json(updated)
}

// DELETE /api/rules/[id] — delete a rule
export async function DELETE(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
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

  const rule = await db.query.rateLimitRules.findFirst({
    where: and(
      eq(rateLimitRules.id, params.id),
      eq(rateLimitRules.workspaceId, membership.workspaceId)
    ),
  })
  if (!rule) {
    return NextResponse.json({ error: 'Rule not found' }, { status: 404 })
  }

  await db.delete(rateLimitRules).where(eq(rateLimitRules.id, params.id))
  return NextResponse.json({ success: true })
}
