import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { subscription } from '@/lib/db/schema'
import { eq } from 'drizzle-orm'
import { headers } from 'next/headers'
import { NextRequest, NextResponse } from 'next/server'

export const runtime = 'nodejs'

const prices = {
  starter: { month: 'pri_01mb5jvf9vby9da11292xg043e', year: 'pri_01mb5jxd8v30ws5x0s0exjwcav' },
  pro: { month: 'pri_01mb5k0kyxbvybs3extcedbczd', year: 'pri_01mb5k2x3w91f0516fnvz84sj2' },
  advanced: { month: 'pri_01mb5k58pb4z5nndkd2ypg86ga', year: 'pri_01mb5k7gwr7b95esnk1z7g4xs5' },
} as const

type Plan = keyof typeof prices
type Interval = 'month' | 'year'

export async function POST(request: NextRequest) {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user?.id || !session.user.email) {
    return NextResponse.json({ error: 'Please sign in before starting checkout.' }, { status: 401 })
  }

  let plan: Plan
  let interval: Interval
  try {
    const body = await request.json()
    if (!Object.hasOwn(prices, body?.plan) || !['month', 'year'].includes(body?.interval)) {
      return NextResponse.json({ error: 'Select a valid plan and billing interval.' }, { status: 400 })
    }
    plan = body.plan as Plan
    interval = body.interval as Interval
  } catch {
    return NextResponse.json({ error: 'Invalid checkout request.' }, { status: 400 })
  }

  if (!process.env.NEXT_PUBLIC_PADDLE_CLIENT_TOKEN) {
    return NextResponse.json({ error: 'Paddle checkout is not configured yet.' }, { status: 503 })
  }

  const existing = await db.select().from(subscription).where(eq(subscription.userId, session.user.id)).limit(1)
  if (existing[0] && !existing[0].stripeCustomerId.startsWith('paddle_')) {
    return NextResponse.json({ error: 'This account has an existing billing profile with another payment provider. Please contact support before changing providers.' }, { status: 409 })
  }
  if (existing[0] && ['active', 'trialing', 'past_due', 'paused'].includes(existing[0].status) && existing[0].plan !== 'free') {
    return NextResponse.json({ error: 'An active subscription already exists for this account. Manage your current plan from your account.' }, { status: 409 })
  }

  return NextResponse.json({
    priceId: prices[plan][interval],
    plan,
    interval,
    email: session.user.email,
    userId: session.user.id,
  })
}
