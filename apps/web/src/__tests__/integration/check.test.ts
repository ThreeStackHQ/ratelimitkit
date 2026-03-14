import { POST } from '../../app/api/v1/check/route'
import { NextRequest } from 'next/server'
import { createHash } from 'crypto'

// Mock the DB module
jest.mock('@ratelimitkit/db', () => ({
  db: {
    query: {
      apiKeys: { findFirst: jest.fn() },
      rateLimitRules: { findFirst: jest.fn() },
      workspaces: { findFirst: jest.fn() },
    },
    update: jest.fn().mockReturnValue({ set: jest.fn().mockReturnValue({ where: jest.fn() }) }),
    insert: jest.fn().mockReturnValue({ values: jest.fn().mockReturnValue({ onConflictDoNothing: jest.fn() }) }),
  },
  apiKeys: {},
  rateLimitRules: {},
  rateLimitChecks: {},
  violations: {},
  workspaces: {},
}))

jest.mock('@/lib/rate-limiter', () => ({
  slidingWindowCheck: jest.fn(),
  fixedWindowCheck: jest.fn(),
  tokenBucketCheck: jest.fn(),
  resetRateLimit: jest.fn(),
}))

jest.mock('drizzle-orm', () => ({
  eq: jest.fn(),
  and: jest.fn(),
  sql: jest.fn((strings: any, ...values: any[]) => strings[0]),
}))

import { db } from '@ratelimitkit/db'
import { slidingWindowCheck } from '@/lib/rate-limiter'

const validApiKey = 'rlk_testkey12345678901234567890123456789'
const keyHash = createHash('sha256').update(validApiKey).digest('hex')

const mockKeyRecord = {
  id: 'key-1',
  workspaceId: 'ws-1',
  isActive: true,
  keyHash,
}

const mockWorkspace = {
  id: 'ws-1',
  checksUsed: 100,
  checksLimit: 1_000_000,
  plan: 'free',
}

const mockRule = {
  id: 'rule-1',
  workspaceId: 'ws-1',
  name: 'api-limit',
  strategy: 'sliding_window' as const,
  limit: 100,
  windowMs: 60000,
  isActive: true,
}

const mockCheckResult = {
  allowed: true,
  remaining: 99,
  resetAt: new Date(Date.now() + 60000),
  limit: 100,
}

function makeRequest(body: any, apiKey?: string) {
  return new NextRequest('http://localhost/api/v1/check', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(apiKey !== undefined ? { 'X-API-Key': apiKey } : {}),
    },
    body: JSON.stringify(body),
  })
}

describe('POST /api/v1/check', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    ;(db.query.apiKeys.findFirst as jest.Mock).mockResolvedValue(mockKeyRecord)
    ;(db.query.workspaces.findFirst as jest.Mock).mockResolvedValue(mockWorkspace)
    ;(db.query.rateLimitRules.findFirst as jest.Mock).mockResolvedValue(mockRule)
    ;(slidingWindowCheck as jest.Mock).mockResolvedValue(mockCheckResult)
    const updateMock = jest.fn().mockReturnValue({ where: jest.fn() })
    ;(db.update as jest.Mock).mockReturnValue({ set: updateMock })
    const onConflictMock = jest.fn()
    const valuesMock = jest.fn().mockReturnValue({ onConflictDoNothing: onConflictMock })
    ;(db.insert as jest.Mock).mockReturnValue({ values: valuesMock })
  })

  test('returns 401 when X-API-Key header is missing', async () => {
    const req = makeRequest({ rule: 'api-limit', identifier: 'user-1' })
    const res = await POST(req)
    expect(res.status).toBe(401)
    const data = await res.json()
    expect(data.error).toMatch(/missing/i)
  })

  test('returns 401 when API key has invalid format (no rlk_ prefix)', async () => {
    const req = makeRequest({ rule: 'api-limit', identifier: 'user-1' }, 'invalid_key_format')
    const res = await POST(req)
    expect(res.status).toBe(401)
  })

  test('returns 401 when API key is not found in DB', async () => {
    ;(db.query.apiKeys.findFirst as jest.Mock).mockResolvedValue(null)
    const req = makeRequest({ rule: 'api-limit', identifier: 'user-1' }, validApiKey)
    const res = await POST(req)
    expect(res.status).toBe(401)
  })

  test('returns 402 when workspace check limit exceeded', async () => {
    ;(db.query.workspaces.findFirst as jest.Mock).mockResolvedValue({
      ...mockWorkspace,
      checksUsed: 1_000_000,
      checksLimit: 1_000_000,
    })
    const req = makeRequest({ rule: 'api-limit', identifier: 'user-1' }, validApiKey)
    const res = await POST(req)
    expect(res.status).toBe(402)
    const data = await res.json()
    expect(data.allowed).toBe(false)
  })

  test('returns 404 when rule not found', async () => {
    ;(db.query.rateLimitRules.findFirst as jest.Mock).mockResolvedValue(null)
    const req = makeRequest({ rule: 'nonexistent-rule', identifier: 'user-1' }, validApiKey)
    const res = await POST(req)
    expect(res.status).toBe(404)
  })

  test('returns 200 with allowed=true within rate limit', async () => {
    const req = makeRequest({ rule: 'api-limit', identifier: 'user-1' }, validApiKey)
    const res = await POST(req)
    expect(res.status).toBe(200)
    const data = await res.json()
    expect(data.allowed).toBe(true)
    expect(data.remaining).toBe(99)
    expect(data.rule).toBe('api-limit')
    expect(res.headers.get('X-RateLimit-Limit')).toBe('100')
    expect(res.headers.get('X-RateLimit-Remaining')).toBe('99')
  })

  test('returns 429 with allowed=false when rate limited', async () => {
    ;(slidingWindowCheck as jest.Mock).mockResolvedValue({
      allowed: false,
      remaining: 0,
      resetAt: new Date(Date.now() + 30000),
      limit: 100,
    })
    const req = makeRequest({ rule: 'api-limit', identifier: 'user-1' }, validApiKey)
    const res = await POST(req)
    expect(res.status).toBe(429)
    const data = await res.json()
    expect(data.allowed).toBe(false)
    expect(data.remaining).toBe(0)
    expect(res.headers.get('Retry-After')).toBeTruthy()
  })

  test('returns 400 for missing required fields', async () => {
    const req = makeRequest({ rule: 'api-limit' }, validApiKey) // missing identifier
    const res = await POST(req)
    expect(res.status).toBe(400)
  })
})
