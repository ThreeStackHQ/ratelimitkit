import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { db, apiKeys, workspaceMembers } from '@ratelimitkit/db'
import { eq, and } from 'drizzle-orm'

export const runtime = 'nodejs'

// PATCH /api/keys/[id] — rename a key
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

  const key = await db.query.apiKeys.findFirst({
    where: and(
      eq(apiKeys.id, params.id),
      eq(apiKeys.workspaceId, membership.workspaceId)
    ),
  })
  if (!key) {
    return NextResponse.json({ error: 'Key not found' }, { status: 404 })
  }

  const { name } = await req.json()
  const [updated] = await db
    .update(apiKeys)
    .set({ name })
    .where(eq(apiKeys.id, params.id))
    .returning({ id: apiKeys.id, name: apiKeys.name, keyPrefix: apiKeys.keyPrefix, isActive: apiKeys.isActive })

  return NextResponse.json(updated)
}

// DELETE /api/keys/[id] — revoke a key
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

  const key = await db.query.apiKeys.findFirst({
    where: and(
      eq(apiKeys.id, params.id),
      eq(apiKeys.workspaceId, membership.workspaceId)
    ),
  })
  if (!key) {
    return NextResponse.json({ error: 'Key not found' }, { status: 404 })
  }

  // Soft delete — mark as inactive
  const [updated] = await db
    .update(apiKeys)
    .set({ isActive: false })
    .where(eq(apiKeys.id, params.id))
    .returning({ id: apiKeys.id, isActive: apiKeys.isActive })

  return NextResponse.json({ success: true, ...updated })
}
