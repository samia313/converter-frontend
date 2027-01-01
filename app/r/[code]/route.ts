import { NextRequest, NextResponse } from 'next/server'
import { eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { affiliateClicks, affiliateProfiles } from '@/lib/db/schema'
import { AFFILIATE_COOKIE, AFFILIATE_COOKIE_MAX_AGE, visitorKey } from '@/lib/affiliate'
import { randomUUID } from 'crypto'

export const runtime = 'nodejs'

export async function GET(request: NextRequest, context: { params: Promise<{ code: string }> }) {
  const destination = new URL('/', request.url)
  try {
    const { code } = await context.params
    const profiles = await db.select().from(affiliateProfiles)
      .where(eq(affiliateProfiles.referralCode, code)).limit(1)
    const profile = profiles[0]
    if (!profile || profile.status !== 'approved') return NextResponse.redirect(destination)

    const requestedPath = request.nextUrl.searchParams.get('to') || '/'
    const safePath = requestedPath.startsWith('/') && !requestedPath.startsWith('//') && !requestedPath.includes('\\')
      ? requestedPath.slice(0, 500)
      : '/'
    const existingVisitor = request.cookies.get('pdfilio_aff_visitor')?.value || randomUUID()
    const key = visitorKey(existingVisitor)
    await db.insert(affiliateClicks).values({
      affiliateId: profile.id,
      visitorKey: key,
      landingPath: safePath,
    })

    const response = NextResponse.redirect(new URL(safePath, request.url))
    response.cookies.set('pdfilio_aff_visitor', existingVisitor, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: AFFILIATE_COOKIE_MAX_AGE,
    })
    // Preserve the first referral source for the full attribution window.
    // Subsequent affiliate-link visits still count as clicks but cannot replace first-touch attribution.
    response.cookies.set(AFFILIATE_COOKIE, request.cookies.get(AFFILIATE_COOKIE)?.value || code, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: AFFILIATE_COOKIE_MAX_AGE,
    })
    return response
  } catch (error) {
    // Keep the public site usable if the affiliate migration has not yet been applied.
    console.error('Affiliate referral redirect unavailable:', error)
    return NextResponse.redirect(destination)
  }
}
