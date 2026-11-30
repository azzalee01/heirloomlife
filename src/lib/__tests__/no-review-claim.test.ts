/**
 * Regression guard: the "reviewed against a solicitor-written checklist / reviewed before issue"
 * claim must never return to the PDF template, the paywall, or the other product/email surfaces.
 * There is no human review step — a paid Will is live and downloadable immediately — so this
 * claim is not true and must stay out of anything a customer sees.
 *
 * (Marketing pages, ads and internal docs were intentionally left for a separate pass and are
 * NOT covered here.)
 */
import { describe, it, expect } from 'vitest'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8')

// The specific false-claim phrasings. Narrow enough not to trip on legitimate copy like
// "if your situation needs a solicitor" or "request a solicitor review".
const FORBIDDEN: RegExp[] = [
  /solicitor-written/i,
  /reviewed against a[^.]*checklist/i,
  /checked against a[^.]*checklist/i,
  /checklist[^.]*before (?:it is |being )?issued/i,
  /reviewed before (?:issue|being issued|it is issued)/i,
]

// Product + email surfaces cleaned in this change. pricing.ts is covered by a positive
// assertion below instead (it carries an intentional guard comment that quotes the claim).
const FILES = [
  'src/lib/pdf/renderWillPdf.ts',            // the PDF cover footer
  'components/checkout/WillOffer.tsx',       // the paywall
  'app/will/new/_components/StepReview.tsx', // the Review-step note
  'app/will/new/_components/HelpPanel.tsx',  // the "Pending review" help definition (removed)
  'app/will/new/_drafting.ts',               // the AI drafting prompt
  'src/lib/welcome-email.ts',
  'src/lib/abandonment-email.ts',
  'src/lib/email.ts',
  'components/UploadWillModal.tsx',
]

describe('no "reviewed before issue" claim on product/email surfaces', () => {
  for (const f of FILES) {
    it(`${f} makes no review claim`, () => {
      const src = read(f)
      for (const re of FORBIDDEN) {
        expect(src, `${f} must not match ${re}`).not.toMatch(re)
      }
    })
  }

  it('the PDF cover footer keeps the disclaimer but drops the review claim', () => {
    const src = read('src/lib/pdf/renderWillPdf.ts')
    expect(src).toMatch(/is not a law firm and this document does not constitute legal advice/)
    expect(src).toMatch(/Prepared for \$\{options\.state/) // "Prepared for <STATE>" retained
    expect(src).not.toMatch(/reviewed against a solicitor-written/)
  })

  it('REVIEW_COPY no longer exposes the review-claim keys', () => {
    const src = read('src/lib/pricing.ts')
    expect(src).not.toMatch(/standardShort:/)
    expect(src).not.toMatch(/standardLong:/)
  })

  it('the dashboard Overview no longer tells paid users their Will is being checked/released', () => {
    const src = read('app/dashboard/page.tsx')
    expect(src).not.toMatch(/checking your Will before it is released/i)
  })
})

// Marketing surfaces — scanned recursively so a future file that reintroduces the claim is
// caught too. The legitimate "estate planning checklist" lead magnet and life-change task
// checklists don't match the FORBIDDEN patterns (which require the review/"before issued" shape).
function tsxFilesUnder(dir: string): string[] {
  return readdirSync(join(process.cwd(), dir), { recursive: true })
    .map(String)
    .filter((f) => f.endsWith('.tsx') || f.endsWith('.ts'))
    .map((f) => join(dir, f))
}

describe('no "reviewed before issue" claim on marketing surfaces', () => {
  const files = [
    ...tsxFilesUnder('app/(marketing)'),
    ...tsxFilesUnder('components/marketing'),
    'app/page.tsx',
    'app/pricing/page.tsx',
    'app/waitlist/page.tsx',
  ]
  for (const f of files) {
    it(`${f} makes no review claim`, () => {
      const src = read(f)
      for (const re of FORBIDDEN) {
        expect(src, `${f} must not match ${re}`).not.toMatch(re)
      }
    })
  }

  it('the homepage no longer offers a guided call', () => {
    const src = read('app/page.tsx')
    expect(src).not.toMatch(/Book a guided call/i)
    expect(src).not.toMatch(/href="\/book"/)
  })
})
