'use client';
import { useState } from 'react';
import { useStore } from '../../lib/store';
import StatusBadge from '../../components/StatusBadge';

export default function ApprovalsPage() {
  const { state, setStatus } = useStore();
  const [comments, setComments] = useState<Record<string, string>>({});
  if (!state) return <p>Loading…</p>;
  const queue = state.requests.filter((r) => r.status === 'In Review' || r.status === 'Triaged');
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Approval queue ({queue.length} pending)</h1>
      {queue.length === 0 && <p className="text-slate-500">Nothing waiting for approval.</p>}
      {queue.map((r) => (
        <div key={r.id} className="card">
          <div className="flex flex-wrap gap-2 items-center"><b>{r.id}</b><span className="font-medium">{r.title}</span><StatusBadge value={r.status} /><StatusBadge value={r.priority} /><span className="text-xs text-slate-500 ml-auto">{r.category} · {r.requester}{r.amount ? ` · $${r.amount.toLocaleString()}` : ''}</span></div>
          <p className="text-sm text-slate-600 mt-1">{r.description}</p>
          {r.triageSummary && <p className="text-sm mt-1 bg-violet-50 rounded p-2">{r.triageSummary}</p>}
          <div className="flex gap-2 mt-3 flex-wrap">
            <input className="input flex-1 min-w-[200px]" placeholder="Comment (optional)" value={comments[r.id] ?? ''} onChange={(e) => setComments({ ...comments, [r.id]: e.target.value })} />
            <button className="btn" onClick={() => setStatus(r.id, 'Approved', comments[r.id] || undefined)}>Approve</button>
            <button className="btn-secondary" onClick={() => setStatus(r.id, 'Rejected', comments[r.id] || undefined)}>Reject</button>
            <button className="btn-secondary" onClick={() => setStatus(r.id, 'Done', comments[r.id] || undefined)}>Mark done</button>
          </div>
        </div>
      ))}
      <div className="card">
        <h2 className="font-semibold mb-2">Audit trail — every state change ({state.audit.length})</h2>
        {state.audit.map((a) => (
          <div key={a.id} className="text-sm py-2 border-b border-slate-100">
            {new Date(a.at).toLocaleString()} — <b>{a.actor}</b>: {a.requestId} ({a.requestTitle}) — {a.from} → <b>{a.to}</b>{a.comment ? ` — “${a.comment}”` : ''}
          </div>
        ))}
      </div>
    </div>
  );
}
