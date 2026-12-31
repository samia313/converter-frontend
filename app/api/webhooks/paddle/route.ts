import { createHmac, timingSafeEqual } from 'node:crypto'
import { db } from '@/lib/db'
import {
  subscription,
  affiliateReferrals,
  affiliateProfiles,
  affiliateCommissions,
  affiliateRefunds,
} from '@/lib/db/schema'
import { commissionRateBps, getPlanName } from '@/lib/affiliate'
import { and, eq, sql } from 'drizzle-orm'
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

function amountInMinorUnits(value: unknown) {
  const parsed = typeof value === 'string' || typeof value === 'number' ? Number(value) : NaN
  return Number.isSafeInteger(parsed) && parsed >= 0 ? parsed : 0
}

async function recalculateCommissionForRefunds(transactionId: string) {
  const rows = await db.select().from(affiliateCommissions)
    .where(eq(affiliateCommissions.stripeInvoiceId, transactionId)).limit(1)
  const commission = rows[0]
  if (!commission) return

  const refundRows = await db.select({
    refunded: sql<number>`coalesce(sum("amountCents"), 0)::int`,
  }).from(affiliateRefunds).where(and(eq(affiliateRefunds.transactionId, transactionId), eq(affiliateRefunds.status, 'approved')))
  const refundedCents = Math.min(commission.saleAmountCents, Number(refundRows[0]?.refunded || 0))
  const remainingSaleCents = Math.max(0, commission.saleAmountCents - refundedCents)
  const remainingCommissionCents = Math.floor((remainingSaleCents * commission.rateBps) / 10000)
  let nextStatus = commission.status
  if (refundedCents >= commission.saleAmountCents && commission.status !== 'paid') nextStatus = 'reversed'
  else if (refundedCents < commission.saleAmountCents && commission.status === 'reversed') nextStatus = 'pending'

  await db.update(affiliateCommissions).set({
    refundedAmountCents: refundedCents,
    commissionAmountCents: remainingCommissionCents,
    status: nextStatus,
    updatedAt: new Date(),
  }).where(eq(affiliateCommissions.id, commission.id))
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
    const data = event?.data || {}

    if (eventType === 'transaction.completed') {
      const transactionId = typeof data.id === 'string' ? data.id : ''
      const customerId = typeof data.customer_id === 'string' ? data.customer_id : ''
      const paddleSubscriptionId = typeof data.subscription_id === 'string' ? data.subscription_id : ''
      const payoutTotals = data.details?.payout_totals
      const currency = String(payoutTotals?.currency_code || data.details?.totals?.currency_code || data.currency_code || '').toLowerCase()
      const paidCents = Math.max(0, amountInMinorUnits(payoutTotals?.subtotal) - amountInMinorUnits(payoutTotals?.discount))
      const priceId = data.details?.line_items?.[0]?.price_id || data.items?.[0]?.price?.id
      const subscriptionRows = customerId
        ? await db.select().from(subscription).where(eq(subscription.stripeCustomerId, `paddle_${customerId}`)).limit(1)
        : []
      const customerSubscription = subscriptionRows[0]
      const userId = customerSubscription?.userId || data.custom_data?.userId
      const plan = (typeof priceId === 'string' && planByPrice[priceId]) || customerSubscription?.plan || 'free'

      // Only completed, positive USD subscription transactions earn commission.
      if (transactionId && userId && paddleSubscriptionId && paidCents > 0 && currency === 'usd' && plan !== 'free') {
        const referrals = await db.select().from(affiliateReferrals)
          .where(eq(affiliateReferrals.customerUserId, String(userId))).limit(1)
        const referral = referrals[0]
        if (referral) {
          const affiliates = await db.select().from(affiliateProfiles)
            .where(eq(affiliateProfiles.id, referral.affiliateId)).limit(1)
          const affiliate = affiliates[0]
          if (affiliate?.status === 'approved') {
            const rateBps = commissionRateBps(plan)
            const commissionCents = Math.floor((paidCents * rateBps) / 10000)
            if (commissionCents > 0) {
              await db.insert(affiliateCommissions).values({
                affiliateId: affiliate.id,
                referralId: referral.id,
                stripeInvoiceId: transactionId,
                stripeSubscriptionId: paddleSubscriptionId,
                plan: getPlanName(plan),
                rateBps,
                saleAmountCents: paidCents,
                commissionAmountCents: commissionCents,
                currency,
                status: 'pending',
              }).onConflictDoNothing({ target: affiliateCommissions.stripeInvoiceId })
              await db.update(affiliateReferrals).set({
                status: 'converted',
                stripeCustomerId: customerId ? `paddle_${customerId}` : null,
                convertedAt: referral.convertedAt || new Date(),
              }).where(eq(affiliateReferrals.id, referral.id))
              // A refund webhook can arrive before the transaction webhook; apply
              // any already-recorded approved adjustments after creating the ledger row.
              await recalculateCommissionForRefunds(transactionId)
            }
          }
        }
      }
      return NextResponse.json({ received: true })
    }

    if (eventType === 'adjustment.created' || eventType === 'adjustment.updated') {
      const adjustmentId = typeof data.id === 'string' ? data.id : ''
      const transactionId = typeof data.transaction_id === 'string' ? data.transaction_id : ''
      const action = String(data.action || '').toLowerCase()
      const status = String(data.status || '').toLowerCase()
      if (adjustmentId && transactionId && (action === 'refund' || action === 'chargeback')) {
        const refundPayoutTotals = data.payout_totals
        const refundCurrency = String(refundPayoutTotals?.currency_code || data.currency_code || '').toLowerCase()
        const amountCents = refundCurrency === 'usd'
          ? Math.max(0, amountInMinorUnits(refundPayoutTotals?.subtotal ?? data.totals?.subtotal) - amountInMinorUnits(refundPayoutTotals?.discount))
          : 0
        await db.insert(affiliateRefunds).values({
          adjustmentId,
          transactionId,
          amountCents,
          status: status === 'approved' && refundCurrency === 'usd' ? 'approved' : status,
        }).onConflictDoUpdate({
          target: affiliateRefunds.adjustmentId,
          set: {
            amountCents,
            status: status === 'approved' && refundCurrency === 'usd' ? 'approved' : status,
          },
        })
        await recalculateCommissionForRefunds(transactionId)
      }
      return NextResponse.json({ received: true })
    }

    if (!['subscription.created', 'subscription.updated', 'subscription.canceled', 'subscription.past_due', 'subscription.paused', 'subscription.resumed', 'subscription.trialing', 'subscription.activated'].includes(eventType)) {
      return NextResponse.json({ received: true, ignored: true })
    }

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
