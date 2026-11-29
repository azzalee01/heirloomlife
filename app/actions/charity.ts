'use server'

import { cookies } from 'next/headers'
import { supabaseAdmin } from '@/src/lib/supabase-server'
import { isCharityAttributable } from '@/src/lib/charity'

const CHARITY_COOKIE = 'hl_charity'

/**
 * Resolve a /start?charity=<referral_code>. If the code belongs to an active charity
 * partner inside its pilot window and under its cap, store the partner id in an httpOnly
 * cookie (persisted onto the Will when it's created) and return the charity name for a
 * neutral confirmation. Unknown / inactive / expired / over-cap codes return null — the
 * caller silently falls back to the normal flow with no error.
 */
export async function storeCharityReferral(code: string): Promise<{ id: string; name: string } | null> {
  const referral = code.trim()
  if (!referral) return null

  const { data: partner, error } = await supabaseAdmin
    .from('charity_partners')
    .select('id, name, active, pilot_starts_at, pilot_ends_at, pilot_cap, fee_per_referral_cents')
    .ilike('referral_code', referral)
    .maybeSingle()
  if (error || !partner) return null

  // Cap is measured against non-reversed contributions already booked for this charity.
  const { count } = await supabaseAdmin
    .from('charity_contributions')
    .select('id', { count: 'exact', head: true })
    .eq('charity_partner_id', partner.id as string)
    .neq('status', 'reversed')

  if (!isCharityAttributable(partner, Date.now(), count ?? 0)) return null

  const store = await cookies()
  store.set(CHARITY_COOKIE, partner.id as string, {
    path: '/', httpOnly: true, sameSite: 'lax', secure: true, maxAge: 60 * 60 * 24 * 60,
  })
  return { id: partner.id as string, name: partner.name as string }
}

export async function getCharityCookie(): Promise<string | null> {
  const store = await cookies()
  return store.get(CHARITY_COOKIE)?.value ?? null
}

export async function clearCharityCookie(): Promise<void> {
  const store = await cookies()
  store.delete(CHARITY_COOKIE)
}
