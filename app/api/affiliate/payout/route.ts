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
    const payout = await db.transaction(async (tx) => {
      // Lock the affiliate profile to prevent concurrent requests reserving the same balance.
      const locked = await tx.select().from(affiliateProfiles)
        .where(eq(affiliateProfiles.id, profile.id)).for('update').limit(1)
      if (!locked[0] || locked[0].status !== 'approved') throw new Error('Affiliate account is not approved.')
      const [earnedRows, reservedRows] = await Promise.all([
        tx.select({ cents: sql<number>`coalesce(sum("commissionAmountCents"), 0)::int` })
          .from(affiliateCommissions).where(and(
            eq(affiliateCommissions.affiliateId, profile.id), eq(affiliateCommissions.status, 'approved')
          )),
        tx.select({ cents: sql<number>`coalesce(sum("amountCents"), 0)::int` })
          .from(affiliatePayoutRequests).where(and(
            eq(affiliatePayoutRequests.affiliateId, profile.id),
            sql`status in ('requested', 'processing', 'paid')`
          )),
      ])
      const available = Number(earnedRows[0]?.cents || 0) - Number(reservedRows[0]?.cents || 0)
      if (available < MINIMUM_PAYOUT_CENTS) throw new Error('At least $25 in approved, unpaid commissions is required.')
      const inserted = await tx.insert(affiliatePayoutRequests).values({
        affiliateId: profile.id, amountCents: available,
        payoutMethod: profile.payoutMethod, payoutEmail: profile.payoutEmail!,
      }).returning()
      return inserted[0]
    })
    return NextResponse.json({ payout }, { status: 201 })
  } catch (error) {
    const message = error instanceof Error ? error.message : ''
    if (message === 'Affiliate account is not approved.') {
      return NextResponse.json({ error: message }, { status: 403 })
    }
    if (message === 'At least $25 in approved, unpaid commissions is required.') {
      return NextResponse.json({ error: message }, { status: 400 })
    }
    console.error('Affiliate payout request failed:', error)
    return NextResponse.json({ error: 'Unable to submit payout request.' }, { status: 500 })
  }
}
