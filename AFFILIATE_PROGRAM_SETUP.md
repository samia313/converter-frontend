# PDFilio Affiliate Program — Paddle Live Setup

## What is implemented

- Authenticated affiliate applications with pending, approved, rejected, and suspended states.
- Unique referral links at `/r/{referralCode}`, first-touch 30-day cookie attribution, click logging, and signup attribution.
- Starter 20%, Pro 25%, and Advanced 30% commission tiers.
- Recurring commission ledger from Paddle `transaction.completed` events. The commission base is the discounted subtotal converted to the Paddle account payout currency (configured as USD), excluding tax.
- Duplicate transaction protection through the unique Paddle transaction ID stored in the legacy `stripeInvoiceId` column.
- Paddle refund/chargeback adjustment tracking. Pending refunds do not reduce commissions; approved refunds and chargebacks recalculate the remaining commission. Unique adjustment IDs make adjustment webhook retries safe.
- Affiliate dashboard with clicks, referrals, total/pending/available commissions, recent commission history, payout request history, and referral link.
- Admin application review, commission approval/reversal, and payout request review.
- Minimum payout request: USD $25. Payouts are manual and must only be marked paid after the transfer has actually been completed.
- Admin access restricted to exact email addresses in `AFFILIATE_ADMIN_EMAILS`.

## Required before activation

1. Take and verify a PostgreSQL backup.
2. Apply `drizzle/affiliate-program.sql` to the same database used by the Next.js app. Do not apply it to production until the backup is verified.
3. Set `AFFILIATE_ADMIN_EMAILS` in Vercel Preview and Production to a comma-separated list of trusted administrator login email addresses.
4. In the existing Paddle notification destination for `https://pdfilio.com/api/webhooks/paddle`, enable these events:
   - `subscription.created`
   - `subscription.updated`
   - `subscription.canceled`
   - `subscription.past_due`
   - `subscription.paused`
   - `subscription.resumed`
   - `subscription.trialing`
   - `subscription.activated`
   - `transaction.completed`
   - `adjustment.created`
   - `adjustment.updated`
5. Keep the existing `PADDLE_WEBHOOK_SECRET` configured in the app environment. Do not expose it in client code or chat.
6. Confirm the Paddle account's payout currency is USD. Commission values are stored and displayed in USD using Paddle's payout-currency totals.
7. Set the exact administrator email(s), then test with Paddle's webhook simulator before enabling public affiliate applications.
8. Test the referral journey: approved affiliate link → new visitor → signup → Paddle subscription → `transaction.completed` → pending commission → admin approval → $25 payout request → manual transfer → mark paid.
9. Test a pending refund, approved partial refund, full refund, and chargeback. Confirm that pending adjustments do not reduce commissions and approved adjustments do.

## Commission policy

- Starter: 20% (2000 basis points)
- Pro: 25% (2500 basis points)
- Advanced: 30% (3000 basis points)
- Commission base: Paddle payout-currency discounted subtotal, excluding tax.
- Only completed, positive-value subscription transactions count. Free trial checkouts with a zero total do not earn commission; the first successful paid renewal does.
- New commissions enter `pending`; an admin must approve them before they become withdrawable.
- Approved refunds and chargebacks recalculate or reverse the commission. If a payout was already made before a refund/chargeback, an administrator must reconcile it manually.
- Minimum payout request: USD $25.
- Payout requests are manual. The app does not initiate PayPal, Payoneer, Wise, bank, JazzCash, Easypaisa, or other transfers.

## Important limitations

- The first affiliate recorded for a customer account wins; later referral clicks do not replace that attribution.
- Existing customers and self-referrals are not credited.
- Affiliate clicks are logged per referral-link visit; they are not unique-visitor analytics.
- The dashboard does not expose customer identities.
- The affiliate payout contact email is not a payment credential. Never collect bank passwords, card details, or account passwords.
- The affiliate tables and routes must be deployed together with the SQL migration and Paddle notification event configuration. A code deployment alone does not activate commission tracking.
