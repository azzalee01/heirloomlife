// The lead-magnet "Australian estate planning checklist", delivered via Resend when someone
// submits the EmailCapture form. Premium, personal (founder-voiced) register, matching
// welcome-email.ts.
//
// CONTENT SOURCING: every item below is grounded in Heirloom's own /learn guides
// (your-will, choosing-an-executor, beneficiaries, guardians, superannuation, intestacy,
// when-to-update) and the-will / how-it-works / faq pages. Nothing beyond what the site
// actually teaches. Deliberately NOT included (the site doesn't cover them): powers of
// attorney, enduring guardians, advance care directives, digital-asset planning.
// General information only, not legal advice (disclaimer in the footer). No em/en dashes.

interface ChecklistItem {
  title: string
  body: string
}

interface ChecklistSection {
  label: string
  items: ChecklistItem[]
}

const SECTIONS: ChecklistSection[] = [
  {
    label: 'Your Will and the people in it',
    items: [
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
        title: 'Record your funeral preferences',
        body: 'Your Will can capture your preferences around funeral arrangements, so your family isn\'t left guessing at a difficult time.',
      },
    ],
  },
  {
    label: 'The assets that sit outside your Will',
    items: [
      {
        title: 'Check your superannuation nomination',
        body: 'Super usually sits outside your Will, so your fund\'s trustee decides who receives it unless you make a Binding Death Nomination directly with the fund. Lapsing nominations generally expire after about three years, so it\'s worth checking yours is current.',
      },
      {
        title: 'Confirm your life insurance beneficiaries',
        body: 'A standalone life insurance policy is paid by the insurer directly to whoever you nominated with them, separate from your Will. Check the nomination still reflects your wishes.',
      },
    ],
  },
  {
    label: 'Keeping it safe and current',
    items: [
      {
        title: 'Keep it current',
        body: 'Review your Will every three to five years. Marriage revokes an earlier Will in most Australian states; divorce revokes gifts to a former spouse; and a new child should always prompt an update.',
      },
      {
        title: 'Store it safely, and tell someone where it is',
        body: 'Keep the signed original somewhere safe and make sure your executor can find it. A plan no one can locate helps no one.',
      },
    ],
  },
]

export function renderChecklistEmail(params: { startUrl: string }): { subject: string; html: string } {
  const { startUrl } = params
  const subject = 'Your Australian estate planning checklist'

  // Continuous 1..N numbering across the grouped sections, with a small teal section label.
  let n = 0
  const sections = SECTIONS.map((section) => {
    const items = section.items.map((item) => {
      n += 1
      return `
        <div style="margin:0 0 20px;">
          <p style="margin:0 0 5px;color:#0E1310;font-size:15px;font-weight:600;line-height:1.4;">
            <span style="color:#2AB4AE;">${n}.</span> ${item.title}
          </p>
          <p style="margin:0;color:#52605D;font-size:13.5px;line-height:1.7;">${item.body}</p>
        </div>`
    }).join('')
    return `
      <p style="margin:34px 0 14px;font-size:11px;font-weight:700;letter-spacing:0.13em;text-transform:uppercase;color:#2AB4AE;">
        ${section.label}
      </p>
      ${items}`
  }).join('')

  const html = `
    <div style="font-family:-apple-system,'DM Sans',Helvetica,Arial,sans-serif;max-width:600px;margin:0 auto;padding:40px 30px;background:#ffffff;color:#0E1310;">
      <p style="font-family:Georgia,'Times New Roman',serif;font-style:italic;color:#2AB4AE;font-size:22px;margin:0 0 34px;">Heirloom</p>

      <h1 style="font-family:Georgia,'Times New Roman',serif;font-weight:500;font-size:27px;line-height:1.25;color:#0E1310;margin:0 0 22px;">
        Your estate planning checklist
      </h1>

      <p style="margin:0 0 16px;color:#3A4543;font-size:15px;line-height:1.75;">Hi there,</p>
      <p style="margin:0 0 16px;color:#3A4543;font-size:15px;line-height:1.75;">
        I'm Aaron, and I built Heirloom. You asked for our plain-English guide to what you actually
        need in Australia, so here it is, with a short note on what happens if you don't have each piece.
        Most people put this off for years, so even reading it puts you ahead. Work through it at your own pace.
      </p>

      ${sections}

      <div style="height:1px;background:#EBE7E0;margin:34px 0;"></div>

      <p style="margin:0 0 22px;color:#3A4543;font-size:15px;line-height:1.75;">
        There's no rush, and this checklist is yours to keep either way. When you're ready, a complete
        Will takes about 15 minutes, drafted to your state's requirements and yours to download. If you
        get stuck or have a question, just reply to this email. I read every one.
      </p>

      <a href="${startUrl}" style="display:inline-block;padding:13px 26px;background:#143E3B;color:#ffffff;font-size:14px;font-weight:600;text-decoration:none;border-radius:6px;">
        Start your Will when you're ready
      </a>

      <p style="margin:30px 0 0;color:#0E1310;font-size:15px;line-height:1.6;">
        Aaron<br/>
        <span style="color:#8A8D87;font-size:13px;">Founder, Heirloom Life</span>
      </p>

      <p style="margin:34px 0 0;color:#9A9D97;font-size:12px;line-height:1.6;">
        Heirloom Life Pty Ltd &middot; Sydney, NSW &middot; <a href="mailto:hello@heirloomlife.com.au" style="color:#9A9D97;">hello@heirloomlife.com.au</a><br/>
        You're receiving this because you requested the checklist at heirloomlife.com.au. Reply to this email with "unsubscribe" to opt out.
      </p>
      <p style="margin:12px 0 0;color:#9A9D97;font-size:11px;line-height:1.5;">
        This checklist is general information only. Heirloom Life is not a law firm and this is not legal advice.
      </p>
    </div>
  `
  return { subject, html }
}
