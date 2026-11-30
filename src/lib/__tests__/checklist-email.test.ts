import { describe, it, expect } from 'vitest'
import { renderChecklistEmail } from '../checklist-email'

describe('renderChecklistEmail', () => {
  const { subject, html } = renderChecklistEmail({ startUrl: 'https://heirloomlife.com.au/start' })

  it('has the checklist subject', () => {
    expect(subject).toBe('Your Australian estate planning checklist')
  })

  it('covers the core items that the site actually teaches', () => {
    for (const item of ['valid Will', 'executor', 'inherits', 'guardian', 'superannuation', 'life insurance', 'funeral', 'Family Provision', 'intestate']) {
      expect(html.toLowerCase()).toContain(item.toLowerCase())
    }
  })

  it('does NOT invent topics the site does not cover', () => {
    // The site is Will-focused — these are out of scope and must not appear.
    expect(html).not.toMatch(/power of attorney|enduring guardian|advance care directive/i)
  })

  it('links to start a Will with a non-pushy CTA', () => {
    expect(html).toContain('https://heirloomlife.com.au/start')
    expect(html).toMatch(/Start your Will/i)
    expect(html).toMatch(/no rush|when you're ready/i)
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

  it('contains no em or en dashes', () => {
    expect(html).not.toMatch(/[—–]/)
  })

  it('reads as a personal note from the founder', () => {
    expect(html).toMatch(/I'm Aaron, and I built Heirloom/)
    expect(html).toMatch(/Founder, Heirloom Life/)
    expect(html).toMatch(/reply to this email/i)
  })
})
