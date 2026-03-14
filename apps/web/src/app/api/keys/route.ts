import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { db, apiKeys, workspaceMembers } from '@ratelimitkit/db'
import { eq, and } from 'drizzle-orm'
import { createHash, randomBytes } from 'crypto'
import { z } from 'zod'

export const runtime = 'nodejs'

const createKeySchema = z.object({
  name: z.string().min(1).max(100),
})

function generateApiKey(): string {
  const raw = randomBytes(32).toString('hex')
  return `rlk_${raw}`
}

// GET /api/keys — list workspace API keys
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

  const keys = await db.query.apiKeys.findMany({
    where: eq(apiKeys.workspaceId, membership.workspaceId),
    columns: {
      id: true,
      name: true,
      keyPrefix: true,
      isActive: true,
      lastUsedAt: true,
      createdAt: true,
    },
  })

  return NextResponse.json(keys)
}

// POST /api/keys — create new API key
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

  const parsed = createKeySchema.safeParse(rawBody)
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Validation error', details: parsed.error.flatten().fieldErrors },
      { status: 400 }
    )
  }

  const { name } = parsed.data

  // Generate the key — only shown once
  const rawKey = generateApiKey()
  const keyHash = createHash('sha256').update(rawKey).digest('hex')
  const keyPrefix = rawKey.slice(0, 10) // "rlk_" + 6 chars

  const [created] = await db
    .insert(apiKeys)
    .values({
      workspaceId: membership.workspaceId,
      name,
      keyHash,
      keyPrefix,
      isActive: true,
    })
    .returning()

  // Return key only once
  return NextResponse.json(
    {
      id: created.id,
      name: created.name,
      keyPrefix: created.keyPrefix,
      key: rawKey, // Only shown once!
      isActive: created.isActive,
      createdAt: created.createdAt,
    },
    { status: 201 }
  )
}
