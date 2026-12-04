-- OpsFlow AI — initial schema (Postgres + RLS)
-- Run in the Supabase SQL editor, or: supabase db push

create table if not exists public.requests (
  id text primary key,
  title text not null,
  description text not null default '',
  category text not null check (category in ('IT access','Procurement','Leave cover','Vendor onboarding','Other')),
  amount numeric,
  requester text not null,
  status text not null default 'New' check (status in ('New','Triaged','In Review','Approved','Done','Rejected')),
  priority text not null default 'Medium' check (priority in ('Low','Medium','High','Urgent')),
  assignee text,
  risk_flags text[] not null default '{}',
  triage_summary text,
  claude_status text not null default 'not-run' check (claude_status in ('not-run','not-configured','completed','failed')),
  claude_reply text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.rules (
  id text primary key,
  name text not null,
  trigger jsonb not null,
  action jsonb not null,
  enabled boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.rule_runs (
  id text primary key,
  rule_id text not null references public.rules(id) on delete cascade,
  rule_name text not null,
  request_id text not null references public.requests(id) on delete cascade,
  request_title text not null,
  triggered_at timestamptz not null default now(),
  outcome text not null,
  applied boolean not null default false
);

create table if not exists public.audit_log (
  id text primary key,
  request_id text not null references public.requests(id) on delete cascade,
  request_title text not null,
  at timestamptz not null default now(),
  actor text not null,
  from_status text not null,
  to_status text not null,
  comment text
);

create table if not exists public.tasks (
  id text primary key,
  request_id text not null references public.requests(id) on delete cascade,
  title text not null,
  done boolean not null default false,
  created_at timestamptz not null default now()
);

-- Row Level Security: authenticated users of the workspace can read/write.
-- Tighten per-org by adding an org_id column and matching auth.jwt() claims.
alter table public.requests enable row level security;
alter table public.rules enable row level security;
alter table public.rule_runs enable row level security;
alter table public.audit_log enable row level security;
alter table public.tasks enable row level security;

create policy "authenticated read" on public.requests for select to authenticated using (true);
create policy "authenticated write" on public.requests for all to authenticated using (true) with check (true);
create policy "authenticated read" on public.rules for select to authenticated using (true);
create policy "authenticated write" on public.rules for all to authenticated using (true) with check (true);
create policy "authenticated read" on public.rule_runs for select to authenticated using (true);
create policy "authenticated write" on public.rule_runs for all to authenticated using (true) with check (true);
create policy "authenticated read" on public.audit_log for select to authenticated using (true);
create policy "authenticated write" on public.audit_log for all to authenticated using (true) with check (true);
create policy "authenticated read" on public.tasks for select to authenticated using (true);
create policy "authenticated write" on public.tasks for all to authenticated using (true) with check (true);

create index if not exists idx_requests_status on public.requests(status);
create index if not exists idx_rule_runs_triggered on public.rule_runs(triggered_at desc);
create index if not exists idx_audit_request on public.audit_log(request_id, at desc);
