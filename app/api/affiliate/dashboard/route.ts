import { NextResponse } from 'next/server'
import { headers } from 'next/headers'
import { and, desc, eq, sql } from 'drizzle-orm'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { affiliateClicks, affiliateCommissions, affiliateProfiles, affiliateReferrals, affiliatePayoutRequests } from '@/lib/db/schema'

export const runtime = 'nodejs'

export async function GET() {
  try {
    const session = await auth.api.getSession({ headers: await headers() })
    if (!session?.user?.id) return NextResponse.json({ error: 'Please sign in.' }, { status: 401 })
    const rows = await db.select().from(affiliateProfiles).where(eq(affiliateProfiles.userId, session.user.id)).limit(1)
    const profile = rows[0]
    if (!profile) return NextResponse.json({ profile: null })
    const [clickRows, referralRows, commissionRows, payoutRows, commissionHistory, payoutHistory] = await Promise.all([
      db.select({ count: sql<number>`count(*)::int` }).from(affiliateClicks).where(eq(affiliateClicks.affiliateId, profile.id)),
      db.select({ count: sql<number>`count(*)::int` }).from(affiliateReferrals).where(eq(affiliateReferrals.affiliateId, profile.id)),
      db.select({
        total: sql<number>`coalesce(sum(case when status <> 'reversed' then "commissionAmountCents" else 0 end), 0)::int`,
        pending: sql<number>`coalesce(sum(case when status = 'pending' then "commissionAmountCents" else 0 end), 0)::int`,
        approved: sql<number>`coalesce(sum(case when status = 'approved' then "commissionAmountCents" else 0 end), 0)::int`,
      }).from(affiliateCommissions).where(eq(affiliateCommissions.affiliateId, profile.id)),
      db.select({ reserved: sql<number>`coalesce(sum("amountCents"), 0)::int` }).from(affiliatePayoutRequests).where(and(
        eq(affiliatePayoutRequests.affiliateId, profile.id),
        sql`status in ('requested', 'processing', 'paid')`
      )),
      db.select({ id: affiliateCommissions.id, plan: affiliateCommissions.plan, saleAmountCents: affiliateCommissions.saleAmountCents, commissionAmountCents: affiliateCommissions.commissionAmountCents, status: affiliateCommissions.status, createdAt: affiliateCommissions.createdAt }).from(affiliateCommissions).where(eq(affiliateCommissions.affiliateId, profile.id)).orderBy(desc(affiliateCommissions.createdAt)).limit(50),
      db.select({ id: affiliatePayoutRequests.id, amountCents: affiliatePayoutRequests.amountCents, status: affiliatePayoutRequests.status, requestedAt: affiliatePayoutRequests.requestedAt, processedAt: affiliatePayoutRequests.processedAt }).from(affiliatePayoutRequests).where(eq(affiliatePayoutRequests.affiliateId, profile.id)).orderBy(desc(affiliatePayoutRequests.requestedAt)).limit(20),
    ])
    const commissions = commissionRows[0]
    const reserved = Number(payoutRows[0]?.reserved || 0)
    const available = Math.max(0, Number(commissions?.approved || 0) - reserved)
    return NextResponse.json({
      profile,
      commissions: commissionHistory,
      payouts: payoutHistory,
      stats: {
        clicks: Number(clickRows[0]?.count || 0),
        referrals: Number(referralRows[0]?.count || 0),
        earnedCents: Number(commissions?.total || 0),
        pendingCents: Number(commissions?.pending || 0),
        availableCents: available,
      },
    })
  } catch (error) {
    console.error('Affiliate dashboard failed:', error)
    return NextResponse.json({ error: 'Unable to load affiliate dashboard.' }, { status: 500 })
  }
}
