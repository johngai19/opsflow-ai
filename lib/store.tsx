'use client';
import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { AppState, OpsRequest, AutomationRule, RuleRun, AuditEntry, FollowUpTask } from './types';
import { seedState } from './seed';
import { runRules } from './engine';
import { triageRequest } from './triage';

// ---- Data adapter interface: two implementations, local + supabase ----
export interface DataAdapter {
  name: 'local' | 'supabase';
  load(): Promise<AppState | null>;
  save(state: AppState): Promise<void>;
}

const LS_KEY = 'opsflow-ai-state-v1';

export const localAdapter: DataAdapter = {
  name: 'local',
  async load() {
    try {
      const raw = localStorage.getItem(LS_KEY);
      return raw ? (JSON.parse(raw) as AppState) : null;
    } catch { return null; }
  },
  async save(state) { localStorage.setItem(LS_KEY, JSON.stringify(state)); },
};

// Supabase adapter: used when NEXT_PUBLIC_SUPABASE_URL + ANON_KEY are set.
// Tables: requests, rules, rule_runs, audit_log, tasks (see supabase/migrations).
// Auth: Supabase Auth (email magic link / OAuth); RLS restricts rows to the user's org.
export function supabaseAdapter(): DataAdapter | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  // Lazy import so the local demo never pays for the client.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { createClient } = require('@supabase/supabase-js');
  const sb = createClient(url, key);
  const mapReq = (r: any): OpsRequest => ({
    id: r.id, title: r.title, description: r.description, category: r.category,
    amount: r.amount ?? undefined, requester: r.requester, status: r.status,
    priority: r.priority, assignee: r.assignee, riskFlags: r.risk_flags ?? [],
    triageSummary: r.triage_summary, claudeStatus: r.claude_status ?? 'not-run',
    claudeReply: r.claude_reply, createdAt: r.created_at, updatedAt: r.updated_at,
  });
  return {
    name: 'supabase',
    async load() {
      const [reqs, rules, runs, audit, tasks] = await Promise.all([
        sb.from('requests').select('*').order('created_at', { ascending: false }),
        sb.from('rules').select('*'),
        sb.from('rule_runs').select('*').order('triggered_at', { ascending: false }).limit(200),
        sb.from('audit_log').select('*').order('at', { ascending: false }).limit(200),
        sb.from('tasks').select('*'),
      ]);
      if (reqs.error) throw new Error(reqs.error.message);
      return {
        seeded: (reqs.data?.length ?? 0) > 0,
        requests: (reqs.data ?? []).map(mapReq),
        rules: (rules.data ?? []).map((r: any) => ({ id: r.id, name: r.name, trigger: r.trigger, action: r.action, enabled: r.enabled, createdAt: r.created_at })),
        runs: (runs.data ?? []).map((r: any) => ({ id: r.id, ruleId: r.rule_id, ruleName: r.rule_name, requestId: r.request_id, requestTitle: r.request_title, triggeredAt: r.triggered_at, outcome: r.outcome, applied: r.applied })),
        audit: (audit.data ?? []).map((a: any) => ({ id: a.id, requestId: a.request_id, requestTitle: a.request_title, at: a.at, actor: a.actor, from: a.from_status, to: a.to_status, comment: a.comment })),
        tasks: (tasks.data ?? []).map((t: any) => ({ id: t.id, requestId: t.request_id, title: t.title, done: t.done, createdAt: t.created_at })),
      };
    },
    async save(state) {
      // Upsert each collection; delete-then-insert is avoided — upsert by id.
      const up = async (table: string, rows: any[]) => {
        if (!rows.length) return;
        const { error } = await sb.from(table).upsert(rows);
        if (error) throw new Error(error.message);
      };
      await up('requests', state.requests.map((r) => ({ id: r.id, title: r.title, description: r.description, category: r.category, amount: r.amount ?? null, requester: r.requester, status: r.status, priority: r.priority, assignee: r.assignee, risk_flags: r.riskFlags, triage_summary: r.triageSummary, claude_status: r.claudeStatus, claude_reply: r.claudeReply, created_at: r.createdAt, updated_at: r.updatedAt })));
      await up('rules', state.rules.map((r) => ({ id: r.id, name: r.name, trigger: r.trigger, action: r.action, enabled: r.enabled, created_at: r.createdAt })));
      await up('rule_runs', state.runs.map((r) => ({ id: r.id, rule_id: r.ruleId, rule_name: r.ruleName, request_id: r.requestId, request_title: r.requestTitle, triggered_at: r.triggeredAt, outcome: r.outcome, applied: r.applied })));
      await up('audit_log', state.audit.map((a) => ({ id: a.id, request_id: a.requestId, request_title: a.requestTitle, at: a.at, actor: a.actor, from_status: a.from, to_status: a.to, comment: a.comment })));
      await up('tasks', state.tasks.map((t) => ({ id: t.id, request_id: t.requestId, title: t.title, done: t.done, created_at: t.createdAt })));
    },
  };
}

