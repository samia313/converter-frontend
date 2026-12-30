import { NextResponse } from 'next/server'
import { headers } from 'next/headers'
import { and, eq } from 'drizzle-orm'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { affiliateProfiles, affiliateReferrals } from '@/lib/db/schema'
import { AFFILIATE_COOKIE } from '@/lib/affiliate'

export const runtime = 'nodejs'

export async function POST() {
  try {
    const session = await auth.api.getSession({ headers: await headers() })
    if (!session?.user?.id) return NextResponse.json({ error: 'Sign in required.' }, { status: 401 })
    const cookieHeader = (await headers()).get('cookie') || ''
    const match = cookieHeader.match(new RegExp('(?:^|;\\s*)' + AFFILIATE_COOKIE + '=([^;]+)'))
    if (!match) return NextResponse.json({ attributed: false })
    const code = decodeURIComponent(match[1])
    const profiles = await db.select().from(affiliateProfiles).where(and(
      eq(affiliateProfiles.referralCode, code), eq(affiliateProfiles.status, 'approved')
    )).limit(1)
    const profile = profiles[0]
    if (!profile || profile.userId === session.user.id) return NextResponse.json({ attributed: false })
    await db.insert(affiliateReferrals).values({
      affiliateId: profile.id, customerUserId: session.user.id,
    }).onConflictDoNothing({ target: affiliateReferrals.customerUserId })
    return NextResponse.json({ attributed: true })
  } catch (error) {
    console.error('Affiliate attribution failed:', error)
    return NextResponse.json({ error: 'Unable to save referral attribution.' }, { status: 500 })
  }
}
