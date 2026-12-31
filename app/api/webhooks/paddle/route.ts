import { createHmac, timingSafeEqual } from 'node:crypto'
import { db } from '@/lib/db'
import { subscription } from '@/lib/db/schema'
import { eq } from 'drizzle-orm'
import { NextRequest, NextResponse } from 'next/server'

export const runtime = 'nodejs'

const planByPrice: Record<string, string> = {
  pri_01mb5jvf9vby9da11292xg043e: 'starter',
  pri_01mb5jxd8v30ws5x0s0exjwcav: 'starter',
  pri_01mb5k0kyxbvybs3extcedbczd: 'pro',
  pri_01mb5k2x3w91f0516fnvz84sj2: 'pro',
  pri_01mb5k58pb4z5nndkd2ypg86ga: 'advanced',
  pri_01mb5k7gwr7b95esnk1z7g4xs5: 'advanced',
}

function verifySignature(rawBody: string, signatureHeader: string, secret: string) {
  const parts = signatureHeader.split(';').map((part) => part.trim().split('='))
  const timestamp = parts.find(([key]) => key === 'ts')?.[1]
  const signatures = parts.filter(([key]) => key === 'h1').map(([, value]) => value)
  if (!timestamp || signatures.length === 0 || !/^\d+$/.test(timestamp)) return false
  if (Math.abs(Date.now() / 1000 - Number(timestamp)) > 5) return false

  const expected = createHmac('sha256', secret).update(`${timestamp}:${rawBody}`).digest('hex')
  const expectedBuffer = Buffer.from(expected, 'hex')
  return signatures.some((signature) => {
    if (!/^[a-f0-9]{64}$/i.test(signature)) return false
    const actualBuffer = Buffer.from(signature, 'hex')
    return actualBuffer.length === expectedBuffer.length && timingSafeEqual(actualBuffer, expectedBuffer)
  })
}

export async function POST(request: NextRequest) {
  const secret = process.env.PADDLE_WEBHOOK_SECRET
  const signature = request.headers.get('paddle-signature')
  if (!secret || !signature) return NextResponse.json({ error: 'Webhook verification is not configured.' }, { status: 400 })

  const rawBody = await request.text()
  if (!verifySignature(rawBody, signature, secret)) {
    return NextResponse.json({ error: 'Invalid Paddle webhook signature.' }, { status: 400 })
  }

  try {
    const event = JSON.parse(rawBody)
    const eventType = event?.event_type
    if (!['subscription.created', 'subscription.updated', 'subscription.canceled', 'subscription.past_due', 'subscription.paused', 'subscription.resumed'].includes(eventType)) {
      return NextResponse.json({ received: true, ignored: true })
    }

    const data = event?.data
    const customerId = data?.customer_id
    const subscriptionId = data?.id
    if (!customerId || !subscriptionId) return NextResponse.json({ error: 'Subscription event is missing identifiers.' }, { status: 400 })

    const customerRef = `paddle_${customerId}`
    const existingByCustomer = await db.select().from(subscription).where(eq(subscription.stripeCustomerId, customerRef)).limit(1)
    const userId = data?.custom_data?.userId || existingByCustomer[0]?.userId
    if (!userId) {
      console.error('Paddle subscription event has no linked PDFilio user:', event?.event_id)
      return NextResponse.json({ error: 'Subscription is not linked to a PDFilio user.' }, { status: 422 })
    }

    const priceId = data?.items?.[0]?.price?.id
    const plan = planByPrice[priceId] || existingByCustomer[0]?.plan || 'free'
    const status = data?.status || (eventType === 'subscription.canceled' ? 'canceled' : 'inactive')
    const periodStart = data?.current_billing_period?.starts_at ? new Date(data.current_billing_period.starts_at) : null
    const periodEnd = data?.current_billing_period?.ends_at ? new Date(data.current_billing_period.ends_at) : null
    const canceledAt = data?.canceled_at ? new Date(data.canceled_at) : null

    const existingByUser = await db.select().from(subscription).where(eq(subscription.userId, userId)).limit(1)
    if (existingByUser[0] && !existingByUser[0].stripeCustomerId.startsWith('paddle_')) {
      console.error('Paddle event refused to overwrite a different billing provider:', event?.event_id)
      return NextResponse.json({ error: 'This account is already linked to another billing provider.' }, { status: 409 })
    }
    const values = {
      stripeCustomerId: customerRef,
      stripeSubscriptionId: subscriptionId,
      plan: status === 'canceled' ? 'free' : plan,
      status,
      currentPeriodStart: periodStart,
      currentPeriodEnd: periodEnd,
      canceledAt,
      updatedAt: new Date(),
    }

    if (existingByUser[0]) {
      await db.update(subscription).set(values).where(eq(subscription.userId, userId))
    } else {
      await db.insert(subscription).values({ userId, ...values })
    }

    return NextResponse.json({ received: true })
  } catch (error) {
    console.error('Paddle webhook processing failed:', error)
    return NextResponse.json({ error: 'Webhook processing failed.' }, { status: 500 })
  }
}
