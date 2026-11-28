import { describe, it, expect } from 'vitest'
import { renderWelcomeEmail } from '../welcome-email'

const finishUrl = 'https://heirloomlife.com.au/will/new'
const unsubscribeUrl = 'https://heirloomlife.com.au/api/unsubscribe?u=u1&t=abc123'

describe('renderWelcomeEmail (founder welcome, step 1)', () => {
  it('greets, links to the wizard, and carries the compliant footer', () => {
    const { subject, html } = renderWelcomeEmail({ firstName: 'Jane', finishUrl, unsubscribeUrl })
    expect(subject).toBe('Welcome to Heirloom Life')
    expect(html).toContain('Hi Jane,')
    expect(html).toContain(`href="${finishUrl}"`)
    expect(html).toContain('>Continue your Will<')
    // Spam Act: sender identity + working unsubscribe + business address.
    expect(html).toContain('Heirloom Life Pty Ltd')
    expect(html).toContain('Sydney, NSW')
    expect(html).toContain(unsubscribeUrl)
    expect(html).toMatch(/Unsubscribe/)
  })

  it('no unverifiable statistics and no price/pay in the welcome', () => {
    const { html } = renderWelcomeEmail({ firstName: 'Jane', finishUrl, unsubscribeUrl })
    expect(html).not.toMatch(/most people|1 in \d|\d+% of|on average|\$\d/i)
  })

  it('handles a missing first name', () => {
    const { html } = renderWelcomeEmail({ firstName: null, finishUrl, unsubscribeUrl })
    expect(html).toContain('Hi,')
  })
})
