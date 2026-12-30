import { NextRequest, NextResponse } from 'next/server'
import { headers } from 'next/headers'
import { eq } from 'drizzle-orm'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { affiliateProfiles } from '@/lib/db/schema'
import { makeReferralCode } from '@/lib/affiliate'

export const runtime = 'nodejs'

export async function POST(request: NextRequest) {
  try {
    const session = await auth.api.getSession({ headers: await headers() })
    if (!session?.user?.id) return NextResponse.json({ error: 'Please sign in to apply.' }, { status: 401 })
    const body = await request.json()
    const displayName = typeof body.displayName === 'string' ? body.displayName.trim().slice(0, 100) : ''
    const website = typeof body.website === 'string' ? body.website.trim().slice(0, 500) : ''
    const promotionMethod = typeof body.promotionMethod === 'string' ? body.promotionMethod.trim().slice(0, 1000) : ''
    const payoutEmail = typeof body.payoutEmail === 'string' ? body.payoutEmail.trim().slice(0, 254) : ''
    if (!displayName || !promotionMethod || !payoutEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payoutEmail)) {
      return NextResponse.json({ error: 'Enter your name, promotion method and a valid payout email.' }, { status: 400 })
    }
    const existing = await db.select().from(affiliateProfiles).where(eq(affiliateProfiles.userId, session.user.id)).limit(1)
    if (existing[0]) return NextResponse.json({ profile: existing[0] })
    const profile = await db.insert(affiliateProfiles).values({
      userId: session.user.id, referralCode: makeReferralCode(), displayName,
      website: website || null, promotionMethod, payoutEmail, payoutMethod: 'paypal',
    }).returning()
    return NextResponse.json({ profile: profile[0] }, { status: 201 })
  } catch (error) {
    console.error('Affiliate application failed:', error)
    return NextResponse.json({ error: 'Unable to submit application right now.' }, { status: 500 })
  }
}
