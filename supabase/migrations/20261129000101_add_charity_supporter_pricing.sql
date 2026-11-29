-- Charity supporter pricing + private contribution ledger.
-- Applied to Sydney (copbetdvhkreyzvywmmr) as 20261129000101.
--
-- Attribution link on the will (resolved from /start?charity=<code>):
alter table public.wills add column if not exists charity_partner_id uuid references public.charity_partners(id);
grant update (charity_partner_id) on public.wills to authenticated;
comment on column public.wills.charity_partner_id is 'Charity partner the Will was started via (/start?charity). Drives the $99 supporter price + the contribution ledger.';

-- PRIVATE contribution ledger — one row per paid supporter Will. The $10 (or
-- charity_partners.fee_per_referral_cents) Heirloom contribution is internal only:
-- never shown to supporters. Paid out by bank transfer from the monthly view below.
create table if not exists public.charity_contributions (
  id uuid primary key default gen_random_uuid(),
  will_id uuid not null unique references public.wills(id) on delete cascade,
  charity_partner_id uuid not null references public.charity_partners(id),
  amount_cents integer not null,
  status text not null default 'owed' check (status in ('owed','reversed')),
  stripe_session_id text,
  stripe_payment_intent text,
  created_at timestamptz not null default now(),
  reversed_at timestamptz
);
create index if not exists charity_contributions_partner_idx on public.charity_contributions (charity_partner_id);
create index if not exists charity_contributions_pi_idx on public.charity_contributions (stripe_payment_intent);
alter table public.charity_contributions enable row level security;
comment on table public.charity_contributions is 'PRIVATE: per-paid-Will contribution owed to a charity partner. Never surfaced to supporters. Service-role only.';

-- Owed totals per charity per month, for manual bank-transfer payouts.
create or replace view public.charity_contributions_owed_monthly as
select
  cp.id            as charity_partner_id,
  cp.name,
  cp.abn,
  cp.contact_email,
  date_trunc('month', cc.created_at) as month,
  count(*) filter (where cc.status = 'owed')                                   as referrals_owed,
  coalesce(sum(cc.amount_cents) filter (where cc.status = 'owed'), 0)          as owed_cents,
  round(coalesce(sum(cc.amount_cents) filter (where cc.status = 'owed'), 0) / 100.0, 2) as owed_aud
from public.charity_contributions cc
join public.charity_partners cp on cp.id = cc.charity_partner_id
group by cp.id, cp.name, cp.abn, cp.contact_email, date_trunc('month', cc.created_at);

-- Keep the ledger + payout view service-role only (internal financials).
revoke all on public.charity_contributions_owed_monthly from anon, authenticated;
