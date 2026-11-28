// Founder welcome note — Step 1 of the lifecycle sequence, sent right after signup.
//
// ⚠️ PLACEHOLDER COPY. The founder's final welcome wording has not been provided yet, so
// the welcome send is gated behind LIFECYCLE_WELCOME_ENABLED (default off) — see
// src/lib/email.ts / the lifecycle cron. Replace the body below with the approved copy
// and set LIFECYCLE_WELCOME_ENABLED=true to turn it on. No claims/statistics here.
export function renderWelcomeEmail(params: {
  firstName: string | null
  finishUrl: string
  unsubscribeUrl: string
}): { subject: string; html: string } {
  const { firstName, finishUrl, unsubscribeUrl } = params
  const greeting = firstName ? `Hi ${firstName},` : 'Hi,'

  // --- BEGIN placeholder founder copy (replace verbatim with provided copy) ---
  const subject = 'Welcome to Heirloom Life'
  const body = [
    'Thanks for starting your Will with Heirloom Life — I’m really glad you’re here.',
    'We built Heirloom to make writing a proper, affordable Will something you can actually finish, at your own pace. Your answers save as you go, so you can stop and come back any time.',
    'Whenever you’re ready, pick up right where you left off — and if anything’s unclear, just reply to this email.',
  ]
  const signoff = '— The Heirloom Life team'
  // --- END placeholder founder copy ---

  const paras = body
    .map((p) => `<p style="margin:0 0 16px;color:#0E1310;font-size:14px;line-height:1.6;">${p}</p>`)
    .join('')

  const html = `
    <div style="font-family:-apple-system,'DM Sans',sans-serif;max-width:480px;margin:0 auto;padding:32px 24px;">
      <p style="font-family:Georgia,serif;font-style:italic;color:#2AB4AE;font-size:20px;margin:0 0 24px;">Heirloom</p>
      <h1 style="font-family:Georgia,serif;font-size:20px;color:#0E1310;margin:0 0 16px;">${greeting}</h1>
      ${paras}
      <a href="${finishUrl}" style="display:inline-block;padding:12px 24px;background:rgba(42,180,174,0.1);border:1px solid rgba(42,180,174,0.35);color:#163E3B;font-size:14px;font-weight:600;text-decoration:none;">Continue your Will</a>
      <p style="margin:24px 0 0;color:#0E1310;font-size:14px;line-height:1.6;">${signoff}</p>
      <p style="margin:28px 0 0;color:#8A8D87;font-size:12px;line-height:1.5;">
        Heirloom Life Pty Ltd &middot; Sydney, NSW &middot; <a href="mailto:hello@heirloomlife.com.au" style="color:#8A8D87;">hello@heirloomlife.com.au</a><br/>
        You're receiving this because you created an account at heirloomlife.com.au.
        <a href="${unsubscribeUrl}" style="color:#8A8D87;text-decoration:underline;">Unsubscribe</a> to stop these emails.
      </p>
      <p style="margin:12px 0 0;color:#8A8D87;font-size:11px;line-height:1.5;">
        Heirloom Life is not a law firm and this is not legal advice.
      </p>
    </div>
  `
  return { subject, html }
}
