// Pure render for the progress-based will-abandonment reminder (no Resend client, so it's
// safe to import in tests). The send wrapper lives in src/lib/email.ts.
//
// The email mirrors the user's saved progress: subject counts the steps left, the body
// lists completed vs remaining steps with per-step time estimates, and one primary
// "Finish my Will" button deep-links straight to where they left off. Price + the
// solicitor-checklist line only — no unverifiable statistics.
import type { WillProgress } from '@/app/will/new/_progress'
import { WILL_PRICE_LABEL } from './pricing'

export function renderWillAbandonmentEmail(params: {
  firstName: string | null
  progress: WillProgress
  finishUrl: string
  unsubscribeUrl: string
  priceLabel?: string
  /** When true, the estate needs a solicitor — point at a review request, never the pay button. */
  requiresSolicitor?: boolean
  /** mailto/URL for requesting a solicitor review (used when requiresSolicitor). */
  solicitorReviewUrl?: string
}): { subject: string; html: string } {
  const {
    firstName, progress, finishUrl, unsubscribeUrl, priceLabel = WILL_PRICE_LABEL,
    requiresSolicitor = false,
    solicitorReviewUrl = 'mailto:hello@heirloomlife.com.au?subject=Solicitor%20review%20request',
  } = params
  const n = progress.remainingCount
  const greeting = firstName ? `Hi ${firstName},` : 'Hi,'

  const subject = requiresSolicitor
    ? 'Your Will needs a solicitor review — Heirloom Life'
    : progress.done
      ? 'Your Will is ready to finish — Heirloom Life'
      : `Your Will is ${n} step${n === 1 ? '' : 's'} from done — Heirloom Life`

  const intro = requiresSolicitor
    ? "You're part-way through your Will, and based on what you've told us (for example an asset held by a trust, company or SMSF) your estate needs a solicitor to prepare it. Here's your progress so far:"
    : progress.done
      ? "You've completed every step of your Will — it's ready to finish and download."
      : `You're ${progress.completedCount} of ${progress.steps.length} steps through your Will, with about ${progress.remainingMinutes} minutes left. Your answers are saved — here's what remains:`

  const rows = progress.steps
    .map((s) => {
      const mark = s.complete ? '&#10003;' : '&#9675;' // ✓ / ○
      const est = s.complete ? 'done' : `~${s.minutes} min`
      const nameColor = s.complete ? '#8A8D87' : '#0E1310'
      const markColor = s.complete ? '#2AB4AE' : '#B4BBB8'
      return `
        <tr>
          <td style="padding:6px 0;font-size:14px;color:${markColor};width:22px;">${mark}</td>
          <td style="padding:6px 0;font-size:14px;color:${nameColor};">${s.label}</td>
          <td style="padding:6px 0;font-size:12px;color:#8A8D87;text-align:right;">${est}</td>
        </tr>`
    })
    .join('')

  const buttonStyle = 'display:inline-block;padding:12px 24px;background:rgba(42,180,174,0.1);border:1px solid rgba(42,180,174,0.35);color:#163E3B;font-size:14px;font-weight:600;text-decoration:none;'
  // Flagged estates point at a solicitor review and never show a price / pay button.
  const cta = requiresSolicitor
    ? `<a href="${solicitorReviewUrl}" style="${buttonStyle}">Request a solicitor review</a>`
    : `<a href="${finishUrl}" style="${buttonStyle}">Finish my Will</a>`
  const info = requiresSolicitor
    ? "Because your estate needs a solicitor, we'll prepare your Will with one rather than issue it automatically — we won't charge you to finish online."
    : `Your Will is ${priceLabel}. Every Will is checked against a solicitor-written checklist before it's issued.`

  const html = `
    <div style="font-family:-apple-system,'DM Sans',sans-serif;max-width:480px;margin:0 auto;padding:32px 24px;">
      <p style="font-family:Georgia,serif;font-style:italic;color:#2AB4AE;font-size:20px;margin:0 0 24px;">Heirloom</p>
      <h1 style="font-family:Georgia,serif;font-size:20px;color:#0E1310;margin:0 0 16px;">${greeting}</h1>
      <p style="margin:0 0 20px;color:#0E1310;font-size:14px;line-height:1.6;">${intro}</p>
      <table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;border-collapse:collapse;margin:0 0 24px;">
        ${rows}
      </table>
      ${cta}
      <p style="margin:24px 0 0;color:#0E1310;font-size:13px;line-height:1.6;">
        ${info}
      </p>
      <p style="margin:28px 0 0;color:#8A8D87;font-size:12px;line-height:1.5;">
        Heirloom Life Pty Ltd &middot; Sydney, NSW &middot; <a href="mailto:hello@heirloomlife.com.au" style="color:#8A8D87;">hello@heirloomlife.com.au</a><br/>
        You're receiving this because you began a Will at heirloomlife.com.au.
        <a href="${unsubscribeUrl}" style="color:#8A8D87;text-decoration:underline;">Unsubscribe</a> to stop these reminders.
      </p>
      <p style="margin:12px 0 0;color:#8A8D87;font-size:11px;line-height:1.5;">
        Heirloom Life is not a law firm and this is not legal advice. Your Will is a template document and must be signed and witnessed to be legally valid.
      </p>
    </div>
  `
  return { subject, html }
}
