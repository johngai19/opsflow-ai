# OpsFlow AI — Internal Operations Console

A portfolio case study: a working internal-ops console for a small company, built
to show product-minded development — intake, AI triage, a real automation-rules
engine, approvals with a full audit trail, and a dashboard — in one deployable app.

**What it does**

- **Request intake** — create, list and filter internal requests (IT access,
  procurement, leave cover, vendor onboarding) through a status pipeline:
  New → Triaged → In Review → Approved / Done (or Rejected).
- **AI triage** — every request gets a deterministic rules-engine triage
  (category, priority, suggested assignee, risk flags) that always works.
  On top of that, a real Claude integration module (`lib/claude.ts`) calls the
  Anthropic API with MCP-style tool definitions (`lookup_policy`, `draft_reply`,
  `create_task`). It runs only when a key is configured. **No fake AI output:**
  without a key the Claude step shows "not configured" and is skipped — never
  invented text.
- **Automation rules** — create rules ("amount over $500" → "require approval",
  "category = procurement" → "auto-assign", etc.). Rules execute on intake and
  on manual re-run, and every execution is written to a run log with timestamp,
  inputs and outcome. Rules can be enabled/disabled and deleted; run history
  is viewable on the Rules page.
- **Approvals** — approval queue with approve / reject / mark-done + comment,
  and an audit trail recording every state change (who, when, from → to, comment).
- **Dashboard** — counts by status and category, automation runs in the last
  7 days, pending approvals.

**Who it is for** — a small company's ops lead / office manager, or any team
that currently runs internal requests over chat and email and wants one place
with triage, rules and an audit trail.

**Stack** — Next.js 14 (App Router, TypeScript) + Tailwind CSS. No backend
server is required for the demo.

**Architecture**

- `lib/types.ts` — shared domain model (requests, rules, runs, audit, tasks).
- `lib/store.tsx` — React state + a **data adapter interface** with two
  implementations: `local` (browser localStorage, the default — the demo works
  with zero config) and `supabase` (Supabase JS client, Auth + Postgres, used
  automatically when `NEXT_PUBLIC_SUPABASE_URL` and
  `NEXT_PUBLIC_SUPABASE_ANON_KEY` are set).
- `lib/engine.ts` — the automation-rules engine: trigger matching, action
  application, and per-run log entries.
- `lib/triage.ts` — deterministic rules-based triage (keywords, amount
  thresholds, security/external-party flags).
- `lib/claude.ts` — real Anthropic API client + MCP-style tool definitions.
  Server variant (`runClaudeTriage`, uses `ANTHROPIC_API_KEY`) for a
  self-hosted deployment; browser variant (`runClaudeTriageBrowser`) for the
  static demo, where the user pastes their own key in Settings (kept only in
  sessionStorage for that tab, never persisted).
- `supabase/migrations/001_init.sql` — tables for requests, rules, rule_runs,
  audit_log and tasks, with RLS policies (authenticated users).

**How to run locally**

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # static export → out/
npx serve -s out -l 3000   # serve the export
```

**How to point it at Supabase**

1. Create a Supabase project, run `supabase/migrations/001_init.sql` in the
   SQL editor, and enable Auth (email sign-in).
2. Copy `.env.example` to `.env.local` and set `NEXT_PUBLIC_SUPABASE_URL` and
   `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
3. Rebuild. The same UI now reads/writes Postgres through the Supabase adapter.

**Honest notes**

- The public demo runs on the **local adapter** — data lives in your browser
  only, and is clearly labelled "Sample data" in the UI. All seeded requests,
  names and amounts are invented sample data; there are no real client names,
  employers, testimonials or claims of real users.
- The Claude step needs a key. In the static demo, add yours in Settings
  (session only). In a server deployment, set `ANTHROPIC_API_KEY` and use
  `lib/claude.ts`.
- The Dockerfile serves the static export with `serve`; for a full server
  deployment (`next start` with API routes), remove `output: 'export'` from
  `next.config.js`.
