-- Per-run audit log for scheduled jobs (will-abandonment and future crons), so each run
-- is checkable: when it ran, how many were eligible, sent, skipped, and whether it was a
-- dry run. Written by the cron via the service role; RLS on with no policy, so it is only
-- readable/writable by the service role (admin tooling uses supabaseAdmin).
-- Applied to Sydney (copbetdvhkreyzvywmmr) as 20261128214353.
create table if not exists public.cron_runs (
  id uuid primary key default gen_random_uuid(),
  job text not null,
  ran_at timestamptz not null default now(),
  eligible integer not null default 0,
  sent integer not null default 0,
  skipped integer not null default 0,
  dry_run boolean not null default false,
  detail jsonb,
  created_at timestamptz not null default now()
);

create index if not exists cron_runs_job_ran_at_idx on public.cron_runs (job, ran_at desc);

alter table public.cron_runs enable row level security;

comment on table public.cron_runs is 'Per-run audit log for scheduled jobs (eligible/sent/skipped/dry_run). Service-role only.';
