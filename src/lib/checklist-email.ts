// The lead-magnet "Australian estate planning checklist", delivered via Resend when someone
// submits the EmailCapture form. General information only — not legal advice (disclaimer below).

interface ChecklistItem {
  title: string
  body: string
}

const CHECKLIST: ChecklistItem[] = [
  {
    title: 'A valid Will',
    body: 'Sets out who inherits your estate, who carries out your wishes (your executor), and who cares for any children under 18. Without one, you die "intestate" and the law of your state or territory decides who gets what — which can be slow, costly, and may leave out people you\'d want to provide for.',
  },
  {
    title: 'An executor (and a backup)',
    body: 'The person who administers your estate — collecting assets, paying debts, and distributing what\'s left. Name a backup in case your first choice can\'t act.',
  },
  {
    title: 'Guardianship for children under 18',
    body: 'Who raises your children if you and the other parent are gone. If you don\'t nominate anyone, a court decides.',
  },
  {
    title: 'Enduring Power of Attorney (financial)',
    body: 'Lets someone manage your money and property if you lose capacity. A Will only takes effect when you die — this covers you while you\'re alive.',
  },
  {
    title: 'Enduring Guardian / medical decision-maker',
    body: 'Someone to make health and lifestyle decisions for you if you can\'t make them yourself.',
  },
  {
    title: 'Superannuation death benefit nomination',
    body: 'Your super usually does NOT pass through your Will. Make a binding death benefit nomination with your fund so it goes where you intend.',
  },
  {
    title: 'Life insurance beneficiaries',
    body: 'Check who\'s nominated on each policy — these are paid directly and may sit outside your Will.',
  },
  {
    title: 'A list of your assets and accounts',
    body: 'Property, bank accounts, shares, super, and any cryptocurrency or digital assets — so your executor can actually find everything.',
  },
  {
    title: 'Access to digital assets',
    body: 'Where your important accounts, photos, and passwords live, and how a trusted person can reach them.',
  },
  {
    title: 'Funeral and final wishes',
    body: 'Burial or cremation, and anything you want your family to know — written down so they aren\'t guessing.',
  },
  {
    title: 'Tell someone where it all is',
    body: 'A perfect plan helps no one if nobody can find it. Make sure your executor knows where your signed Will and key documents are stored.',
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
        A plain-English guide to what you actually need in Australia — and what happens if you don't have it.
        Work through it at your own pace.
      </p>
      ${items}
      <a href="${startUrl}" style="display:inline-block;margin:12px 0 0;padding:12px 24px;background:rgba(42,180,174,0.1);border:1px solid rgba(42,180,174,0.35);color:#163E3B;font-size:14px;font-weight:600;text-decoration:none;">
        Start your Will &rarr;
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
