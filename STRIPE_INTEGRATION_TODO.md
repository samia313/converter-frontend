# Stripe Checkout Integration TODO

## Values to Replace

The Sandbox Checkout integration uses the three existing recurring monthly Price IDs below. They are test-mode IDs and must be replaced with the corresponding **Live mode** Price IDs before accepting real customer payments.

**Files containing environment configuration:**
- [app/api/checkout/route.ts](app/api/checkout/route.ts)
- [app/api/webhooks/stripe/route.ts](app/api/webhooks/stripe/route.ts)

| Field | Current value | What to set |
|---|---|---|
| STRIPE_SECRET_KEY | Environment variable (not committed) | Live-mode secret key for production; keep the test key for Sandbox testing. |
| STRIPE_WEBHOOK_SECRET | Environment variable (not committed) | Signing secret for the deployed Stripe webhook endpoint in the matching mode. |
| Starter Price ID | `price_1UsSK8Aq8wvfpJoFA4T7o4YO` | Corresponding Live mode recurring monthly Price ID. |
| Professional Price ID | `price_1UsSNkAq8wvfpJoFujI1q07c` | Corresponding Live mode recurring monthly Price ID. |
| Enterprise Price ID | `price_1UsSOZAq8wvfpJoF7MBJJGTM` | Corresponding Live mode recurring monthly Price ID. |

## Configured Parameters

**File:** [app/api/checkout/route.ts](app/api/checkout/route.ts)

| Parameter | Value |
|---|---|
| ui_mode | hosted_page (Stripe Node SDK 22.3.0+) |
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
| integration_identifier | hosted_web_0001 (stored in Checkout Session metadata) |
| origin_context | web (stored in Checkout Session metadata) |
| success_url | https://pdfilio.com/dashboard?checkout=success&session_id={CHECKOUT_SESSION_ID} |
| cancel_url | https://pdfilio.com/pricing?checkout=cancelled |
| line_items | Selected plan's actual Sandbox Price ID, quantity 1 |
| subscription_data.metadata | userId and selected plan |

## Setup and Next Steps

1. Set `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET` in the server's secret environment. Never expose either value to browser code or commit them.
2. Configure the Stripe webhook endpoint as `https://pdfilio.com/api/webhooks/stripe`.
3. Subscribe the endpoint to:
   - `customer.subscription.created`
   - `customer.subscription.updated`
   - `customer.subscription.deleted`
   - `invoice.payment_succeeded`
   - `invoice.payment_failed`
4. Keep Sandbox API keys and Sandbox Price IDs together while testing. Do not mix test and live credentials.
5. Test each plan with Stripe's test card `4242 4242 4242 4242`, any future expiry date, and any CVC. Use a test email and any valid test postal code when requested.
6. Verify successful checkout redirects to the dashboard and that the webhook updates the user's subscription plan and status in the database.
7. Before launch, create/confirm the three matching recurring monthly prices in Stripe Live mode, replace the three Price IDs in `app/api/checkout/route.ts`, set Live API and webhook secrets, and test the Live configuration with a real low-value purchase only when ready.

## Flow Overview

1. An authenticated user posts a selected plan (`starter`, `professional`, or `enterprise`) to `/api/checkout`.
2. The server reuses or creates that user's Stripe Customer and records the Customer ID in the existing subscriptions table.
3. The server creates a hosted Stripe Checkout Session for the selected monthly recurring Price and returns its hosted URL.
4. Stripe redirects the customer to PDFilio's success or cancel URL.
5. Stripe sends subscription lifecycle events to the existing webhook route, which updates the existing subscription record.

## Project Structure

- New: `app/api/checkout/route.ts`
- Updated: `app/api/webhooks/stripe/route.ts`
- New: `STRIPE_INTEGRATION_TODO.md`

No database migration or new webhook endpoint is required.

## Important Notes

- The current account connection is Sandbox/test mode. These Price IDs cannot be used with a Live secret key.
- Existing authenticated users are required to start Checkout.
- The endpoint blocks starting a second subscription while the current record is active, trialing, or past_due. Subscription plan changes and customer self-service billing portal are separate follow-up work.
- No production deployment is performed by this change.

## Resources

- https://docs.stripe.com/checkout/quickstart
- https://docs.stripe.com/billing/subscriptions/build-subscriptions
- https://support.stripe.com
- https://docs.stripe.com/mcp
