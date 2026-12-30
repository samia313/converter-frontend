import { db } from '@/lib/db';
import { subscription, affiliateReferrals, affiliateProfiles, affiliateCommissions } from '@/lib/db/schema';
import { commissionRateBps, getPlanName } from '@/lib/affiliate';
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

        // Find user by stripe customer id
        const subs = await db
          .select()
          .from(subscription)
          .where(eq(subscription.stripeCustomerId, customerId));

        if (subs.length > 0) {
          const priceId = stripeSubscription.items.data[0]?.price.id;

          // Prefer exact configured Stripe Price IDs. Stripe-generated IDs are opaque;
          // substring matching is not reliable and can silently assign the wrong rate.
          const starterPriceId = process.env.STRIPE_PRICE_STARTER;
          const professionalPriceId = process.env.STRIPE_PRICE_PROFESSIONAL;
          const enterprisePriceId = process.env.STRIPE_PRICE_ENTERPRISE;
          let plan = 'basic';

          if (priceId && starterPriceId && priceId === starterPriceId) plan = 'starter';
          else if (priceId && professionalPriceId && priceId === professionalPriceId) plan = 'professional';
          else if (priceId && enterprisePriceId && priceId === enterprisePriceId) plan = 'enterprise';
          else {
            console.warn('Stripe price ID has no affiliate plan mapping; defaulting to the base plan.', {
              priceId,
              customerId,
            });
          }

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

        await db.update(subscription).set({
          status: 'active',
          updatedAt: new Date(),
        }).where(eq(subscription.stripeCustomerId, customerId));

        // Credit only paid subscription invoices. Unique invoice IDs make webhook retries idempotent.
        const subRows = await db.select().from(subscription)
          .where(eq(subscription.stripeCustomerId, customerId)).limit(1);
        const customerSubscription = subRows[0];
        const invoiceAny = invoice as any;
        const stripeSubscriptionId = typeof invoiceAny.subscription === 'string'
          ? invoiceAny.subscription
          : invoiceAny.parent?.subscription_details?.subscription;
        const paidCents = Number(invoice.amount_paid || 0);
        const currency = (invoice.currency || 'usd').toLowerCase();
        if (customerSubscription && paidCents > 0 && currency === 'usd' && stripeSubscriptionId) {
          const referralRows = await db.select().from(affiliateReferrals)
            .where(eq(affiliateReferrals.customerUserId, customerSubscription.userId)).limit(1);
          const referral = referralRows[0];
          if (referral) {
            const affiliateRows = await db.select().from(affiliateProfiles)
              .where(eq(affiliateProfiles.id, referral.affiliateId)).limit(1);
            const affiliate = affiliateRows[0];
            if (affiliate?.status === 'approved') {
              const rateBps = commissionRateBps(customerSubscription.plan);
              const commissionCents = Math.floor((paidCents * rateBps) / 10000);
              if (commissionCents > 0) {
                await db.insert(affiliateCommissions).values({
                  affiliateId: affiliate.id,
                  referralId: referral.id,
                  stripeInvoiceId: invoice.id,
                  stripeSubscriptionId,
                  plan: getPlanName(customerSubscription.plan),
                  rateBps,
                  saleAmountCents: paidCents,
                  commissionAmountCents: commissionCents,
                  currency: 'usd',
                  status: 'pending',
                }).onConflictDoNothing({ target: affiliateCommissions.stripeInvoiceId });
                await db.update(affiliateReferrals).set({
                  status: 'converted',
                  stripeCustomerId: customerId,
                  convertedAt: referral.convertedAt || new Date(),
                }).where(eq(affiliateReferrals.id, referral.id));
              }
            }
          }
        }
        break;
      }

      case 'charge.refunded': {
        const charge = event.data.object as Stripe.Charge;
        const invoiceRef = (charge as any).invoice;
        const invoiceId = typeof invoiceRef === 'string'
          ? invoiceRef
          : typeof invoiceRef?.id === 'string' ? invoiceRef.id : null;

        if (!invoiceId) {
          console.warn('Refunded Stripe charge has no invoice reference; affiliate commission needs manual review.', {
            chargeId: charge.id,
          });
          break;
        }

        const commissions = await db.select().from(affiliateCommissions)
          .where(eq(affiliateCommissions.stripeInvoiceId, invoiceId)).limit(1);
        const commission = commissions[0];
        if (!commission) break;

        // Stripe amount_refunded is cumulative, so webhook retries and later partial
        // refunds recalculate from the original sale amount instead of subtracting twice.
        const refundedCents = Math.min(
          commission.saleAmountCents,
          Math.max(0, Number(charge.amount_refunded || 0)),
        );
        const remainingSaleCents = Math.max(0, commission.saleAmountCents - refundedCents);
        const remainingCommissionCents = Math.floor(
          (remainingSaleCents * commission.rateBps) / 10000,
        );
        const fullyRefunded = Number(charge.amount_refunded || 0) >= Number(charge.amount || 0);

        await db.update(affiliateCommissions).set({
          refundedAmountCents: refundedCents,
          commissionAmountCents: remainingCommissionCents,
          status: fullyRefunded ? 'reversed' : commission.status,
          updatedAt: new Date(),
        }).where(eq(affiliateCommissions.id, commission.id));

        if (!fullyRefunded) {
          console.warn('Partial Stripe refund recalculated affiliate commission. If a payout was already made, review it manually.', {
            invoiceId,
            refundedCents,
            remainingCommissionCents,
          });
        }
        break;
      }

      case 'invoice.payment_failed': {
        const invoice = event.data.object as Stripe.Invoice;
        const customerId = invoice.customer as string;

        // Update subscription status to past_due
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
