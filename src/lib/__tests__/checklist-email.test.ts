import { describe, it, expect } from 'vitest'
import { renderChecklistEmail } from '../checklist-email'

describe('renderChecklistEmail', () => {
  const { subject, html } = renderChecklistEmail({ startUrl: 'https://heirloomlife.com.au/start' })

  it('has the checklist subject', () => {
    expect(subject).toBe('Your Australian estate planning checklist')
  })

  it('covers the core estate-planning items', () => {
    for (const item of ['A valid Will', 'executor', 'Guardianship', 'Power of Attorney', 'Superannuation', 'Life insurance', 'digital assets']) {
      expect(html).toContain(item)
    }
  })

  it('links to start a Will', () => {
    expect(html).toContain('https://heirloomlife.com.au/start')
    expect(html).toMatch(/Start your Will/i)
  })

  it('carries Spam Act identity + an opt-out', () => {
    expect(html).toContain('Heirloom Life Pty Ltd')
    expect(html).toContain('Sydney, NSW')
    expect(html).toMatch(/unsubscribe/i)
  })

  it('keeps the not-legal-advice disclaimer and makes no review claim', () => {
    expect(html).toMatch(/not a law firm and this is not legal advice/i)
    expect(html).not.toMatch(/reviewed before issue|solicitor-written|reviewed against a/i)
  })
})
