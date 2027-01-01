# Stripe Checkout Integration TODO

## Values to Replace

The Checkout integration currently uses the three existing recurring monthly Sandbox Price IDs below. They are test-mode IDs and must be replaced with the corresponding **Live mode** Price IDs before accepting real customer payments.

**Environment configuration:**
- `STRIPE_SECRET_KEY`: server-only Stripe secret key, never commit it or expose it to browser code.
- `STRIPE_WEBHOOK_SECRET`: signing secret for the deployed Stripe webhook endpoint in the matching mode.

| Plan | Sandbox Price ID | Live setup |
|---|---|---|
| Starter $4.99/month | `price_1UsSK8Aq8wvfpJoFA4T7o4YO` | Create/use corresponding Live recurring monthly Price ID. |
| Professional $9.99/month | `price_1UsSNkAq8wvfpJoFujI1q07c` | Create/use corresponding Live recurring monthly Price ID. |
| Enterprise $19.99/month | `price_1UsSOZAq8wvfpJoF7MBJJGTM` | Create/use corresponding Live recurring monthly Price ID. |

## Checkout Session Configuration

**File:** `app/api/checkout/route.ts`

| Parameter | Value |
|---|---|
| ui_mode | hosted_page |
| mode | subscription |
| billing_address_collection | auto |
| phone_number_collection | enabled: false |
| automatic_tax | enabled: false |
| allow_promotion_codes | true |
| payment_method_collection | always |
| submit_type | auto |
| shipping_address_collection | Country allowlist supplied in Checkout Studio settings |
| name_collection | Individual and business names enabled, optional |
| saved_payment_method_options | payment_method_save: enabled |
| integration_identifier | hosted_web_0001 (top-level Checkout Session parameter) |
| origin_context | web (top-level Checkout Session parameter) |
| success_url | https://pdfilio.com/dashboard?checkout=success&session_id={CHECKOUT_SESSION_ID} |
| cancel_url | https://pdfilio.com/pricing?checkout=cancelled |
| line_items | Selected plan's Sandbox Price ID, quantity 1 |
| metadata | userId and selected plan |
| subscription_data.metadata | userId and selected plan |

## Setup and Test Steps

1. Configure `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET` as server-side environment variables. Never paste secret keys into source files, GitHub, or chat.
2. Configure the webhook endpoint `https://pdfilio.com/api/webhooks/stripe` in Stripe Sandbox.
3. Subscribe the endpoint to:
   - `customer.subscription.created`
   - `customer.subscription.updated`
   - `customer.subscription.deleted`
   - `invoice.payment_succeeded`
   - `invoice.payment_failed`
4. Keep Sandbox API keys and Sandbox Price IDs together; never mix test credentials with Live Price IDs.
5. Test each plan with Stripe's test card `4242 4242 4242 4242`, a future expiry date, and any CVC.
6. Verify Checkout redirects to the dashboard and the webhook updates the subscription row in the database.
7. Before launch, create/confirm matching recurring monthly prices in Stripe Live mode, set Live API and webhook secrets, and update the three Live Price IDs. Do not accept live payments until the Live configuration is verified.

## Flow

1. An authenticated user posts a selected plan to `/api/checkout`.
2. The server reuses or creates the user's Stripe Customer and stores its ID in the existing subscriptions table.
3. The server creates a hosted subscription Checkout Session and returns its URL to the pricing page.
4. The pricing page redirects the browser to Stripe Checkout.
5. Stripe sends subscription lifecycle events to the existing webhook route, which updates the subscription record.

## Important Notes

- Current Price IDs are Sandbox/test-mode only.
- Existing authenticated users are required to start Checkout.
- Existing active, trialing, or past_due subscriptions are blocked from creating a second subscription.
- No production deployment is performed by this change.
