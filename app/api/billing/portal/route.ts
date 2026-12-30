import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { subscription } from '@/lib/db/schema'
import { eq } from 'drizzle-orm'
import { headers } from 'next/headers'
import { NextResponse } from 'next/server'
import Stripe from 'stripe'

export const runtime = 'nodejs'

export async function POST() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Please sign in to manage billing.' }, { status: 401 })
  }

  const rows = await db.select().from(subscription).where(eq(subscription.userId, session.user.id)).limit(1)
  const customerId = rows[0]?.stripeCustomerId
  if (!customerId) {
    return NextResponse.json({ error: 'No billing profile was found for this account.' }, { status: 404 })
  }

  const secretKey = process.env.STRIPE_SECRET_KEY
  if (!secretKey) {
    return NextResponse.json({ error: 'Billing management is not configured yet.' }, { status: 503 })
  }

  try {
    const stripe = new Stripe(secretKey)
    const configuredUrl = process.env.NEXT_PUBLIC_SITE_URL || process.env.BETTER_AUTH_URL || 'https://pdfilio.com'
    const portal = await stripe.billingPortal.sessions.create({
      customer: customerId,
      return_url: `${new URL(configuredUrl).origin}/dashboard`,
    })
    return NextResponse.json({ url: portal.url })
  } catch (error) {
    console.error('Stripe billing portal creation failed:', error)
    return NextResponse.json({ error: 'Billing management could not be opened. Please try again.' }, { status: 500 })
  }
}
