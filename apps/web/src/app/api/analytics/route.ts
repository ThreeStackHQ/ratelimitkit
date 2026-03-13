import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { db, rateLimitChecks, workspaceMembers } from '@ratelimitkit/db'
import { eq, and, gte, lte, desc, sql } from 'drizzle-orm'

export const runtime = 'nodejs'

// GET /api/analytics?from=ISO&to=ISO&identifier=xxx
// Returns rate limit analytics for the workspace
export async function GET(req: NextRequest) {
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

  const { searchParams } = new URL(req.url)
  const identifier = searchParams.get('identifier')
  const fromStr = searchParams.get('from')
  const toStr = searchParams.get('to')

  // Default: last 24 hours
  const from = fromStr ? new Date(fromStr) : new Date(Date.now() - 24 * 60 * 60 * 1000)
  const to = toStr ? new Date(toStr) : new Date()

  if (isNaN(from.getTime()) || isNaN(to.getTime())) {
    return NextResponse.json({ error: 'Invalid date format' }, { status: 400 })
  }

  const conditions = [
    eq(rateLimitChecks.workspaceId, membership.workspaceId),
    gte(rateLimitChecks.checkedAt, from),
    lte(rateLimitChecks.checkedAt, to),
  ]
  if (identifier) {
    conditions.push(eq(rateLimitChecks.identifier, identifier))
  }

  // Total requests
  const [totals] = await db
    .select({
      total: sql<number>`count(*)`,
      allowed: sql<number>`count(*) filter (where ${rateLimitChecks.allowed} = true)`,
      blocked: sql<number>`count(*) filter (where ${rateLimitChecks.allowed} = false)`,
    })
    .from(rateLimitChecks)
    .where(and(...conditions))

  // Top identifiers by request count
  const topIdentifiers = await db
    .select({
      identifier: rateLimitChecks.identifier,
      total: sql<number>`count(*)`,
      blocked: sql<number>`count(*) filter (where ${rateLimitChecks.allowed} = false)`,
    })
    .from(rateLimitChecks)
    .where(and(...conditions))
    .groupBy(rateLimitChecks.identifier)
    .orderBy(desc(sql`count(*)`))
    .limit(10)

  // Hourly breakdown
  const hourly = await db
    .select({
      hour: sql<string>`date_trunc('hour', ${rateLimitChecks.checkedAt})`,
      total: sql<number>`count(*)`,
      blocked: sql<number>`count(*) filter (where ${rateLimitChecks.allowed} = false)`,
    })
    .from(rateLimitChecks)
    .where(and(...conditions))
    .groupBy(sql`date_trunc('hour', ${rateLimitChecks.checkedAt})`)
    .orderBy(sql`date_trunc('hour', ${rateLimitChecks.checkedAt})`)

  return NextResponse.json({
    period: { from: from.toISOString(), to: to.toISOString() },
    totals: {
      total: Number(totals.total),
      allowed: Number(totals.allowed),
      blocked: Number(totals.blocked),
      blockRate: Number(totals.total) > 0
        ? Math.round((Number(totals.blocked) / Number(totals.total)) * 100 * 100) / 100
        : 0,
    },
    topIdentifiers: topIdentifiers.map((r) => ({
      identifier: r.identifier,
      total: Number(r.total),
      blocked: Number(r.blocked),
    })),
    hourly: hourly.map((h) => ({
      hour: h.hour,
      total: Number(h.total),
      blocked: Number(h.blocked),
    })),
  })
}
