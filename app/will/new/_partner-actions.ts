'use server'

import { supabaseAdmin } from '@/src/lib/supabase-server'

export interface ActivePartner {
  id: string
  name: string
  abn: string
  logoUrl: string | null
}

// Active charity partners for the premium picker in StepBeneficiaries.
// Read via service role (charity_partners has no user-facing RLS); only the
// public-safe fields are returned. ABN comes straight from the verified record —
// it is never hardcoded or typed by the customer for a partner gift.
// When onlyId is given (the Will was started via /start?charity), the picker is restricted
// to that single attributed charity — no competitor charities are listed.
export async function listActivePartners(onlyId?: string | null): Promise<ActivePartner[]> {
  let query = supabaseAdmin
    .from('charity_partners')
    .select('id, name, abn, logo_url')
    .eq('active', true)
  if (onlyId) query = query.eq('id', onlyId)
  const { data, error } = await query.order('name')
  if (error) {
    console.error('[listActivePartners] failed', error.message)
    return []
  }
  return (data ?? []).map((p) => ({
    id: p.id as string,
    name: p.name as string,
    abn: p.abn as string,
    logoUrl: (p.logo_url as string | null) ?? null,
  }))
}
