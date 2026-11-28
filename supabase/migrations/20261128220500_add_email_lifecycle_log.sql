-- Per-recipient lifecycle email log: one row for every send AND every skip, with the
-- reason, so the sequence is auditable and de-dupable (a user is "welcomed"/"nudged"
-- once). Written by the cron via the service role; RLS on with no policy (service-role
-- only; admin tooling uses supabaseAdmin). Applied to Sydney as 20261128220500.
create table if not exists public.email_lifecycle_log (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  email_type text not null,   -- 'welcome' | 'progress'
  variant text,               -- 'standard' | 'ready' | 'solicitor_required'
  status text not null,       -- 'sent' | 'skipped' | 'dry_run'
  reason text,                -- 'ok' | 'already_sent' | 'opted_out' | 'paid' | 'no_email' | 'welcome_disabled' | ...
  will_id uuid,
  created_at timestamptz not null default now()
);

create index if not exists email_lifecycle_log_user_type_status_idx
  on public.email_lifecycle_log (user_id, email_type, status);
create index if not exists email_lifecycle_log_created_at_idx
  on public.email_lifecycle_log (created_at desc);

alter table public.email_lifecycle_log enable row level security;

comment on table public.email_lifecycle_log is 'Per-recipient lifecycle email audit + de-dup (welcome/progress; sent/skipped with reason). Service-role only.';
