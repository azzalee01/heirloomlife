import { describe, it, expect } from 'vitest'
import { isDraftAgeEligible, progressWindow, PROGRESS_MIN_AGE_MS, PROGRESS_MAX_AGE_MS } from '../_window'

const NOW = Date.parse('2026-11-29T12:00:00Z')
const hoursAgo = (h: number) => NOW - h * 60 * 60 * 1000

describe('progress reminder age window (2h–48h, hard upper limit)', () => {
  it('a draft last saved in June is never eligible (too old)', () => {
    const june = Date.parse('2026-06-15T10:00:00Z')
    expect(isDraftAgeEligible(june, NOW)).toBe(false)
  })

  it('too fresh (<2h) is not eligible', () => {
    expect(isDraftAgeEligible(hoursAgo(1), NOW)).toBe(false)
  })

  it('within 2h–48h is eligible', () => {
    expect(isDraftAgeEligible(hoursAgo(3), NOW)).toBe(true)
    expect(isDraftAgeEligible(hoursAgo(47), NOW)).toBe(true)
  })

  it('older than 48h is not eligible (upper limit holds at the boundary)', () => {
    expect(isDraftAgeEligible(hoursAgo(49), NOW)).toBe(false)
    expect(isDraftAgeEligible(hoursAgo(72), NOW)).toBe(false)
  })

  it('progressWindow bounds match the 2h/48h constants', () => {
    const { after, before } = progressWindow(NOW)
    expect(before).toBe(new Date(NOW - PROGRESS_MIN_AGE_MS).toISOString())
    expect(after).toBe(new Date(NOW - PROGRESS_MAX_AGE_MS).toISOString())
  })
})
