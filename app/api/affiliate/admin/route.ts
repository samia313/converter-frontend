import { NextRequest, NextResponse } from 'next/server'
import { headers } from 'next/headers'
import { and, desc, eq, inArray } from 'drizzle-orm'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { affiliateProfiles, affiliatePayoutRequests, affiliateCommissions } from '@/lib/db/schema'

export const runtime = 'nodejs'

async function isAdmin() {
  const session = await auth.api.getSession({ headers: await headers() })
  const allowed = (process.env.AFFILIATE_ADMIN_EMAILS || '').split(',').map(v => v.trim().toLowerCase()).filter(Boolean)
  return Boolean(session?.user?.email && allowed.includes(session.user.email.toLowerCase()))
}

export async function GET() {
  try {
    if (!await isAdmin()) return NextResponse.json({ error: 'Forbidden.' }, { status: 403 })
    const [profiles, payouts, commissions] = await Promise.all([
      db.select().from(affiliateProfiles).orderBy(desc(affiliateProfiles.createdAt)),
      db.select().from(affiliatePayoutRequests).orderBy(desc(affiliatePayoutRequests.requestedAt)),
      db.select().from(affiliateCommissions).orderBy(desc(affiliateCommissions.createdAt)),
    ])
    return NextResponse.json({ profiles, payouts, commissions })
  } catch (error) {
    console.error('Affiliate admin listing failed:', error)
    return NextResponse.json({ error: 'Unable to load affiliate administration.' }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest) {
  try {
    if (!await isAdmin()) return NextResponse.json({ error: 'Forbidden.' }, { status: 403 })
    const body = await request.json()
    const id = typeof body.id === 'string' ? body.id : ''
    const action = typeof body.action === 'string' ? body.action : ''
    if (!id) return NextResponse.json({ error: 'Missing record ID.' }, { status: 400 })
    if (['approve', 'reject', 'suspend'].includes(action)) {
      const status = action === 'approve' ? 'approved' : action === 'reject' ? 'rejected' : 'suspended'
      const updated = await db.update(affiliateProfiles).set({ status, updatedAt: new Date() })
        .where(eq(affiliateProfiles.id, id)).returning()
      if (!updated[0]) return NextResponse.json({ error: 'Affiliate not found.' }, { status: 404 })
      return NextResponse.json({ profile: updated[0] })
    }
    if (['approve-commission', 'reverse-commission'].includes(action)) {
      const status = action === 'approve-commission' ? 'approved' : 'reversed'
      const allowedCurrentStatuses = action === 'approve-commission' ? ['pending'] : ['pending', 'approved']
      const updated = await db.update(affiliateCommissions).set({ status, updatedAt: new Date() })
        .where(and(
          eq(affiliateCommissions.id, id),
          inArray(affiliateCommissions.status, allowedCurrentStatuses),
        )).returning()
      if (!updated[0]) return NextResponse.json({
        error: 'Commission not found or cannot be changed from its current status.',
      }, { status: 409 })
      return NextResponse.json({ commission: updated[0] })
    }
    if (['mark-paid', 'reject-payout'].includes(action)) {
      const status = action === 'mark-paid' ? 'paid' : 'rejected'
      const updated = await db.update(affiliatePayoutRequests).set({ status, processedAt: new Date() })
        .where(and(
          eq(affiliatePayoutRequests.id, id),
          inArray(affiliatePayoutRequests.status, ['requested', 'processing']),
        )).returning()
      if (!updated[0]) return NextResponse.json({
        error: 'Payout request not found or already processed.',
      }, { status: 409 })
      return NextResponse.json({ payout: updated[0] })
    }
    return NextResponse.json({ error: 'Unsupported action.' }, { status: 400 })
  } catch (error) {
    console.error('Affiliate admin update failed:', error)
    return NextResponse.json({ error: 'Unable to update this record.' }, { status: 500 })
  }
}
