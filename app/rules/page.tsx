'use client';
import { useState } from 'react';
import { useStore } from '../../lib/store';
import { describeTrigger, describeAction } from '../../lib/engine';
import { AutomationRule, RuleTrigger, RuleAction, RequestCategory, Priority, RequestStatus } from '../../lib/types';

const TRIGGERS: { kind: RuleTrigger['kind']; label: string; options?: string[] }[] = [
  { kind: 'amount-over', label: 'Request amount over $' },
  { kind: 'category-is', label: 'Category =', options: ['IT access', 'Procurement', 'Leave cover', 'Vendor onboarding', 'Other'] },
  { kind: 'priority-is', label: 'Priority =', options: ['Low', 'Medium', 'High', 'Urgent'] },
  { kind: 'status-is', label: 'Status =', options: ['New', 'Triaged', 'In Review', 'Approved', 'Done'] },
];
const ACTIONS: { kind: RuleAction['kind']; label: string; options?: string[] }[] = [
  { kind: 'require-approval', label: 'Require approval (move to In Review)' },
  { kind: 'auto-assign', label: 'Auto-assign to', options: ['IT Ops', 'Ops Lead', 'Facilities'] },
  { kind: 'send-notification', label: 'Send notification to', options: ['#it-ops channel', '#ops channel', 'finance@company.example'] },
  { kind: 'create-follow-up-task', label: 'Create follow-up task', options: ['Verify documents on file', 'Confirm delivery date', 'Schedule security review'] },
];

export default function RulesPage() {
  const { state, addRule, toggleRule, deleteRule, runRulesFor } = useStore();
  const [name, setName] = useState('');
  const [trigKind, setTrigKind] = useState<RuleTrigger['kind']>('amount-over');
  const [trigVal, setTrigVal] = useState('500');
  const [actKind, setActKind] = useState<RuleAction['kind']>('require-approval');
  const [actVal, setActVal] = useState('IT Ops');
  const [runTarget, setRunTarget] = useState('');
  const [notice, setNotice] = useState('');

  if (!state) return <p>Loading…</p>;
  const trigDef = TRIGGERS.find((t) => t.kind === trigKind)!;
  const actDef = ACTIONS.find((a) => a.kind === actKind)!;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    let trigger: RuleTrigger;
    if (trigKind === 'amount-over') trigger = { kind: 'amount-over', value: Number(trigVal) || 0 };
    else if (trigKind === 'category-is') trigger = { kind: 'category-is', value: trigVal as RequestCategory };
    else if (trigKind === 'priority-is') trigger = { kind: 'priority-is', value: trigVal as Priority };
    else trigger = { kind: 'status-is', value: trigVal as RequestStatus };
    let action: RuleAction;
    if (actKind === 'require-approval') action = { kind: 'require-approval' };
    else if (actKind === 'auto-assign') action = { kind: 'auto-assign', value: actVal };
    else if (actKind === 'send-notification') action = { kind: 'send-notification', value: actVal };
    else action = { kind: 'create-follow-up-task', value: actVal };
    addRule({ name: name.trim() || `Rule: ${describeTrigger({ trigger } as AutomationRule)}`, trigger, action, enabled: true });
    setNotice('Rule created and enabled. It runs on every new request and on “Re-run rules”.');
    setName('');
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Automation rules</h1>
      <p className="text-sm text-slate-600">Rules execute against every request on intake and on manual re-run. Each execution is written to the run log below with a timestamp, the inputs and the outcome.</p>
      {notice && <div className="card bg-emerald-50 border-emerald-200 text-sm">{notice}</div>}
      <form onSubmit={submit} className="card space-y-3">
        <h2 className="font-semibold">New rule</h2>
        <div><label className="label">Rule name</label><input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. High-value purchases need approval" /></div>
        <div className="grid md:grid-cols-2 gap-3">
          <div>
            <label className="label">Trigger — when</label>
            <select className="input" value={trigKind} onChange={(e) => { setTrigKind(e.target.value as RuleTrigger['kind']); const d = TRIGGERS.find((t) => t.kind === e.target.value)!; setTrigVal(d.options ? d.options[0] : '500'); }}>
              {TRIGGERS.map((t) => <option key={t.kind} value={t.kind}>{t.label}</option>)}
            </select>
            {trigDef.options
              ? <select className="input mt-2" value={trigVal} onChange={(e) => setTrigVal(e.target.value)}>{trigDef.options.map((o) => <option key={o}>{o}</option>)}</select>
              : <input className="input mt-2" type="number" value={trigVal} onChange={(e) => setTrigVal(e.target.value)} />}
          </div>
          <div>
            <label className="label">Action — then</label>
            <select className="input" value={actKind} onChange={(e) => { setActKind(e.target.value as RuleAction['kind']); const d = ACTIONS.find((a) => a.kind === e.target.value)!; if (d.options) setActVal(d.options[0]); }}>
              {ACTIONS.map((a) => <option key={a.kind} value={a.kind}>{a.label}</option>)}
            </select>
            {actDef.options && <select className="input mt-2" value={actVal} onChange={(e) => setActVal(e.target.value)}>{actDef.options.map((o) => <option key={o}>{o}</option>)}</select>}
          </div>
        </div>
        <button className="btn" type="submit">Create rule</button>
      </form>
      <div className="space-y-3">
        {state.rules.map((r) => (
          <div key={r.id} className="card flex flex-wrap items-center gap-3">
            <div className="flex-1 min-w-[200px]">
              <b>{r.name}</b> <span className={`badge ${r.enabled ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'}`}>{r.enabled ? 'Enabled' : 'Disabled'}</span>
              <div className="text-sm text-slate-600">IF {describeTrigger(r)} → {describeAction(r)}</div>
            </div>
            <button className="btn-secondary" onClick={() => toggleRule(r.id)}>{r.enabled ? 'Disable' : 'Enable'}</button>
            <button className="btn-secondary" onClick={() => deleteRule(r.id)}>Delete</button>
          </div>
        ))}
      </div>
      <div className="card">
        <h2 className="font-semibold mb-2">Run rules against an existing request</h2>
        <div className="flex gap-2">
          <select className="input" value={runTarget} onChange={(e) => setRunTarget(e.target.value)}>
            <option value="">Select a request…</option>
            {state.requests.map((r) => <option key={r.id} value={r.id}>{r.id} — {r.title}</option>)}
          </select>
          <button className="btn" disabled={!runTarget} onClick={() => { runRulesFor(runTarget); setNotice(`Rules executed against ${runTarget}; see the run log below.`); }}>Run now</button>
        </div>
      </div>
      <div className="card">
        <h2 className="font-semibold mb-2">Run history ({state.runs.length})</h2>
        {state.runs.length === 0 ? <p className="text-sm text-slate-500">No runs yet.</p> :
          state.runs.slice(0, 30).map((run) => (
            <div key={run.id} className="text-sm py-2 border-b border-slate-100">
              <span className={run.applied ? 'text-emerald-700 font-semibold' : 'text-slate-500'}>{run.applied ? 'FIRED' : 'checked'}</span> · {new Date(run.triggeredAt).toLocaleString()} · <b>{run.ruleName}</b> on {run.requestId} ({run.requestTitle}) — {run.outcome}
            </div>
          ))}
      </div>
    </div>
  );
}
