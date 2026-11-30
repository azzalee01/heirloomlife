// The lead-magnet "Australian estate planning checklist", delivered via Resend when someone
// submits the EmailCapture form.
//
// CONTENT SOURCING: every item below is grounded in Heirloom's own /learn guides
// (your-will, choosing-an-executor, beneficiaries, guardians, superannuation, intestacy,
// when-to-update) and the-will / how-it-works / faq pages. Nothing beyond what the site
// actually teaches. Deliberately NOT included (the site doesn't cover them): powers of
// attorney, enduring guardians, advance care directives, digital-asset planning.
// General information only, not legal advice (disclaimer in the footer).

interface ChecklistItem {
  title: string
  body: string
}

const CHECKLIST: ChecklistItem[] = [
  {
    title: 'Make a valid Will, and sign it correctly',
    body: 'Your Will sets out who inherits, appoints the executor who carries out your wishes, and can name a guardian for young children. To be valid it must be signed by you in front of two independent witnesses (both 18 or over, neither a beneficiary nor married to one). Without a valid Will you die "intestate", and your estate is distributed according to a formula set by law, not by you.',
  },
  {
    title: 'Choose an executor and a backup, and tell them',
    body: 'Your executor administers your estate: applying for probate, paying debts, and distributing what\'s left. Name an alternate in case your first choice can\'t act, and make sure they know they\'ve been chosen and where your Will is kept.',
  },
  {
    title: 'Decide who inherits',
    body: 'Set out residual shares (a percentage of what\'s left) and any specific gifts, and name a substitute in case a beneficiary dies before you. Use full legal names to avoid ambiguity. If you leave out a spouse, partner or dependent child, be aware they may have grounds for a Family Provision claim.',
  },
  {
    title: 'Name a guardian for children under 18',
    body: 'Naming a guardian in your Will is a clear expression of your wishes and strong guidance to the court if both parents die. You can also leave a letter of wishes. It is a separate, non-binding note about how you\'d like your children raised.',
  },
  {
    title: 'Check your superannuation nomination',
    body: 'Super usually sits outside your Will, so your fund\'s trustee decides who receives it unless you make a Binding Death Nomination directly with the fund. Lapsing nominations generally expire after about three years, so it\'s worth checking yours is current.',
  },
  {
    title: 'Confirm your life insurance beneficiaries',
    body: 'A standalone life insurance policy is paid by the insurer directly to whoever you nominated with them, separate from your Will. Check the nomination still reflects your wishes.',
  },
  {
    title: 'Record your funeral preferences',
    body: 'Your Will can capture your preferences around funeral arrangements, so your family isn\'t left guessing at a difficult time.',
  },
  {
    title: 'Keep it current',
    body: 'Review your Will every three to five years. Marriage revokes an earlier Will in most Australian states; divorce revokes gifts to a former spouse; and a new child should always prompt an update.',
  },
  {
    title: 'Store it safely, and tell someone where it is',
    body: 'Keep the signed original somewhere safe and make sure your executor can find it. A plan no one can locate helps no one.',
  },
]

export function renderChecklistEmail(params: { startUrl: string }): { subject: string; html: string } {
  const { startUrl } = params
  const subject = 'Your Australian estate planning checklist'

  const items = CHECKLIST.map(
    (item, i) => `
      <div style="margin:0 0 18px;">
        <p style="margin:0 0 4px;color:#0E1310;font-size:14px;font-weight:600;line-height:1.4;">
          ${i + 1}. ${item.title}
        </p>
        <p style="margin:0;color:#4A5553;font-size:13px;line-height:1.6;">${item.body}</p>
      </div>`,
  ).join('')

  const html = `
    <div style="font-family:-apple-system,'DM Sans',sans-serif;max-width:560px;margin:0 auto;padding:32px 24px;">
      <p style="font-family:Georgia,serif;font-style:italic;color:#2AB4AE;font-size:20px;margin:0 0 24px;">Heirloom</p>
      <h1 style="font-family:Georgia,serif;font-size:22px;color:#0E1310;margin:0 0 12px;">Your estate planning checklist</h1>
      <p style="margin:0 0 24px;color:#4A5553;font-size:14px;line-height:1.6;">
        A plain-English guide to what you actually need in Australia, and what happens if you don't have it.
        Work through it at your own pace.
      </p>
      ${items}
      <p style="margin:24px 0 16px;color:#4A5553;font-size:13px;line-height:1.6;">
        There's no rush, and this checklist is yours to keep either way. When you're ready, a complete Will
        takes about 15 minutes with Heirloom, drafted to your state's requirements, and yours to download.
      </p>
      <a href="${startUrl}" style="display:inline-block;padding:12px 24px;background:rgba(42,180,174,0.1);border:1px solid rgba(42,180,174,0.35);color:#163E3B;font-size:14px;font-weight:600;text-decoration:none;">
        Start your Will when you're ready &rarr;
      </a>
      <p style="margin:28px 0 0;color:#8A8D87;font-size:12px;line-height:1.5;">
        Heirloom Life Pty Ltd &middot; Sydney, NSW &middot; <a href="mailto:hello@heirloomlife.com.au" style="color:#8A8D87;">hello@heirloomlife.com.au</a><br/>
        You're receiving this because you requested the checklist at heirloomlife.com.au. Reply to this email with "unsubscribe" to opt out.
      </p>
      <p style="margin:12px 0 0;color:#8A8D87;font-size:11px;line-height:1.5;">
        This checklist is general information only. Heirloom Life is not a law firm and this is not legal advice.
      </p>
    </div>
  `
  return { subject, html }
}
