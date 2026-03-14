import { POST } from '../../app/api/stripe/webhook/route'
import { NextRequest } from 'next/server'

jest.mock('stripe', () => {
  const mockStripe = {
    webhooks: {
      constructEvent: jest.fn(),
    },
  }
  return jest.fn(() => mockStripe)
})

jest.mock('@ratelimitkit/db', () => ({
  db: {
    update: jest.fn().mockReturnValue({ set: jest.fn().mockReturnValue({ where: jest.fn() }) }),
    query: {
      workspaces: { findFirst: jest.fn() },
    },
  },
  workspaces: {},
}))

jest.mock('drizzle-orm', () => ({
  eq: jest.fn(),
}))

import Stripe from 'stripe'

const stripeInstance = new (Stripe as any)('test', { apiVersion: '2024-06-20' })

describe('POST /api/stripe/webhook', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    process.env.STRIPE_SECRET_KEY = 'sk_test_123'
    process.env.STRIPE_WEBHOOK_SECRET = 'whsec_test'
  })

  test('returns 400 for missing stripe-signature header', async () => {
    const req = new NextRequest('http://localhost/api/stripe/webhook', {
      method: 'POST',
      body: JSON.stringify({ type: 'test' }),
    })
    const res = await POST(req)
    expect(res.status).toBe(400)
  })

  test('returns 400 for invalid signature', async () => {
    stripeInstance.webhooks.constructEvent.mockImplementation(() => {
      throw new Error('Invalid signature')
    })
    const req = new NextRequest('http://localhost/api/stripe/webhook', {
      method: 'POST',
      headers: { 'stripe-signature': 'invalid_sig' },
      body: '{"type":"test"}',
    })
    const res = await POST(req)
    expect(res.status).toBe(400)
  })

  test('returns 200 for valid signature', async () => {
    stripeInstance.webhooks.constructEvent.mockReturnValue({
      type: 'checkout.session.completed',
      data: {
        object: {
          customer: 'cus_123',
          subscription: 'sub_123',
          metadata: { workspaceId: 'ws-1', priceId: 'price_test' },
        },
      },
    })
    const req = new NextRequest('http://localhost/api/stripe/webhook', {
      method: 'POST',
      headers: { 'stripe-signature': 'valid_sig' },
      body: '{"type":"checkout.session.completed"}',
    })
    const res = await POST(req)
    expect(res.status).toBe(200)
  })
})