export function activeAdapter(): DataAdapter {
  return supabaseAdapter() ?? localAdapter;
}

interface Store {
  state: AppState | null;
  adapterName: string;
  claudeConfigured: boolean;
  createRequest(input: { title: string; description: string; category: OpsRequest['category']; amount?: number; requester: string }): OpsRequest;
  triage(id: string): void;
  runClaude(id: string): Promise<void>;
  addRule(rule: Omit<AutomationRule, 'id' | 'createdAt'>): void;
  toggleRule(id: string): void;
  deleteRule(id: string): void;
  runRulesFor(id: string): void;
  setStatus(id: string, status: OpsRequest['status'], comment?: string, actor?: string): void;
  resetDemo(): void;
}

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AppState | null>(null);
  const [adapterName, setAdapterName] = useState('local');
  const [claudeConfigured, setClaudeConfigured] = useState(false);

  useEffect(() => {
    const adapter = activeAdapter();
    setAdapterName(adapter.name);
    adapter.load().then((loaded) => {
      setState(loaded && loaded.seeded ? loaded : seedState());
    }).catch(() => setState(seedState()));
    // Claude availability: in the static demo the user can paste their own key in
    // Settings; it lives only in sessionStorage for this tab and is never saved.
    // In the Docker / `next start` deployment, set ANTHROPIC_API_KEY on the server
    // and use lib/claude.ts runClaudeTriage instead.
    setClaudeConfigured(!!sessionStorage.getItem('opsflow-anthropic-key'));
  }, []);

  useEffect(() => {
    if (state) activeAdapter().save(state).catch(() => {});
  }, [state]);

  const store: Store = useMemo(() => ({
    state, adapterName, claudeConfigured,
    createRequest(input) {
      const id = `REQ-${1000 + Math.floor(Math.random() * 9000)}`;
      const now = new Date().toISOString();
      const req: OpsRequest = { id, ...input, status: 'New', priority: 'Medium', assignee: null, riskFlags: [], triageSummary: null, claudeStatus: 'not-run', claudeReply: null, createdAt: now, updatedAt: now };
      // Rules execute immediately on intake.
      const { effects, runs } = runRules(state?.rules ?? [], req);
      if (effects.status) req.status = effects.status;
      if (effects.assignee) req.assignee = effects.assignee;
      const tasks: FollowUpTask[] = effects.taskTitle ? [{ id: `TASK-${Date.now()}`, requestId: id, title: effects.taskTitle, done: false, createdAt: now }] : [];
      setState((s) => s ? { ...s, requests: [req, ...s.requests], runs: [...runs, ...s.runs], tasks: [...tasks, ...s.tasks] } : s);
      return req;
    },
    triage(id) {
      setState((s) => {
        if (!s) return s;
        const req = s.requests.find((r) => r.id === id);
        if (!req) return s;
        const t = triageRequest(req);
        const updated: OpsRequest = { ...req, category: t.category, priority: t.priority, assignee: t.assignee, riskFlags: t.riskFlags, triageSummary: t.summary, status: req.status === 'New' ? 'Triaged' : req.status, updatedAt: new Date().toISOString() };
        const { effects, runs } = runRules(s.rules, updated);
        if (effects.status) updated.status = effects.status;
        if (effects.assignee) updated.assignee = effects.assignee;
        const tasks: FollowUpTask[] = effects.taskTitle ? [{ id: `TASK-${Date.now()}`, requestId: id, title: effects.taskTitle, done: false, createdAt: new Date().toISOString() }] : [];
        return { ...s, requests: s.requests.map((r) => r.id === id ? updated : r), runs: [...runs, ...s.runs], tasks: [...tasks, ...s.tasks] };
      });
    },
    async runClaude(id) {
      const req = state?.requests.find((r) => r.id === id);
      if (!req) return;
      const setClaude = (status: OpsRequest['claudeStatus'], reply: string | null) =>
        setState((s) => s ? { ...s, requests: s.requests.map((r) => r.id === id ? { ...r, claudeStatus: status, claudeReply: reply } : r) } : s);
      const key = sessionStorage.getItem('opsflow-anthropic-key');
      if (!key) { setClaude('not-configured', null); return; }
      try {
        const { runClaudeTriageBrowser } = await import('./claude');
        const reply = await runClaudeTriageBrowser(key, { id: req.id, title: req.title, description: req.description, category: req.category, amount: req.amount, priority: req.priority, riskFlags: req.riskFlags });
        setClaude('completed', reply);
      } catch (e: any) {
        setClaude('failed', e.message);
      }
    },
    addRule(rule) {
      const r: AutomationRule = { ...rule, id: `RULE-${Date.now()}`, createdAt: new Date().toISOString() };
      setState((s) => s ? { ...s, rules: [...s.rules, r] } : s);
    },
    toggleRule(id) { setState((s) => s ? { ...s, rules: s.rules.map((r) => r.id === id ? { ...r, enabled: !r.enabled } : r) } : s); },
    deleteRule(id) { setState((s) => s ? { ...s, rules: s.rules.filter((r) => r.id !== id) } : s); },
    runRulesFor(id) {
      setState((s) => {
        if (!s) return s;
        const req = s.requests.find((r) => r.id === id);
        if (!req) return s;
        const { effects, runs } = runRules(s.rules, req);
        const updated = { ...req, ...(effects.status ? { status: effects.status } : {}), ...(effects.assignee ? { assignee: effects.assignee } : {}), updatedAt: new Date().toISOString() };
        const tasks: FollowUpTask[] = effects.taskTitle ? [{ id: `TASK-${Date.now()}`, requestId: id, title: effects.taskTitle, done: false, createdAt: new Date().toISOString() }] : [];
        return { ...s, requests: s.requests.map((r) => r.id === id ? updated : r), runs: [...runs, ...s.runs], tasks: [...tasks, ...s.tasks] };
      });
    },
    setStatus(id, status, comment, actor = 'You') {
      setState((s) => {
        if (!s) return s;
        const req = s.requests.find((r) => r.id === id);
        if (!req) return s;
        const entry: AuditEntry = { id: `AUD-${Date.now()}`, requestId: id, requestTitle: req.title, at: new Date().toISOString(), actor, from: req.status, to: status, comment: comment ?? null };
        return { ...s, requests: s.requests.map((r) => r.id === id ? { ...r, status, updatedAt: new Date().toISOString() } : r), audit: [entry, ...s.audit] };
      });
    },
    resetDemo() { const fresh = seedState(); setState(fresh); localStorage.setItem(LS_KEY, JSON.stringify(fresh)); },
  }), [state, adapterName, claudeConfigured]);

  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const s = useContext(Ctx);
  if (!s) throw new Error('useStore must be used inside StoreProvider');
  return s;
}
