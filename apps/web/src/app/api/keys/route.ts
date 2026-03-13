import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { db, apiKeys, workspaceMembers } from '@ratelimitkit/db'
import { eq, and } from 'drizzle-orm'
import { createHash, randomBytes } from 'crypto'

export const runtime = 'nodejs'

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

  let name: string
  try {
    const body = await req.json()
    name = body.name
    if (!name || typeof name !== 'string') {
      return NextResponse.json({ error: 'Missing field: name' }, { status: 400 })
    }
    if (name.length > 100) {
      return NextResponse.json({ error: 'Name too long (max 100)' }, { status: 400 })
    }
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }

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
