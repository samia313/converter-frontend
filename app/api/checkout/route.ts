import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { subscription } from '@/lib/db/schema'
import { eq } from 'drizzle-orm'
import { headers } from 'next/headers'
import { NextRequest, NextResponse } from 'next/server'
import Stripe from 'stripe'

export const runtime = 'nodejs'

const PRICE_IDS = {
  starter: 'price_1UsSK8Aq8wvfpJoFA4T7o4YO',
  professional: 'price_1UsSNkAq8wvfpJoFujI1q07c',
  enterprise: 'price_1UsSOZAq8wvfpJoF7MBJJGTM',
} as const

type Plan = keyof typeof PRICE_IDS

function getStripe() {
  const secretKey = process.env.STRIPE_SECRET_KEY
  if (!secretKey) throw new Error('STRIPE_SECRET_KEY is not configured')
  return new Stripe(secretKey)
}

export async function POST(req: NextRequest) {
  try {
    const authSession = await auth.api.getSession({ headers: await headers() })
    if (!authSession?.user?.id || !authSession.user.email) {
      return NextResponse.json({ error: 'Please sign in before subscribing.' }, { status: 401 })
    }

    const body = await req.json().catch(() => null)
    const plan = body?.plan as Plan
    if (!plan || !Object.hasOwn(PRICE_IDS, plan)) {
      return NextResponse.json({ error: 'Choose a valid subscription plan.' }, { status: 400 })
    }

    const existingRows = await db
      .select()
      .from(subscription)
      .where(eq(subscription.userId, authSession.user.id))
      .limit(1)
    let customerId = existingRows[0]?.stripeCustomerId

    if (existingRows[0] && ['active', 'trialing', 'past_due'].includes(existingRows[0].status)) {
      return NextResponse.json(
        { error: 'An existing subscription is associated with this account. Manage it before starting another.' },
        { status: 409 },
      )
    }

    const stripe = getStripe()
    if (!customerId) {
      const customer = await stripe.customers.create({
        email: authSession.user.email,
        name: authSession.user.name || undefined,
        metadata: { userId: authSession.user.id },
      })
      customerId = customer.id
      await db.insert(subscription).values({
        userId: authSession.user.id,
        stripeCustomerId: customerId,
        plan: 'free',
        status: 'inactive',
      })
    }

    const sessionParams = {
      ui_mode: 'hosted_page',
      mode: 'subscription',
      customer: customerId,
      client_reference_id: authSession.user.id,
      line_items: [{ price: PRICE_IDS[plan], quantity: 1 }],
      success_url: 'https://pdfilio.com/dashboard?checkout=success&session_id={CHECKOUT_SESSION_ID}',
      cancel_url: 'https://pdfilio.com/pricing?checkout=cancelled',
      billing_address_collection: 'auto',
      phone_number_collection: { enabled: false },
      automatic_tax: { enabled: false },
      allow_promotion_codes: true,
      payment_method_collection: 'always',
      submit_type: 'auto',
      shipping_address_collection: {
        allowed_countries: [
          'AG','AI','AW','BB','BL','BM','BQ','BS','BZ','CR','CW','DM','DO','GD','GL','GP','GT','HN','HT','JM','KN','KY','LC','MF','MQ','MS','NI','PA','PM','PR','SV','SX','TC','TT','VC','VG',
          'CA','MX','US','AR','BO','BR','BV','CL','CO','EC','FK','GF','GS','GY','PE','PY','SR','UY','VE',
          'AD','AL','AT','AX','BA','BE','BG','BY','CH','CZ','DE','DK','EE','ES','FI','FO','FR','GB','GG','GI','GR','HR','HU','IE','IM','IS','IT','JE','LI','LT','LU','LV','MC','MD','ME','MK','MT','NL','NO','PL','PT','RO','RS','RU','SE','SI','SJ','SK','SM','UA','VA',
          'AO','BF','BI','BJ','BW','CD','CF','CG','CI','CM','CV','DJ','DZ','EG','ER','ET','GA','GH','GM','GN','GQ','GW','IO','KE','KM','LR','LS','LY','MA','MG','ML','MR','MU','MW','MZ','NA','NE','NG','RE','RW','SC','SH','SL','SN','SO','SS','ST','SZ','TD','TF','TG','TN','TZ','UG','YT','ZA','ZM','ZW',
          'AE','AF','AM','AZ','BD','BH','BN','BT','CN','CY','GE','HK','ID','IL','IN','IQ','JO','JP','KG','KH','KR','KW','KZ','LA','LB','LK','MM','MN','MO','MV','MY','NP','OM','PH','PK','QA','SA','SG','TH','TJ','TL','TM','TR','TW','UZ','VN','YE',
          'AU','CK','FJ','GU','KI','NC','NR','NU','NZ','PF','PG','PN','SB','TK','TO','TV','VU','WF','WS',
        ],
      },
      name_collection: {
        individual: { enabled: true, optional: true },
        business: { enabled: true, optional: true },
      },
      saved_payment_method_options: { payment_method_save: 'enabled' },
      metadata: {
        userId: authSession.user.id,
        plan,
        integration_identifier: 'hosted_web_0001',
        origin_context: 'web',
      },
      subscription_data: {
        metadata: { userId: authSession.user.id, plan },
      },
    } as unknown as Stripe.Checkout.SessionCreateParams

    const checkoutSession = await stripe.checkout.sessions.create(sessionParams)
    if (!checkoutSession.url) {
      return NextResponse.json({ error: 'Stripe did not return a Checkout URL.' }, { status: 502 })
    }

    return NextResponse.json({ url: checkoutSession.url })
  } catch (error) {
    console.error('Stripe Checkout creation failed:', error)
    return NextResponse.json({ error: 'Unable to start checkout. Please try again.' }, { status: 500 })
  }
}
