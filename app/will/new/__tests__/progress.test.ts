/**
 * willStepProgress drives the abandonment email's "n steps from done" + the deep-link.
 * Tested at 0, 3 and 8 steps complete (8-step partnered will).
 *
 * Run:  npx vitest run app/will/new/__tests__/progress.test.ts
 */
import { describe, it, expect } from 'vitest'
import { willStepProgress } from '../_progress'
import type { WillFormData } from '../_types'

function form(overrides: Partial<WillFormData> = {}): WillFormData {
  return {
    willId: null,
    personalDetails: {
      firstName: '', middleName: '', lastName: '', dateOfBirth: '1980-01-01',
      addressLine1: '1 Test St', suburb: 'Sydney', state: 'NSW', postcode: '2000',
      phoneMobile: '', email: '', occupation: '', maritalStatus: 'married',
      previousWill: 'no', previousWillLocation: '',
    },
    spouseDetails: { firstName: '', middleName: '', lastName: '', dateOfBirth: '', addressLine1: '', suburb: '', state: '', postcode: '', phoneMobile: '', email: '', occupation: '', previousWill: '', previousWillLocation: '' },
    childrenData: { hasChildren: '', children: [], guardian: { firstName: '', lastName: '', relationship: '', phone: '', email: '' }, ageOfVesting: '18' },
    executorsData: { primary: { firstName: '', lastName: '', relationship: '', phone: '', email: '', address: '' }, hasAlternate: false, alternate: { firstName: '', lastName: '', relationship: '', phone: '', email: '', address: '' } },
    assets: [],
    beneficiariesData: { people: [], charities: [] },
    specificGifts: [],
    triageFlags: { hasBusinessInterest: false, hasBlendedFamily: false, hasExclusionIntent: false, hasVulnerableBeneficiary: false, hasBeneficiaryFinancialChallenges: false, hasComplexTrusts: false },
    assetsOutsideAustralia: false, otherJurisdictions: '', importantDocumentsLocation: '', survivorshipDays: '30',
    petCare: { hasPets: 'no', petName: '', petDescription: '', caregiverName: '', caregiverRelationship: '', careFundAmount: '' },
    lifeInterest: { enabled: false, propertyDescription: '', lifeTenantName: '', lifeTenantRelationship: '', condition: '', remainderBeneficiaryName: '', remainderBeneficiaryRelationship: '' },
    personalWishes: { funeralType: '', funeralRestingPlace: '', funeralAdditionalWishes: '', hasFuneralPlan: false, funeralPlanDetails: '' },
    ...overrides,
  }
}

describe('willStepProgress', () => {
  it('0 complete — just started (state+DOB only), partnered → 8 steps, 8 remaining', () => {
    const p = willStepProgress(form())
    expect(p.steps).toHaveLength(8) // partnered → "Your partner" included
    expect(p.completedCount).toBe(0)
    expect(p.remainingCount).toBe(8)
    expect(p.firstIncomplete).toBe('personal')
    expect(p.done).toBe(false)
    expect(p.remainingMinutes).toBe(20) // 3+2+2+3+4+3+2+1
  })

  it('3 complete — through Children, stopped at Executors', () => {
    const p = willStepProgress(form({
      personalDetails: { ...form().personalDetails, firstName: 'Jane', lastName: 'Smith' },
      spouseDetails: { ...form().spouseDetails, firstName: 'Pat', lastName: 'Smith' },
      childrenData: { ...form().childrenData, hasChildren: 'no' },
    }))
    expect(p.completedCount).toBe(3)
    expect(p.remainingCount).toBe(5)
    expect(p.firstIncomplete).toBe('executors')
    expect(p.steps.filter((s) => s.complete).map((s) => s.id)).toEqual(['personal', 'spouse', 'children'])
    expect(p.done).toBe(false)
  })

  it('8 complete — all required done → ready (review), 0 remaining', () => {
    const p = willStepProgress(form({
      personalDetails: { ...form().personalDetails, firstName: 'Jane', lastName: 'Smith' },
      spouseDetails: { ...form().spouseDetails, firstName: 'Pat', lastName: 'Smith' },
      childrenData: { ...form().childrenData, hasChildren: 'no' },
      executorsData: { ...form().executorsData, primary: { firstName: 'Rob', lastName: 'Smith', relationship: 'Sibling', phone: '', email: '', address: '' } },
      beneficiariesData: { people: [{ id: 'b1', name: 'James Brown', relationship: 'Friend', percentage: '100', substituteBeneficiary: '' }], charities: [] },
    }))
    expect(p.completedCount).toBe(8)
    expect(p.remainingCount).toBe(0)
    expect(p.firstIncomplete).toBe('review')
    expect(p.done).toBe(true)
  })

  it('single testator → "Your partner" step is omitted (7 steps)', () => {
    const p = willStepProgress(form({ personalDetails: { ...form().personalDetails, maritalStatus: 'single' } }))
    expect(p.steps.map((s) => s.id)).not.toContain('spouse')
    expect(p.steps).toHaveLength(7)
  })
})
