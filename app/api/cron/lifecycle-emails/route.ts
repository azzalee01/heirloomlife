import { NextResponse } from 'next/server'
import { supabaseAdmin } from '@/src/lib/supabase-server'
import { sendWelcomeEmail, sendWillAbandonmentEmail, isVerifiedSender } from '@/src/lib/email'
import { loadWillFormData } from '@/app/will/new/_data'
import { willStepProgress } from '@/app/will/new/_progress'
import { willRequiresSolicitor } from '@/app/will/new/_complexity'
import { unsubscribeUrl } from '@/src/lib/unsubscribe'
import { progressWindow, isDraftAgeEligible } from './_window'

export const runtime = 'nodejs'
export const maxDuration = 60

const APP_URL = (process.env.NEXT_PUBLIC_APP_URL ?? process.env.APP_URL ?? 'http://localhost:3000').replace(/\/$/, '')
const JOB = 'lifecycle-emails'
// The founder welcome stays off until the final copy is set (placeholder guard).
const WELCOME_ENABLED = process.env.LIFECYCLE_WELCOME_ENABLED === 'true'
const SOLICITOR_REVIEW_URL = 'mailto:hello@heirloomlife.com.au?subject=Solicitor%20review%20request'

type Status = 'sent' | 'skipped' | 'dry_run'
interface LogRow { user_id: string; email_type: 'welcome' | 'progress'; variant: string | null; status: Status; reason: string; will_id?: string | null }

const firstNameOf = (name: string | null) => (name ? name.split(' ')[0] : null)
const isPaid = (p: { plan: string | null; plan_status: string | null }) =>
  (p.plan === 'will' || p.plan === 'vault') && p.plan_status === 'active'

async function writeLogs(rows: LogRow[]) {
  if (!rows.length) return
  const { error } = await supabaseAdmin
    .from('email_lifecycle_log')
    .insert(rows.map((r) => ({ ...r, will_id: r.will_id ?? null })))
  if (error) console.error('[lifecycle] log insert failed:', error.message)
}

async function recordRun(r: { eligible: number; sent: number; skipped: number; dryRun: boolean; detail?: unknown }) {
  try {
    await supabaseAdmin.from('cron_runs').insert({
      job: JOB, eligible: r.eligible, sent: r.sent, skipped: r.skipped, dry_run: r.dryRun, detail: r.detail ?? null,
    })
  } catch (e) {
    console.error('[lifecycle] cron_runs insert failed', e)
  }
}

