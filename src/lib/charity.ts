// Charity-supporter pricing logic (pure, server-trusted). These helpers decide whether a
// charity may attribute a Will and whether the $99 supporter price applies. All inputs
// come from the server (saved Will + charity_partners row), never the client.
//
// PRIVACY: the Heirloom contribution amount below is INTERNAL ONLY — never rendered to
// supporters, never on the paywall, never in ads or emails.

export interface CharityPartnerRules {
  active: boolean
  pilot_starts_at: string | null
  pilot_ends_at: string | null
  pilot_cap: number | null
  fee_per_referral_cents: number | null
}

/** Default private contribution when a partner has no explicit fee. $10. Internal only. */
export const DEFAULT_CONTRIBUTION_CENTS = 1000

/**
 * A charity can attribute a Will (and unlock the supporter price) only while it is active,
 * within its pilot window, and under its pilot cap. Unknown/null partners are never
 * attributable (callers fall back to the normal flow with no error).
 */
export function isCharityAttributable(
  partner: CharityPartnerRules | null | undefined,
  nowMs: number,
  usedCount: number,
): boolean {
  if (!partner || !partner.active) return false
  if (partner.pilot_starts_at && nowMs < Date.parse(partner.pilot_starts_at)) return false
  if (partner.pilot_ends_at && nowMs > Date.parse(partner.pilot_ends_at)) return false
  if (partner.pilot_cap != null && usedCount >= partner.pilot_cap) return false
  return true
}

/**
 * The $99 supporter price applies only when the Will is attributed to a charity AND the
 * saved Will actually includes a gift to that same charity AND the charity is still
 * attributable. Used identically by the paywall (display) and checkout (the money gate).
 */
export function isCharitySupporterEligible(input: {
  willCharityPartnerId: string | null | undefined
  /** charity_partner_id values on the Will's saved organisation beneficiaries. */
  giftCharityPartnerIds: (string | null)[]
  partner: CharityPartnerRules | null | undefined
  nowMs: number
  usedCount: number
}): boolean {
  const { willCharityPartnerId, giftCharityPartnerIds, partner, nowMs, usedCount } = input
  if (!willCharityPartnerId) return false
  if (!giftCharityPartnerIds.includes(willCharityPartnerId)) return false
  return isCharityAttributable(partner, nowMs, usedCount)
}

/** The private contribution owed per paid supporter Will (ledger only — never shown). */
export function contributionAmountCents(
  partner: Pick<CharityPartnerRules, 'fee_per_referral_cents'> | null | undefined,
): number {
  return partner?.fee_per_referral_cents ?? DEFAULT_CONTRIBUTION_CENTS
}
