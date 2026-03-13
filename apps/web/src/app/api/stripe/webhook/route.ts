import { NextRequest, NextResponse } from 'next/server'
import Stripe from 'stripe'
import { db, workspaces } from '@ratelimitkit/db'
import { eq } from 'drizzle-orm'

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, { apiVersion: '2024-04-10' })

const PLAN_CHECKS: Record<string, { plan: 'free' | 'pro' | 'business'; checksLimit: number }> = {
  [process.env.STRIPE_PRICE_PRO ?? '']: { plan: 'pro', checksLimit: 5_000_000 },
  [process.env.STRIPE_PRICE_BUSINESS ?? '']: { plan: 'business', checksLimit: 999_999_999 },
}

export async function POST(req: NextRequest) {
  const body = await req.text()
  const sig = req.headers.get('stripe-signature')

  if (!sig) return NextResponse.json({ error: 'Missing signature' }, { status: 400 })

  let event: Stripe.Event
  try {
    event = stripe.webhooks.constructEvent(body, sig, process.env.STRIPE_WEBHOOK_SECRET!)
  } catch (err) {
    return NextResponse.json({ error: 'Invalid signature' }, { status: 400 })
  }

  switch (event.type) {
    case 'checkout.session.completed': {
      const session = event.data.object as Stripe.Checkout.Session
      const customerId = session.customer as string
      const subscriptionId = session.subscription as string
      const priceId = session.metadata?.priceId

      if (priceId && PLAN_CHECKS[priceId]) {
        const { plan, checksLimit } = PLAN_CHECKS[priceId]
        await db
          .update(workspaces)
          .set({ plan, checksLimit, planCustomerId: customerId, planSubscriptionId: subscriptionId })
          .where(eq(workspaces.id, session.metadata?.workspaceId ?? ''))
      }
      break
    }

    case 'customer.subscription.updated': {
      const sub = event.data.object as Stripe.Subscription
      const priceId = sub.items.data[0]?.price.id

      if (priceId && PLAN_CHECKS[priceId]) {
        const { plan, checksLimit } = PLAN_CHECKS[priceId]
        await db
          .update(workspaces)
          .set({ plan, checksLimit })
          .where(eq(workspaces.planSubscriptionId, sub.id))
      }
      break
    }

    case 'customer.subscription.deleted': {
      const sub = event.data.object as Stripe.Subscription
      await db
        .update(workspaces)
        .set({ plan: 'free', checksLimit: 100_000, planSubscriptionId: null })
        .where(eq(workspaces.planSubscriptionId, sub.id))
      break
    }
  }

  return NextResponse.json({ received: true })
}
