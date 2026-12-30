import { NextResponse } from 'next/server'
import { headers } from 'next/headers'
import { and, eq, sql } from 'drizzle-orm'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { affiliateCommissions, affiliatePayoutRequests, affiliateProfiles } from '@/lib/db/schema'
import { MINIMUM_PAYOUT_CENTS } from '@/lib/affiliate'

export const runtime = 'nodejs'

export async function POST() {
  try {
    const session = await auth.api.getSession({ headers: await headers() })
    if (!session?.user?.id) return NextResponse.json({ error: 'Please sign in.' }, { status: 401 })
    const profiles = await db.select().from(affiliateProfiles).where(eq(affiliateProfiles.userId, session.user.id)).limit(1)
    const profile = profiles[0]
    if (!profile || profile.status !== 'approved') return NextResponse.json({ error: 'Your affiliate account must be approved.' }, { status: 403 })
    if (!profile.payoutEmail) return NextResponse.json({ error: 'Add a payout email before requesting payment.' }, { status: 400 })
    const [earnedRows, reservedRows] = await Promise.all([
      db.select({ cents: sql<number>`coalesce(sum("commissionAmountCents"), 0)::int` }).from(affiliateCommissions).where(and(
        eq(affiliateCommissions.affiliateId, profile.id), eq(affiliateCommissions.status, 'approved')
      )),
      db.select({ cents: sql<number>`coalesce(sum("amountCents"), 0)::int` }).from(affiliatePayoutRequests).where(and(
        eq(affiliatePayoutRequests.affiliateId, profile.id),
        sql`status in ('requested', 'processing', 'paid')`
      )),
    ])
    const available = Number(earnedRows[0]?.cents || 0) - Number(reservedRows[0]?.cents || 0)
    if (available < MINIMUM_PAYOUT_CENTS) return NextResponse.json({ error: 'At least $25 in approved, unpaid commissions is required.' }, { status: 400 })
    const payout = await db.insert(affiliatePayoutRequests).values({
      affiliateId: profile.id, amountCents: available,
      payoutMethod: profile.payoutMethod, payoutEmail: profile.payoutEmail,
    }).returning()
    return NextResponse.json({ payout: payout[0] }, { status: 201 })
  } catch (error) {
    console.error('Affiliate payout request failed:', error)
    return NextResponse.json({ error: 'Unable to submit payout request.' }, { status: 500 })
  }
}
