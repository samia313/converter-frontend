import { db } from '@/lib/db';
import { subscription } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import { headers } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';
import Stripe from 'stripe';

function getStripe() {
  if (!process.env.STRIPE_SECRET_KEY) {
    throw new Error('STRIPE_SECRET_KEY is not set');
  }
  return new Stripe(process.env.STRIPE_SECRET_KEY);
}

const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET || '';

const PLAN_BY_PRICE_ID: Record<string, string> = {
  price_1UsSK8Aq8wvfpJoFA4T7o4YO: 'starter',
  price_1UsSNkAq8wvfpJoFujI1q07c: 'professional',
  price_1UsSOZAq8wvfpJoF7MBJJGTM: 'enterprise',
};

export async function POST(req: NextRequest) {
  const body = await req.text();
  const headersList = await headers();
  const sig = headersList.get('stripe-signature');

  let event: Stripe.Event;

  try {
    if (!sig || !webhookSecret) {
      return NextResponse.json({ error: 'Missing signature or secret' }, { status: 400 });
    }

    const stripe = getStripe();
    event = stripe.webhooks.constructEvent(body, sig, webhookSecret);
  } catch (error) {
    console.error('Webhook signature verification failed:', error);
    return NextResponse.json({ error: 'Webhook signature verification failed' }, { status: 400 });
  }

  try {
    switch (event.type) {
      case 'customer.subscription.created':
      case 'customer.subscription.updated': {
        const stripeSubscription = event.data.object as Stripe.Subscription;
        const customerId = stripeSubscription.customer as string;

        const subs = await db
          .select()
          .from(subscription)
          .where(eq(subscription.stripeCustomerId, customerId));

        if (subs.length > 0) {
          const priceId = stripeSubscription.items.data[0]?.price.id;
          const plan = stripeSubscription.metadata?.plan || (priceId ? PLAN_BY_PRICE_ID[priceId] : undefined) || 'starter';
          const sub = stripeSubscription as any;
          await db
            .update(subscription)
            .set({
              stripeSubscriptionId: sub.id,
              plan,
              status: sub.status,
              currentPeriodStart: new Date(sub.current_period_start * 1000),
              currentPeriodEnd: new Date(sub.current_period_end * 1000),
              updatedAt: new Date(),
            })
            .where(eq(subscription.stripeCustomerId, customerId));
        }
        break;
      }

      case 'customer.subscription.deleted': {
        const stripeSubscription = event.data.object as Stripe.Subscription;
        const customerId = stripeSubscription.customer as string;

        await db
          .update(subscription)
          .set({
            status: 'canceled',
            canceledAt: new Date(),
            updatedAt: new Date(),
          })
          .where(eq(subscription.stripeCustomerId, customerId));
        break;
      }

      case 'invoice.payment_succeeded': {
        const invoice = event.data.object as Stripe.Invoice;
        const customerId = invoice.customer as string;

        await db
          .update(subscription)
          .set({
            status: 'active',
            updatedAt: new Date(),
          })
          .where(eq(subscription.stripeCustomerId, customerId));
        break;
      }

      case 'invoice.payment_failed': {
        const invoice = event.data.object as Stripe.Invoice;
        const customerId = invoice.customer as string;

        await db
          .update(subscription)
          .set({
            status: 'past_due',
            updatedAt: new Date(),
          })
          .where(eq(subscription.stripeCustomerId, customerId));
        break;
      }

      default:
        console.log(`Unhandled event type: ${event.type}`);
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error('Error processing webhook:', error);
    return NextResponse.json({ error: 'Error processing webhook' }, { status: 500 });
  }
}
