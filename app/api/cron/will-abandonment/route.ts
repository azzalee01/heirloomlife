import { NextResponse } from 'next/server'
import { supabaseAdmin } from '@/src/lib/supabase-server'
import { sendWillAbandonmentEmail } from '@/src/lib/email'
import { loadWillFormData } from '@/app/will/new/_data'
import { willStepProgress } from '@/app/will/new/_progress'
import { unsubscribeUrl } from '@/src/lib/unsubscribe'

export const runtime = 'nodejs'
export const maxDuration = 60

const APP_URL = (process.env.NEXT_PUBLIC_APP_URL ?? process.env.APP_URL ?? 'http://localhost:3000').replace(/\/$/, '')
const JOB = 'will-abandonment'

// One audit row per run so every run is checkable (when, eligible, sent, skipped, dryRun).
async function recordRun(r: { eligible: number; sent: number; skipped: number; dryRun: boolean; detail?: unknown }) {
  try {
    await supabaseAdmin.from('cron_runs').insert({
      job: JOB,
      eligible: r.eligible,
      sent: r.sent,
      skipped: r.skipped,
      dry_run: r.dryRun,
      detail: r.detail ?? null,
    })
  } catch (e) {
    console.error('[will-abandonment] failed to write cron_runs row', e)
  }
}

export async function GET(req: Request) {
  const authHeader = req.headers.get('authorization')
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  // ?dryRun=1 — log who WOULD be emailed, send nothing, mark nobody.
  const dryRun = new URL(req.url).searchParams.get('dryRun') === '1'

  // Draft wills untouched for 3–7 days, whose owner is opted in and hasn't been emailed yet.
  const threeDaysAgo = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString()
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()

  const { data: rows, error } = await supabaseAdmin
    .from('wills')
    // Disambiguate the embed: wills has two FKs to profiles (user_id + solicitor_id).
    .select('id, user_id, updated_at, profiles!wills_user_id_fkey!inner(abandonment_email_sent_at, email_opt_out)')
    .eq('status', 'draft')
    .lt('updated_at', threeDaysAgo)
    .gt('updated_at', sevenDaysAgo)
    .is('profiles.abandonment_email_sent_at', null)
    .eq('profiles.email_opt_out', false)

  if (error) {
    console.error('Abandonment cron query error:', error)
    await recordRun({ eligible: 0, sent: 0, skipped: 0, dryRun, detail: { error: error.message } })
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  const eligible = rows?.length ?? 0
  if (eligible === 0) {
    await recordRun({ eligible: 0, sent: 0, skipped: 0, dryRun })
    return NextResponse.json({ dryRun, eligible: 0, sent: 0, skipped: 0 })
  }

  const { data: users } = await supabaseAdmin.auth.admin.listUsers()
  const userMap = new Map(
    (users?.users ?? []).map((u) => [u.id, { email: u.email ?? '', name: (u.user_metadata?.full_name as string | null) ?? null }]),
  )

  let sent = 0
  let skipped = 0
  const sentIds: string[] = []
  const recipients: { userId: string; remaining: number }[] = []

  for (const row of rows as Array<{ id: string; user_id: string }>) {
    const user = userMap.get(row.user_id)
    if (!user?.email) {
      skipped++
      continue
    }

    const { formData } = await loadWillFormData(supabaseAdmin, row.user_id, row.id)
    const progress = willStepProgress(formData)
    const firstName = user.name ? user.name.split(' ')[0] : null
    const finishUrl = `${APP_URL}/will/new?step=${progress.firstIncomplete}`

    if (dryRun) {
      console.log(`[will-abandonment][dryRun] would email ${user.email} (user ${row.user_id}) — ${progress.remainingCount} step(s) left`)
      recipients.push({ userId: row.user_id, remaining: progress.remainingCount })
      continue
    }

    await sendWillAbandonmentEmail({
      to: user.email,
      firstName,
      progress,
      finishUrl,
      unsubscribeUrl: unsubscribeUrl(APP_URL, row.user_id),
    })
    sentIds.push(row.user_id)
    sent++
  }

  if (!dryRun && sentIds.length > 0) {
    await supabaseAdmin
      .from('profiles')
      .update({ abandonment_email_sent_at: new Date().toISOString() })
      .in('id', sentIds)
  }

  if (dryRun) {
    await recordRun({ eligible, sent: 0, skipped, dryRun: true, detail: { wouldSend: recipients.length, recipients } })
    return NextResponse.json({ dryRun: true, eligible, wouldSend: recipients.length, skipped, recipients })
  }

  await recordRun({ eligible, sent, skipped, dryRun: false })
  return NextResponse.json({ dryRun: false, eligible, sent, skipped })
}