export async function GET(req: Request) {
  if (req.headers.get('authorization') !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  const dryRun = new URL(req.url).searchParams.get('dryRun') === '1'
  const now = Date.now()
  // Fail closed: if the from address isn't a verified heirloomlife.com.au sender
  // (e.g. RESEND_FROM_ADDRESS unset → Resend's test domain), send nothing.
  const senderOk = isVerifiedSender()

  const logs: LogRow[] = []
  let sent = 0
  let skipped = 0

  // ── Step 1: founder welcome — opted-in accounts created in the last 24h, once each. ──
  const welcomeSince = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
  const { data: newProfiles } = await supabaseAdmin
    .from('profiles')
    .select('id, email, full_name')
    .eq('email_opt_out', false)
    .gt('created_at', welcomeSince)

  const welcomeIds = (newProfiles ?? []).map((p) => p.id as string)
  const { data: alreadyWelcomed } = welcomeIds.length
    ? await supabaseAdmin.from('email_lifecycle_log').select('user_id').eq('email_type', 'welcome').eq('status', 'sent').in('user_id', welcomeIds)
    : { data: [] as { user_id: string }[] }
  const welcomedSet = new Set((alreadyWelcomed ?? []).map((r) => r.user_id))
  const welcomeEligible = (newProfiles ?? []).filter((p) => !welcomedSet.has(p.id as string)) as { id: string; email: string | null; full_name: string | null }[]

  for (const p of welcomeEligible) {
    if (!p.email) { logs.push({ user_id: p.id, email_type: 'welcome', variant: null, status: 'skipped', reason: 'no_email' }); skipped++; continue }
    if (!WELCOME_ENABLED) { logs.push({ user_id: p.id, email_type: 'welcome', variant: null, status: 'skipped', reason: 'welcome_disabled' }); skipped++; continue }
    if (!senderOk) { logs.push({ user_id: p.id, email_type: 'welcome', variant: null, status: 'skipped', reason: 'sender_unverified' }); skipped++; continue }
    if (dryRun) {
      console.log(`[lifecycle][dryRun] welcome → ${p.email}`)
      logs.push({ user_id: p.id, email_type: 'welcome', variant: 'standard', status: 'dry_run', reason: 'ok' })
      continue
    }
    await sendWelcomeEmail({ to: p.email, firstName: firstNameOf(p.full_name), finishUrl: `${APP_URL}/will/new`, unsubscribeUrl: unsubscribeUrl(APP_URL, p.id) })
    logs.push({ user_id: p.id, email_type: 'welcome', variant: 'standard', status: 'sent', reason: 'ok' })
    sent++
  }

  // ── Step 2: progress reminder — draft wills last saved 2h–48h ago, opted-in, unpaid, once.
  // Hard upper age limit: never email a draft older than 48h (e.g. one last saved in June).
  const { after, before } = progressWindow(now)
  const { data: draftsRaw } = await supabaseAdmin
    .from('wills')
    .select('id, user_id, updated_at, profiles!wills_user_id_fkey!inner(email, full_name, email_opt_out, plan, plan_status)')
    .eq('status', 'draft')
    .lt('updated_at', before)
    .gt('updated_at', after)
    .eq('profiles.email_opt_out', false)

  type DraftRow = { id: string; user_id: string; updated_at: string; profiles: { email: string | null; full_name: string | null; plan: string | null; plan_status: string | null } }
  const drafts = (draftsRaw ?? []) as unknown as DraftRow[]

  const draftUserIds = drafts.map((d) => d.user_id)
  const { data: alreadyProgressed } = draftUserIds.length
    ? await supabaseAdmin.from('email_lifecycle_log').select('user_id').eq('email_type', 'progress').eq('status', 'sent').in('user_id', draftUserIds)
    : { data: [] as { user_id: string }[] }
  const progressedSet = new Set((alreadyProgressed ?? []).map((r) => r.user_id))

  for (const d of drafts) {
    const prof = d.profiles
    // Belt-and-braces age guard (the query already bounds this): never nudge a draft
    // outside the 2h–48h window.
    if (!isDraftAgeEligible(Date.parse(d.updated_at), now)) { logs.push({ user_id: d.user_id, email_type: 'progress', variant: null, status: 'skipped', reason: 'too_old', will_id: d.id }); skipped++; continue }
    if (progressedSet.has(d.user_id)) { logs.push({ user_id: d.user_id, email_type: 'progress', variant: null, status: 'skipped', reason: 'already_sent', will_id: d.id }); skipped++; continue }
    if (isPaid(prof)) { logs.push({ user_id: d.user_id, email_type: 'progress', variant: null, status: 'skipped', reason: 'paid', will_id: d.id }); skipped++; continue }
    if (!prof.email) { logs.push({ user_id: d.user_id, email_type: 'progress', variant: null, status: 'skipped', reason: 'no_email', will_id: d.id }); skipped++; continue }
    if (!senderOk) { logs.push({ user_id: d.user_id, email_type: 'progress', variant: null, status: 'skipped', reason: 'sender_unverified', will_id: d.id }); skipped++; continue }

    const { formData } = await loadWillFormData(supabaseAdmin, d.user_id, d.id)
    const progress = willStepProgress(formData)
    const requiresSolicitor = willRequiresSolicitor(formData)
    const variant = requiresSolicitor ? 'solicitor_required' : progress.done ? 'ready' : 'standard'
    const finishUrl = `${APP_URL}/will/new?step=${progress.firstIncomplete}`

    if (dryRun) {
      console.log(`[lifecycle][dryRun] progress(${variant}) → ${prof.email} — ${progress.remainingCount} step(s) left`)
      logs.push({ user_id: d.user_id, email_type: 'progress', variant, status: 'dry_run', reason: 'ok', will_id: d.id })
      continue
    }
    await sendWillAbandonmentEmail({
      to: prof.email,
      firstName: firstNameOf(prof.full_name),
      progress,
      finishUrl,
      unsubscribeUrl: unsubscribeUrl(APP_URL, d.user_id),
      requiresSolicitor,
      solicitorReviewUrl: SOLICITOR_REVIEW_URL,
    })
    logs.push({ user_id: d.user_id, email_type: 'progress', variant, status: 'sent', reason: 'ok', will_id: d.id })
    sent++
  }

  await writeLogs(logs)
  const eligible = welcomeEligible.length + drafts.length
  await recordRun({ eligible, sent, skipped, dryRun, detail: { welcomeCandidates: welcomeEligible.length, progressCandidates: drafts.length, welcomeEnabled: WELCOME_ENABLED } })

  return NextResponse.json(dryRun
    ? { dryRun: true, eligible, sent: 0, skipped, logs }
    : { dryRun: false, eligible, sent, skipped })
}
