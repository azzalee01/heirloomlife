import { describe, it, expect } from 'vitest'
import {
  isCharityAttributable,
  isCharitySupporterEligible,
  contributionAmountCents,
  DEFAULT_CONTRIBUTION_CENTS,
  MIN_CHARITY_GIFT_PERCENT,
  type CharityPartnerRules,
} from '../charity'

const NOW = Date.parse('2026-11-29T12:00:00Z')
const PID = 'charity-1'

function partner(over: Partial<CharityPartnerRules> = {}): CharityPartnerRules {
  return {
    active: true,
    pilot_starts_at: '2026-11-01T00:00:00Z',
    pilot_ends_at: '2026-12-31T23:59:59Z',
    pilot_cap: 100,
    fee_per_referral_cents: 1000,
    ...over,
  }
}

describe('isCharityAttributable', () => {
  it('valid: active, in window, under cap', () => {
    expect(isCharityAttributable(partner(), NOW, 5)).toBe(true)
  })
  it('unknown code (null partner) → not attributable', () => {
    expect(isCharityAttributable(null, NOW, 0)).toBe(false)
    expect(isCharityAttributable(undefined, NOW, 0)).toBe(false)
  })
  it('inactive → not attributable', () => {
    expect(isCharityAttributable(partner({ active: false }), NOW, 0)).toBe(false)
  })
  it('before the pilot start → not attributable', () => {
    expect(isCharityAttributable(partner({ pilot_starts_at: '2026-12-01T00:00:00Z' }), NOW, 0)).toBe(false)
  })
  it('expired (after pilot end) → not attributable', () => {
    expect(isCharityAttributable(partner({ pilot_ends_at: '2026-11-15T00:00:00Z' }), NOW, 0)).toBe(false)
  })
  it('over cap (usedCount >= pilot_cap) → not attributable', () => {
    expect(isCharityAttributable(partner({ pilot_cap: 10 }), NOW, 10)).toBe(false)
    expect(isCharityAttributable(partner({ pilot_cap: 10 }), NOW, 9)).toBe(true)
  })
  it('no window / no cap → attributable while active', () => {
    expect(isCharityAttributable(partner({ pilot_starts_at: null, pilot_ends_at: null, pilot_cap: null }), NOW, 9999)).toBe(true)
  })
})

describe('isCharitySupporterEligible', () => {
  const base = { partner: partner(), nowMs: NOW, usedCount: 5 }
  const gift = (charityPartnerId: string | null, percentage: number) => ({ charityPartnerId, percentage })

  // The four cases from the pricing spec (A$149 standard vs A$99 supporter):
  it('0% gift to the attributed charity → NOT eligible (stays A$149)', () => {
    expect(isCharitySupporterEligible({ ...base, willCharityPartnerId: PID, gifts: [gift(PID, 0)] })).toBe(false)
  })
  it('1% gift to the attributed charity → eligible (A$99)', () => {
    expect(isCharitySupporterEligible({ ...base, willCharityPartnerId: PID, gifts: [gift(PID, 1)] })).toBe(true)
  })
  it('no gift to the attributed charity → NOT eligible (A$149)', () => {
    expect(isCharitySupporterEligible({ ...base, willCharityPartnerId: PID, gifts: [] })).toBe(false)
  })
  it('a gift to a DIFFERENT charity → NOT eligible (A$149)', () => {
    expect(isCharitySupporterEligible({ ...base, willCharityPartnerId: PID, gifts: [gift('other-charity', 50)] })).toBe(false)
  })

  it('gift exactly at the minimum threshold → eligible', () => {
    expect(isCharitySupporterEligible({ ...base, willCharityPartnerId: PID, gifts: [gift(PID, MIN_CHARITY_GIFT_PERCENT)] })).toBe(true)
  })
  it('gift just below the minimum threshold → NOT eligible', () => {
    expect(isCharitySupporterEligible({ ...base, willCharityPartnerId: PID, gifts: [gift(PID, MIN_CHARITY_GIFT_PERCENT - 0.01)] })).toBe(false)
  })
  it('qualifying gift to the attributed charity alongside a 0% gift to another → eligible', () => {
    expect(isCharitySupporterEligible({ ...base, willCharityPartnerId: PID, gifts: [gift('other-charity', 0), gift(PID, 25)] })).toBe(true)
  })
  it('a manually-entered charity (null partner id) with a share → NOT eligible', () => {
    expect(isCharitySupporterEligible({ ...base, willCharityPartnerId: PID, gifts: [gift(null, 100)] })).toBe(false)
  })
  it('not attributed → NOT eligible even with a qualifying charity gift', () => {
    expect(isCharitySupporterEligible({ ...base, willCharityPartnerId: null, gifts: [gift(PID, 50)] })).toBe(false)
  })
  it('qualifying gift but charity expired → NOT eligible', () => {
    expect(isCharitySupporterEligible({ ...base, partner: partner({ pilot_ends_at: '2026-11-15T00:00:00Z' }), willCharityPartnerId: PID, gifts: [gift(PID, 50)] })).toBe(false)
  })
  it('qualifying gift but over cap → NOT eligible', () => {
    expect(isCharitySupporterEligible({ ...base, partner: partner({ pilot_cap: 5 }), usedCount: 5, willCharityPartnerId: PID, gifts: [gift(PID, 50)] })).toBe(false)
  })
})

describe('contributionAmountCents', () => {
  it('uses the partner fee when set', () => {
    expect(contributionAmountCents({ fee_per_referral_cents: 1500 })).toBe(1500)
  })
  it('falls back to $10 default', () => {
    expect(contributionAmountCents({ fee_per_referral_cents: null })).toBe(DEFAULT_CONTRIBUTION_CENTS)
    expect(contributionAmountCents(null)).toBe(1000)
  })
})
