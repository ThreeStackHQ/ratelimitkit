import { POST } from '../../app/api/v1/reset/route'
import { NextRequest } from 'next/server'

jest.mock('@ratelimitkit/db', () => ({
  db: {
    query: {
      apiKeys: { findFirst: jest.fn() },
      rateLimitRules: { findFirst: jest.fn() },
    },
  },
  apiKeys: {},
  rateLimitRules: {},
}))

jest.mock('@/lib/rate-limiter', () => ({
  resetRateLimit: jest.fn().mockResolvedValue(undefined),
  slidingWindowCheck: jest.fn(),
  fixedWindowCheck: jest.fn(),
  tokenBucketCheck: jest.fn(),
}))

jest.mock('drizzle-orm', () => ({
  eq: jest.fn(),
  and: jest.fn(),
}))

import { db } from '@ratelimitkit/db'

const validKey = 'rlk_resetkey1234567890123456789012345678'

const mockKeyRecord = {
  id: 'key-1',
  workspaceId: 'ws-1',
  isActive: true,
}

const mockRule = {
  id: 'rule-1',
  workspaceId: 'ws-1',
  name: 'api-limit',
}

function makeRequest(body: any, apiKey?: string) {
  return new NextRequest('http://localhost/api/v1/reset', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(apiKey !== undefined ? { 'X-API-Key': apiKey } : {}),
    },
    body: JSON.stringify(body),
  })
}

describe('POST /api/v1/reset', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    ;(db.query.apiKeys.findFirst as jest.Mock).mockResolvedValue(mockKeyRecord)
    ;(db.query.rateLimitRules.findFirst as jest.Mock).mockResolvedValue(mockRule)
  })

  test('returns 401 for missing or invalid API key', async () => {
    const req = makeRequest({ rule: 'api-limit', identifier: 'user-1' })
    const res = await POST(req)
    expect(res.status).toBe(401)
  })

  test('returns 401 for invalid API key not in DB', async () => {
    ;(db.query.apiKeys.findFirst as jest.Mock).mockResolvedValue(null)
    const req = makeRequest({ rule: 'api-limit', identifier: 'user-1' }, validKey)
    const res = await POST(req)
    expect(res.status).toBe(401)
  })

  test('returns 200 on successful reset', async () => {
    const req = makeRequest({ rule: 'api-limit', identifier: 'user-1' }, validKey)
    const res = await POST(req)
    expect(res.status).toBe(200)
    const data = await res.json()
    expect(data.success).toBe(true)
  })
})
