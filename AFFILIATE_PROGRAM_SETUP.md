# PDFilio Affiliate Program — Deployment Notes

## Included functionality

- Authenticated affiliate applications with pending/approved/rejected/suspended states.
- Unique referral links at `/r/{referralCode}`, 30-day first-party attribution cookie, click logging, and signup attribution.
- USD commission ledger generated from successful Stripe subscription invoice payments.
- Idempotent invoice crediting (unique Stripe invoice ID), cumulative partial-refund recalculation, and full-refund reversal.
- Affiliate dashboard, commission review, minimum $25 payout request, and admin payout review.
- Admin access is restricted to exact email addresses in `AFFILIATE_ADMIN_EMAILS`.

## Required before activation

1. Take and verify a PostgreSQL backup.
2. Apply `drizzle/affiliate-program.sql` to the same database used by the Next.js app.
3. Set `AFFILIATE_ADMIN_EMAILS` in the application environment to a comma-separated list of trusted admin login email addresses. Do not use a public or shared email.
4. Ensure Stripe sends `customer.subscription.created`, `customer.subscription.updated`, `invoice.payment_succeeded`, and `charge.refunded` to the existing `/api/webhooks/stripe` endpoint. Keep the existing webhook signing secret configured.
5. Configure exact Stripe Price IDs in the application environment: `STRIPE_PRICE_STARTER`, `STRIPE_PRICE_PROFESSIONAL`, and `STRIPE_PRICE_ENTERPRISE`. These must match the actual Stripe Price IDs for the corresponding plans; do not guess them. The webhook uses exact matches rather than unreliable substring matching.
6. Confirm that the existing subscriptions table is populated with the Stripe customer ID and user ID before testing commission crediting.
7. Test with Stripe test-mode customers and test invoices before enabling live affiliate applications.

## Commission policy implemented

- Starter: 20% (2000 basis points)
- Professional: 25% (2500 basis points)
- Enterprise: 30% (3000 basis points)
- Commission base: successful paid invoice amount in USD.
- New commissions enter `pending`; an admin must approve them before they count toward payout.
- Partial refunds proportionally recalculate the commission from the remaining sale amount; full refunds reverse it. Stripe cumulative refund totals make repeated webhook delivery safe. If a payout was already made before a partial refund, an administrator must reconcile it manually.
- Minimum payout request: USD $25.
- Payout requests are manual and must be paid outside the application by an administrator. Mark a request paid only after the transfer is actually completed.

## Important limitations / follow-up

- The current referral attribution is first recorded affiliate per customer account (30-day cookie). Existing customers and self-referrals are not credited.
- The Stripe webhook maps plans using the exact `STRIPE_PRICE_STARTER`, `STRIPE_PRICE_PROFESSIONAL`, and `STRIPE_PRICE_ENTERPRISE` environment values. If a Price ID is not mapped, it falls back to the base commission tier; configure all active paid tiers before live use.
- Payout processing is manual; no PayPal, Payoneer, Wise, bank, JazzCash or Easypaisa transfer is initiated by this code.
- The affiliate dashboard currently shows aggregate counts and balances. It does not expose raw customer identities.
- Do not run the SQL migration on production until the backup and deployment plan are approved.
