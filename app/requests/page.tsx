'use client';
import { useState } from 'react';
import { useStore } from '../../lib/store';
import StatusBadge from '../../components/StatusBadge';
import { OpsRequest, RequestCategory } from '../../lib/types';

const CATS: RequestCategory[] = ['IT access', 'Procurement', 'Leave cover', 'Vendor onboarding', 'Other'];

export default function RequestsPage() {
  const { state, createRequest, triage, runClaude, runRulesFor, claudeConfigured } = useStore();
  const [filter, setFilter] = useState('All');
  const [catFilter, setCatFilter] = useState('All');
  const [title, setTitle] = useState('');
  const [desc, setDesc] = useState('');
  const [cat, setCat] = useState<RequestCategory>('Procurement');
  const [amount, setAmount] = useState('');
  const [requester, setRequester] = useState('You');
  const [notice, setNotice] = useState('');
  const [openId, setOpenId] = useState<string | null>(null);

  if (!state) return <p>Loading…</p>;
  const list = state.requests.filter((r) => (filter === 'All' || r.status === filter) && (catFilter === 'All' || r.category === catFilter));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const req = createRequest({ title: title.trim(), description: desc.trim(), category: cat, amount: amount ? Number(amount) : undefined, requester: requester.trim() || 'You' });
    setNotice(`Created ${req.id} — status: ${req.status}${req.assignee ? `, assigned to ${req.assignee}` : ''}. Rules ran on intake; see the run log on the Rules page.`);
    setTitle(''); setDesc(''); setAmount('');
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Requests</h1>
      {notice && <div className="card bg-emerald-50 border-emerald-200 text-sm">{notice}</div>}
      <form onSubmit={submit} className="card space-y-3">
        <h2 className="font-semibold">New request</h2>
        <div className="grid md:grid-cols-2 gap-3">
          <div><label className="label">Title</label><input className="input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Laptop for new hire" required /></div>
          <div><label className="label">Requester</label><input className="input" value={requester} onChange={(e) => setRequester(e.target.value)} /></div>
          <div><label className="label">Category</label><select className="input" value={cat} onChange={(e) => setCat(e.target.value as RequestCategory)}>{CATS.map((c) => <option key={c}>{c}</option>)}</select></div>
          <div><label className="label">Amount (USD, optional)</label><input className="input" type="number" min="0" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="e.g. 1200" /></div>
          <div className="md:col-span-2"><label className="label">Description</label><textarea className="input" rows={2} value={desc} onChange={(e) => setDesc(e.target.value)} /></div>
        </div>
        <button className="btn" type="submit">Create request &amp; run rules</button>
      </form>
      <div className="flex gap-2 flex-wrap items-center">
        <span className="text-sm text-slate-500">Status:</span>
        {['All', 'New', 'Triaged', 'In Review', 'Approved', 'Done', 'Rejected'].map((s) => (
          <button key={s} onClick={() => setFilter(s)} className={filter === s ? 'btn' : 'btn-secondary'}>{s}</button>
        ))}
        <span className="text-sm text-slate-500 ml-2">Category:</span>
        {['All', ...CATS].map((c) => (
          <button key={c} onClick={() => setCatFilter(c)} className={catFilter === c ? 'btn' : 'btn-secondary'}>{c}</button>
        ))}
      </div>
      <div className="space-y-3">
        {list.map((r: OpsRequest) => (
          <div key={r.id} className="card">
            <div className="flex flex-wrap gap-2 items-center">
              <b>{r.id}</b><span className="font-medium">{r.title}</span>
              <StatusBadge value={r.status} /><StatusBadge value={r.priority} />
              <span className="text-xs text-slate-500 ml-auto">{r.category} · {r.requester} · {new Date(r.createdAt).toLocaleDateString()}{r.amount ? ` · $${r.amount.toLocaleString()}` : ''}</span>
            </div>
            <p className="text-sm text-slate-600 mt-1">{r.description}</p>
            <div className="text-sm mt-1">Assignee: <b>{r.assignee ?? '—'}</b>{r.riskFlags.length > 0 && <> · Risk: {r.riskFlags.join(', ')}</>}</div>
            {r.triageSummary && <p className="text-sm mt-2 bg-violet-50 border border-violet-100 rounded p-2"><b>Rules triage:</b> {r.triageSummary}</p>}
            <div className="text-sm mt-2">
              <b>Claude step:</b> {r.claudeStatus === 'not-configured' ? <span className="text-amber-700 font-medium">not configured — add your API key in Settings to enable</span> : r.claudeStatus === 'not-run' ? 'not run yet' : r.claudeStatus === 'completed' ? 'completed' : `failed: ${r.claudeReply ?? ''}`}
              {r.claudeReply && r.claudeStatus === 'completed' && <div className="bg-sky-50 border border-sky-100 rounded p-2 mt-1 whitespace-pre-wrap">{r.claudeReply}</div>}
            </div>
            <div className="flex gap-2 mt-3 flex-wrap">
              <button className="btn-secondary" onClick={() => triage(r.id)}>Run AI triage</button>
              <button className="btn-secondary" onClick={() => runClaude(r.id)} disabled={!claudeConfigured && r.claudeStatus === 'not-configured'} title={claudeConfigured ? 'Run the Claude triage step' : 'Add your API key in Settings first'}>Run Claude step</button>
              <button className="btn-secondary" onClick={() => runRulesFor(r.id)}>Re-run rules</button>
              <button className="btn-secondary" onClick={() => setOpenId(openId === r.id ? null : r.id)}>{openId === r.id ? 'Hide history' : 'History'}</button>
            </div>
            {openId === r.id && (
              <div className="mt-3 text-sm">
                <b>Audit trail</b>
                {state.audit.filter((a) => a.requestId === r.id).map((a) => (
                  <div key={a.id} className="py-1 border-b border-slate-100">{new Date(a.at).toLocaleString()} — {a.actor}: {a.from} → {a.to}{a.comment ? ` — “${a.comment}”` : ''}</div>
                )) || <p className="text-slate-500">No changes yet.</p>}
                <b className="block mt-2">Rule runs</b>
                {state.runs.filter((x) => x.requestId === r.id).map((x) => (
                  <div key={x.id} className="py-1 border-b border-slate-100">{new Date(x.triggeredAt).toLocaleString()} — {x.ruleName}: {x.outcome}</div>
                ))}
                {state.tasks.filter((t) => t.requestId === r.id).map((t) => (
                  <div key={t.id} className="py-1">☐ Follow-up task: {t.title}</div>
                ))}
              </div>
            )}
          </div>
        ))}
        {list.length === 0 && <p className="text-slate-500">No requests match this filter.</p>}
      </div>
    </div>
  );
}
