import { db } from '@/lib/db'
import { subscription } from '@/lib/db/schema'
import { and, eq, isNull, or } from 'drizzle-orm'
import { NextRequest, NextResponse } from 'next/server'
import Stripe from 'stripe'

export const runtime = 'nodejs'

function getStripe() {
  const secretKey = process.env.STRIPE_SECRET_KEY
  if (!secretKey) throw new Error('STRIPE_SECRET_KEY is not set')
  return new Stripe(secretKey)
}

function getPlanForPrice(priceId?: string): string | null {
  if (!priceId) return null
  const configured: Array<[string | undefined, string]> = [
    [process.env.STRIPE_PRICE_ID_STARTER, 'starter'],
    [process.env.STRIPE_PRICE_ID_PROFESSIONAL, 'professional'],
    [process.env.STRIPE_PRICE_ID_ENTERPRISE, 'enterprise'],
  ]
  return configured.find(([id]) => id && id === priceId)?.[1] ?? null
}

async function syncSubscription(stripeSubscription: Stripe.Subscription, userIdHint?: string) {
  const fresh = await getStripe().subscriptions.retrieve(stripeSubscription.id) as unknown as {
    id: string
    customer: string | Stripe.Customer
    status: string
    metadata?: { userId?: string }
    items: { data: Array<{ price: { id: string } }> }
    current_period_start?: number
    current_period_end?: number
    canceled_at?: number | null
  }
  const customerId = typeof fresh.customer === 'string' ? fresh.customer : fresh.customer.id
  const userId = userIdHint || fresh.metadata?.userId
  const mappedPlan = getPlanForPrice(fresh.items.data[0]?.price.id)
  const plan = mappedPlan || 'free'
  const status = mappedPlan ? fresh.status : 'unmapped_price'

  let rows = await db.select().from(subscription).where(eq(subscription.stripeCustomerId, customerId)).limit(1)
  if (!rows[0] && userId) {
    await db.insert(subscription).values({ userId, stripeCustomerId: customerId, plan, status })
      .onConflictDoNothing({ target: subscription.stripeCustomerId })
    rows = await db.select().from(subscription).where(eq(subscription.stripeCustomerId, customerId)).limit(1)
  }
  if (!rows[0]) throw new Error('No PDFilio account is linked to the Stripe customer')

  await db.update(subscription).set({
    stripeSubscriptionId: fresh.id,
    plan,
    status,
    currentPeriodStart: fresh.current_period_start ? new Date(fresh.current_period_start * 1000) : null,
    currentPeriodEnd: fresh.current_period_end ? new Date(fresh.current_period_end * 1000) : null,
    canceledAt: fresh.canceled_at ? new Date(fresh.canceled_at * 1000) : null,
    updatedAt: new Date(),
  }).where(and(
    eq(subscription.stripeCustomerId, customerId),
    or(isNull(subscription.stripeSubscriptionId), eq(subscription.stripeSubscriptionId, fresh.id)),
  ))
}

export async function POST(request: NextRequest) {
  const body = await request.text()
  const signature = request.headers.get('stripe-signature')
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET

  let event: Stripe.Event
  try {
    if (!signature || !webhookSecret) {
      return NextResponse.json({ error: 'Missing Stripe signature or webhook secret' }, { status: 400 })
    }
    event = getStripe().webhooks.constructEvent(body, signature, webhookSecret)
  } catch (error) {
    console.error('Stripe webhook signature verification failed:', error)
    return NextResponse.json({ error: 'Webhook signature verification failed' }, { status: 400 })
  }

  try {
    switch (event.type) {
      case 'checkout.session.completed': {
        const checkout = event.data.object as Stripe.Checkout.Session
        if (checkout.mode === 'subscription' && checkout.subscription) {
          const subscriptionId = typeof checkout.subscription === 'string' ? checkout.subscription : checkout.subscription.id
          const stripeSubscription = await getStripe().subscriptions.retrieve(subscriptionId)
          await syncSubscription(stripeSubscription, checkout.metadata?.userId || checkout.client_reference_id || undefined)
        }
        break
      }
      case 'customer.subscription.created':
      case 'customer.subscription.updated':
      case 'customer.subscription.paused':
      case 'customer.subscription.resumed':
        await syncSubscription(event.data.object as Stripe.Subscription)
        break
      case 'customer.subscription.deleted': {
        const deleted = event.data.object as Stripe.Subscription
        const customerId = typeof deleted.customer === 'string' ? deleted.customer : deleted.customer.id
        await db.update(subscription).set({
          stripeSubscriptionId: null,
          plan: 'free',
          status: 'canceled',
          currentPeriodStart: null,
          currentPeriodEnd: null,
          canceledAt: new Date(),
          updatedAt: new Date(),
        }).where(and(
          eq(subscription.stripeCustomerId, customerId),
          eq(subscription.stripeSubscriptionId, deleted.id),
        ))
        break
      }
      case 'invoice.paid':
      case 'invoice.payment_failed': {
        const invoice = event.data.object as Stripe.Invoice & { subscription?: string | Stripe.Subscription | null }
        if (invoice.subscription) {
          const subscriptionId = typeof invoice.subscription === 'string' ? invoice.subscription : invoice.subscription.id
          const stripeSubscription = await getStripe().subscriptions.retrieve(subscriptionId)
          await syncSubscription(stripeSubscription)
        }
        break
      }
      default:
        break
    }
    return NextResponse.json({ received: true })
  } catch (error) {
    console.error('Stripe webhook processing failed:', error)
    return NextResponse.json({ error: 'Webhook processing failed' }, { status: 500 })
  }
}
