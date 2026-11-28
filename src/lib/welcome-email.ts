// Founder welcome note — Step 1 of the lifecycle sequence, sent after signup.
//
// Copy provided by Aaron (founder) and used verbatim. The welcome send is still gated
// behind LIFECYCLE_WELCOME_ENABLED (default off) in the lifecycle cron, so enabling it is
// an env flip once you're ready. The "reply to this email" line routes to the reply-to
// (hello@heirloomlife.com.au) — keep it only if replies there are actually answered.
export function renderWelcomeEmail(params: {
  firstName: string | null
  finishUrl: string
  unsubscribeUrl: string
}): { subject: string; html: string } {
  const { firstName, finishUrl, unsubscribeUrl } = params
  const greeting = firstName ? `Hi ${firstName},` : 'Hi,'

  const subject = 'Quick note from Aaron at Heirloom'
  const body = [
    "I'm Aaron, I built Heirloom. Thanks for starting your Will.",
    'Most people put this off for years, so starting is the hard part. Your answers are saved, and it takes about 15 minutes to finish.',
    "Before it's issued, every Will is checked against a solicitor-written checklist. If your situation needs a solicitor, we'll tell you straight away rather than guess.",
    "Stuck on anything? Reply to this email and I'll answer personally.",
  ]

  const paras = body
    .map((p) => `<p style="margin:0 0 16px;color:#0E1310;font-size:14px;line-height:1.6;">${p}</p>`)
    .join('')

  const html = `
    <div style="font-family:-apple-system,'DM Sans',sans-serif;max-width:480px;margin:0 auto;padding:32px 24px;">
      <p style="font-family:Georgia,serif;font-style:italic;color:#2AB4AE;font-size:20px;margin:0 0 24px;">Heirloom</p>
      <h1 style="font-family:Georgia,serif;font-size:20px;color:#0E1310;margin:0 0 16px;">${greeting}</h1>
      ${paras}
      <a href="${finishUrl}" style="display:inline-block;padding:12px 24px;background:rgba(42,180,174,0.1);border:1px solid rgba(42,180,174,0.35);color:#163E3B;font-size:14px;font-weight:600;text-decoration:none;">Continue where I left off &rarr;</a>
      <p style="margin:24px 0 0;color:#0E1310;font-size:14px;line-height:1.6;">
        Aaron<br/>
        <span style="color:#8A8D87;font-size:13px;">Founder, Heirloom Life</span>
      </p>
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
