import { describe, it, expect } from 'vitest'
import { renderWelcomeEmail } from '../welcome-email'

const finishUrl = 'https://heirloomlife.com.au/will/new'
const unsubscribeUrl = 'https://heirloomlife.com.au/api/unsubscribe?u=u1&t=abc123'

describe('renderWelcomeEmail (founder welcome, step 1)', () => {
  it("uses Aaron's copy, links to the wizard, and carries the compliant footer", () => {
    const { subject, html } = renderWelcomeEmail({ firstName: 'Jane', finishUrl, unsubscribeUrl })
    expect(subject).toBe('Quick note from Aaron at Heirloom')
    expect(html).toContain('Hi Jane,')
    expect(html).toContain("I'm Aaron, I built Heirloom")
    // No "reviewed before issue" claim — a paid Will is live immediately, no review step.
    expect(html).not.toMatch(/solicitor-written|reviewed against a|checklist/i)
    expect(html).toContain(`href="${finishUrl}"`)
    expect(html).toContain('Continue where I left off')
    expect(html).toContain('Founder, Heirloom Life')
    // Spam Act: sender identity + working unsubscribe + business address.
    expect(html).toContain('Heirloom Life Pty Ltd')
    expect(html).toContain('Sydney, NSW')
    expect(html).toContain(unsubscribeUrl)
    expect(html).toMatch(/Unsubscribe/)
  })

  it('no price/pay in the welcome', () => {
    const { html } = renderWelcomeEmail({ firstName: 'Jane', finishUrl, unsubscribeUrl })
    expect(html).not.toMatch(/\$\d/)
  })

  it('handles a missing first name', () => {
    const { html } = renderWelcomeEmail({ firstName: null, finishUrl, unsubscribeUrl })
    expect(html).toContain('Hi,')
  })
})
