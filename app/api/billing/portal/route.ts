import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { subscription } from '@/lib/db/schema'
import { eq } from 'drizzle-orm'
import { headers } from 'next/headers'
import { NextResponse } from 'next/server'

export const runtime = 'nodejs'

export async function POST() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user?.id) return NextResponse.json({ error: 'Please sign in to manage billing.' }, { status: 401 })

  const rows = await db.select().from(subscription).where(eq(subscription.userId, session.user.id)).limit(1)
  const customerRef = rows[0]?.stripeCustomerId
  if (!customerRef?.startsWith('paddle_')) {
    return NextResponse.json({ error: 'No Paddle billing profile was found for this account.' }, { status: 404 })
  }

  const apiKey = process.env.PADDLE_API_KEY
  if (!apiKey) return NextResponse.json({ error: 'Paddle billing management is not configured yet.' }, { status: 503 })

  try {
    const customerId = customerRef.slice('paddle_'.length)
    const response = await fetch(`https://api.paddle.com/customers/${encodeURIComponent(customerId)}/portal-sessions`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
      cache: 'no-store',
    })
    const payload = await response.json()
    const url = payload?.data?.urls?.general?.overview
    if (!response.ok || typeof url !== 'string') {
      console.error('Paddle portal session request failed:', response.status, payload?.error?.code || 'unknown')
      return NextResponse.json({ error: 'Paddle could not open billing management. Please try again.' }, { status: 502 })
    }
    return NextResponse.json({ url })
  } catch (error) {
    console.error('Paddle billing portal request failed:', error)
    return NextResponse.json({ error: 'Billing management could not be opened. Please try again.' }, { status: 502 })
  }
}
