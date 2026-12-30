import { randomBytes, createHash } from 'crypto'

export const AFFILIATE_COOKIE = 'pdfilio_ref'
export const AFFILIATE_COOKIE_MAX_AGE = 60 * 60 * 24 * 30
export const MINIMUM_PAYOUT_CENTS = 2500

export function makeReferralCode() {
  return randomBytes(6).toString('hex')
}

export function visitorKey(value: string) {
  return createHash('sha256').update(value).digest('hex')
}

export function commissionRateBps(plan: string) {
  const normalized = plan.toLowerCase()
  if (normalized.includes('enterprise')) return 3000
  if (normalized.includes('professional')) return 2500
  return 2000
}

export function getPlanName(plan: string) {
  const normalized = plan.toLowerCase()
  if (normalized.includes('enterprise')) return 'enterprise'
  if (normalized.includes('professional')) return 'professional'
  return 'starter'
}
