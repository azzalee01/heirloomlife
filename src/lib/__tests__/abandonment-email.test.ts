import { describe, it, expect } from 'vitest'
import { renderWillAbandonmentEmail } from '../abandonment-email'
import type { WillProgress, StepProgress } from '@/app/will/new/_progress'
import type { StepId } from '@/app/will/new/_types'

const STEP_META: { id: StepId; label: string; minutes: number }[] = [
  { id: 'personal', label: 'About you', minutes: 3 },
  { id: 'spouse', label: 'Your partner', minutes: 2 },
  { id: 'children', label: 'Children', minutes: 2 },
  { id: 'executors', label: 'Executors', minutes: 3 },
  { id: 'assets', label: 'Your assets', minutes: 4 },
  { id: 'beneficiaries', label: 'Beneficiaries', minutes: 3 },
  { id: 'gifts', label: 'Specific gifts', minutes: 2 },
  { id: 'wishes', label: 'Wishes & trusts', minutes: 1 },
]

// Build a WillProgress with the first `completed` steps done (8-step partnered will).
function mkProgress(completed: number): WillProgress {
  const steps: StepProgress[] = STEP_META.map((s, i) => ({ ...s, complete: i < completed }))
  const remaining = steps.filter((s) => !s.complete)
  return {
    steps,
    completedCount: completed,
    remainingCount: remaining.length,
    remainingMinutes: remaining.reduce((a, s) => a + s.minutes, 0),
    firstIncomplete: completed >= steps.length ? 'review' : STEP_META[completed].id,
    done: completed >= steps.length,
  }
}

const finishUrl = 'https://heirloomlife.com.au/will/new?step=executors'
const unsubscribeUrl = 'https://heirloomlife.com.au/api/unsubscribe?u=u1&t=abc123'
const base = { firstName: 'Jane' as string | null, finishUrl, unsubscribeUrl }

describe('renderWillAbandonmentEmail — progress based', () => {
  it('0 steps complete → "8 steps from done", all remaining with estimates', () => {
    const { subject, html } = renderWillAbandonmentEmail({ ...base, progress: mkProgress(0) })
    expect(subject).toBe('Your Will is 8 steps from done — Heirloom Life')
    expect(html).toContain('0 of 8 steps')
    expect(html).toContain('About you')
    expect(html).toContain('~3 min') // About you estimate, still remaining
    expect(html).not.toContain('done') // nothing completed yet
  })

  it('3 steps complete → "5 steps from done", mix of done and remaining', () => {
    const { subject, html } = renderWillAbandonmentEmail({ ...base, progress: mkProgress(3) })
    expect(subject).toBe('Your Will is 5 steps from done — Heirloom Life')
    expect(html).toContain('3 of 8 steps')
    expect(html).toContain('done') // completed steps show "done"
    expect(html).toContain('~3 min') // a remaining step's estimate (Executors)
    expect(html).toContain('Executors')
  })

  it('8 steps complete → ready to finish (0 remaining)', () => {
    const { subject, html } = renderWillAbandonmentEmail({ ...base, progress: mkProgress(8) })
    expect(subject).toBe('Your Will is ready to finish — Heirloom Life')
    expect(html).toContain('completed every step')
    expect(html).not.toMatch(/\d+ of 8 steps/)
  })

  it('singular step: "1 step from done"', () => {
    const { subject } = renderWillAbandonmentEmail({ ...base, progress: mkProgress(7) })
    expect(subject).toBe('Your Will is 1 step from done — Heirloom Life')
  })

  it('one primary "Finish my Will" button deep-links to the wizard', () => {
    const { html } = renderWillAbandonmentEmail({ ...base, progress: mkProgress(3) })
    expect(html).toContain(`href="${finishUrl}"`)
    expect(html).toContain('>Finish my Will<')
    // exactly one primary CTA
    expect(html.match(/Finish my Will/g)?.length).toBe(1)
  })

  it('shows the price, makes no review claim, and no unverifiable statistics', () => {
    const { html } = renderWillAbandonmentEmail({ ...base, progress: mkProgress(3) })
    expect(html).toContain('$149')
    // No "reviewed before issue" claim — a paid Will is live immediately, no review step.
    expect(html).not.toMatch(/solicitor-written|reviewed against a|checklist/i)
    // No unverifiable population/behaviour statistics (per-step time ESTIMATES are fine).
    expect(html).not.toMatch(/most people|1 in \d|\d+% of|on average|statistic/i)
  })

  it('Spam Act: sender identity + working unsubscribe + business address', () => {
    const { html } = renderWillAbandonmentEmail({ ...base, progress: mkProgress(3) })
    expect(html).toContain('Heirloom Life Pty Ltd')
    expect(html).toContain('Sydney, NSW')
    expect(html).toContain(unsubscribeUrl)
    expect(html).toMatch(/Unsubscribe/)
  })

  it('handles a missing first name', () => {
    const { html } = renderWillAbandonmentEmail({ ...base, firstName: null, progress: mkProgress(0) })
    expect(html).toContain('Hi,')
  })

  it('SOLICITOR_REQUIRED variant points at a solicitor review and never a pay button', () => {
    const reviewUrl = 'mailto:hello@heirloomlife.com.au?subject=Solicitor%20review%20request'
    const { subject, html } = renderWillAbandonmentEmail({
      ...base, progress: mkProgress(3), requiresSolicitor: true, solicitorReviewUrl: reviewUrl,
    })
    expect(subject).toBe('Your Will needs a solicitor review — Heirloom Life')
    expect(html).toContain('>Request a solicitor review<')
    expect(html).toContain(`href="${reviewUrl}"`)
    // Never the pay button / price.
    expect(html).not.toContain('>Finish my Will<')
    expect(html).not.toContain('$149')
    expect(html).toContain("won't charge you")
    // still progress-aware + compliant footer
    expect(html).toContain('Executors')
    expect(html).toContain('Heirloom Life Pty Ltd')
    expect(html).toContain(unsubscribeUrl)
  })
})
