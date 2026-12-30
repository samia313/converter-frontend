-- PDFilio Affiliate Program schema
-- Apply only after reviewing the target database and taking a verified backup.
CREATE TABLE IF NOT EXISTS affiliate_profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "userId" text NOT NULL UNIQUE,
  "referralCode" varchar(32) NOT NULL UNIQUE,
  status text NOT NULL DEFAULT 'pending',
  "displayName" text NOT NULL,
  website text,
  "promotionMethod" text,
  "payoutEmail" text,
  "payoutMethod" text NOT NULL DEFAULT 'manual',
  "createdAt" timestamp NOT NULL DEFAULT now(),
  "updatedAt" timestamp NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS affiliate_clicks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "affiliateId" uuid NOT NULL,
  "visitorKey" varchar(64) NOT NULL,
  "landingPath" text,
  "createdAt" timestamp NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS affiliate_clicks_affiliate_created_idx ON affiliate_clicks ("affiliateId", "createdAt");
CREATE TABLE IF NOT EXISTS affiliate_referrals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "affiliateId" uuid NOT NULL,
  "customerUserId" text NOT NULL UNIQUE,
  "stripeCustomerId" text UNIQUE,
  status text NOT NULL DEFAULT 'attributed',
  "attributedAt" timestamp NOT NULL DEFAULT now(),
  "convertedAt" timestamp
);
CREATE TABLE IF NOT EXISTS affiliate_commissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "affiliateId" uuid NOT NULL,
  "referralId" uuid NOT NULL,
  "stripeInvoiceId" text NOT NULL UNIQUE,
  "stripeSubscriptionId" text,
  plan text NOT NULL,
  "rateBps" integer NOT NULL,
  "saleAmountCents" integer NOT NULL,
  "commissionAmountCents" integer NOT NULL,
  currency varchar(3) NOT NULL DEFAULT 'usd',
  status text NOT NULL DEFAULT 'pending',
  "createdAt" timestamp NOT NULL DEFAULT now(),
  "updatedAt" timestamp NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS affiliate_commissions_affiliate_created_idx ON affiliate_commissions ("affiliateId", "createdAt");
CREATE TABLE IF NOT EXISTS affiliate_payout_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "affiliateId" uuid NOT NULL,
  "amountCents" integer NOT NULL,
  currency varchar(3) NOT NULL DEFAULT 'usd',
  status text NOT NULL DEFAULT 'requested',
  "payoutMethod" text NOT NULL,
  "payoutEmail" text NOT NULL,
  "adminNote" text,
  "requestedAt" timestamp NOT NULL DEFAULT now(),
  "processedAt" timestamp
);

-- Cumulative refunded amount from Stripe; supports idempotent partial-refund recalculation.
ALTER TABLE affiliate_commissions ADD COLUMN IF NOT EXISTS "refundedAmountCents" integer NOT NULL DEFAULT 0;
