import { describe, it, expect } from 'vitest'
import { isVerifiedSender } from '../email'

describe('isVerifiedSender (fail-closed sender guard)', () => {
  it('accepts a verified heirloomlife.com.au sender', () => {
    expect(isVerifiedSender('Heirloom Life <hello@heirloomlife.com.au>')).toBe(true)
    expect(isVerifiedSender('Aaron <aaron@heirloomlife.com.au>')).toBe(true)
  })

  it("rejects Resend's test domain fallback", () => {
    expect(isVerifiedSender('Heirloom Life <onboarding@resend.dev>')).toBe(false)
  })

  it('rejects any non-heirloomlife sender', () => {
    expect(isVerifiedSender('Someone <noreply@example.com>')).toBe(false)
    expect(isVerifiedSender('')).toBe(false)
  })
})
