import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { subscription } from '@/lib/db/schema'
import { eq } from 'drizzle-orm'
import { headers } from 'next/headers'
import { NextResponse } from 'next/server'

export async function GET() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const rows = await db.select({
    plan: subscription.plan,
    status: subscription.status,
    currentPeriodEnd: subscription.currentPeriodEnd,
    canceledAt: subscription.canceledAt,
    customerRef: subscription.stripeCustomerId,
  }).from(subscription).where(eq(subscription.userId, session.user.id)).limit(1)

  const current = rows[0]
  const entitled = !!current && ['active', 'trialing'].includes(current.status) && current.plan !== 'free'
  return NextResponse.json({
    plan: entitled ? current.plan : 'free',
    status: current?.status || 'inactive',
    currentPeriodEnd: current?.currentPeriodEnd?.toISOString() || null,
    canceledAt: current?.canceledAt?.toISOString() || null,
    entitled,
    provider: current?.customerRef?.startsWith('paddle_') ? 'paddle' : current?.customerRef ? 'stripe' : null,
  })
}
