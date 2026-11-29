/**
 * Source-level guards for the charity-supporter wiring that isn't unit-testable without a
 * live Stripe/DB (the price decision logic itself is covered by charity.test.ts). These
 * read the route/component sources and assert the key invariants hold, plus the privacy
 * rule that no supporter-facing string shows the $10 contribution.
 */
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8')

describe('checkout: $99 price, fail-closed, no stacking, solicitor gate', () => {
  const src = read('app/api/stripe/checkout/route.ts')
  it('applies the charity Stripe price server-side when eligible', () => {
    expect(src).toMatch(/resolveCharitySupporterEligible/)
    expect(src).toMatch(/STRIPE_PRICE_WILL_CHARITY/)
  })
  it('fails closed (no $149 fall-through) if the charity price env is missing', () => {
    expect(src).toMatch(/STRIPE_PRICE_WILL_CHARITY\b[\s\S]{0,400}status:\s*503/)
  })
  it('does not stack: no discounts/promo codes when the supporter price applies', () => {
    expect(src).toMatch(/charitySupporterEligible\s*\?\s*\{\}/) // discountConfig
    expect(src).toMatch(/coupleCode && !charitySupporterEligible/) // couple code not carried
  })
  it('keeps the SOLICITOR_REQUIRED gate (blocked at any price)', () => {
    expect(src).toMatch(/willRequiresSolicitor/)
    expect(src).toMatch(/code:\s*'SOLICITOR_REQUIRED'/)
  })
  it('re-checks eligibility at checkout from the freshly-loaded Will, not a client/paywall snapshot', () => {
    // formData is loaded server-side from the DB here, then passed to the SAME resolver the
    // paywall uses — so removing the charity gift after the paywall rendered re-evaluates to A$149.
    expect(src).toMatch(/loadWillFormData[\s\S]{0,1500}resolveCharitySupporterEligible\(\s*formData\s*\)/)
  })
})

describe('paywall + checkout share one eligibility resolver (cannot drift)', () => {
  it('both the dashboard paywall and checkout call resolveCharitySupporterEligible', () => {
    expect(read('app/dashboard/will/page.tsx')).toMatch(/resolveCharitySupporterEligible/)
    expect(read('app/api/stripe/checkout/route.ts')).toMatch(/resolveCharitySupporterEligible/)
  })
  it('the shared resolver enforces the minimum-gift threshold via the named constant', () => {
    const lib = read('src/lib/charity.ts')
    expect(lib).toMatch(/MIN_CHARITY_GIFT_PERCENT/)
    expect(lib).toMatch(/percentage >= MIN_CHARITY_GIFT_PERCENT/)
    // the server resolver parses the saved share and feeds it to that function
    expect(read('src/lib/charity-server.ts')).toMatch(/percentage:\s*parseFloat/)
  })
})

describe('webhook: contribution ledger idempotent + refund reversal', () => {
  const src = read('app/api/stripe/webhooks/route.ts')
  it('books one row per paid Will, idempotent on will_id', () => {
    expect(src).toMatch(/charity_contributions['"]\)[\s\S]{0,400}onConflict:\s*'will_id'[\s\S]{0,80}ignoreDuplicates:\s*true/)
    expect(src).toMatch(/contributionAmountCents/)
  })
  it('reverses the contribution on a full refund', () => {
    expect(src).toMatch(/charity_contributions['"]\)[\s\S]{0,200}status:\s*'reversed'/)
  })
})

describe('privacy: no supporter-facing string reveals the $10 contribution', () => {
  // Files whose text is actually shown to supporters (paywall / start page / emails).
  const USER_FACING = [
    'components/checkout/WillOffer.tsx',
    'app/dashboard/will/_components/UnlockWillBanner.tsx',
    'app/start/_components/StartPageClient.tsx',
    'src/lib/abandonment-email.ts',
    'src/lib/welcome-email.ts',
  ]
  for (const f of USER_FACING) {
    it(`${f} shows no "$10" or "contribution"`, () => {
      const src = read(f)
      expect(src, 'must not reveal the $10 amount').not.toMatch(/\$10\b/)
      expect(src, 'must not mention "contribution"').not.toMatch(/contribution/i)
    })
  }
})
