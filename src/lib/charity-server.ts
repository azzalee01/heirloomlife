import { supabaseAdmin } from './supabase-server'
import { isCharitySupporterEligible } from './charity'
import type { WillFormData } from '@/app/will/new/_types'

/**
 * Server-trusted charity supporter eligibility for a saved Will: true when the Will is
 * attributed to a charity, the saved Will includes a gift to that same charity, and the
 * charity is still active / within its pilot window / under its cap. Used by BOTH the
 * paywall (to show $99) and checkout (the money gate) so they can never disagree.
 */
export async function resolveCharitySupporterEligible(formData: WillFormData): Promise<boolean> {
  const attributedId = formData.charityPartnerId ?? null
  if (!attributedId) return false

  // Parse each charity gift's share. Blank/unparseable → 0, so a 0% "gift" can't qualify.
  const gifts = formData.beneficiariesData.charities.map((c) => ({
    charityPartnerId: c.charityPartnerId,
    percentage: parseFloat(c.percentage) || 0,
  }))
  const { data: partner } = await supabaseAdmin
    .from('charity_partners')
    .select('active, pilot_starts_at, pilot_ends_at, pilot_cap, fee_per_referral_cents')
    .eq('id', attributedId)
    .maybeSingle()
  const { count } = await supabaseAdmin
    .from('charity_contributions')
    .select('id', { count: 'exact', head: true })
    .eq('charity_partner_id', attributedId)
    .neq('status', 'reversed')

  return isCharitySupporterEligible({
    willCharityPartnerId: attributedId,
    gifts,
    partner,
    nowMs: Date.now(),
    usedCount: count ?? 0,
  })
}
