'use client';
import Link from 'next/link';
import { useStore } from '../lib/store';
import StatusBadge from '../components/StatusBadge';

export default function Dashboard() {
  const { state, adapterName } = useStore();
  if (!state) return <p>Loading…</p>;
  const byStatus: Record<string, number> = {};
  const byCat: Record<string, number> = {};
  state.requests.forEach((r) => { byStatus[r.status] = (byStatus[r.status] ?? 0) + 1; byCat[r.category] = (byCat[r.category] ?? 0) + 1; });
  const weekAgo = Date.now() - 7 * 86400000;
  const recentRuns = state.runs.filter((r) => new Date(r.triggeredAt).getTime() >= weekAgo);
  const pending = state.requests.filter((r) => r.status === 'In Review' || r.status === 'Triaged');
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3 flex-wrap">
        <h1 className="text-2xl font-bold">Operations dashboard</h1>
        <span className="text-xs bg-slate-200 rounded-full px-2 py-1">Adapter: {adapterName}</span>
        <Link href="/requests" className="btn ml-auto">+ New request</Link>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {['New', 'Triaged', 'In Review', 'Approved', 'Done'].map((s) => (
          <div key={s} className="card text-center"><div className="text-3xl font-bold">{byStatus[s] ?? 0}</div><div className="text-sm text-slate-500">{s}</div></div>
        ))}
      </div>
      <div className="grid md:grid-cols-3 gap-4">
        <div className="card">
          <h2 className="font-semibold mb-2">By category</h2>
          {Object.entries(byCat).map(([c, n]) => (<div key={c} className="flex justify-between text-sm py-1 border-b border-slate-100"><span>{c}</span><b>{n}</b></div>))}
        </div>
        <div className="card">
          <h2 className="font-semibold mb-2">Automation runs — last 7 days ({recentRuns.length})</h2>
          {recentRuns.length === 0 ? <p className="text-sm text-slate-500">No runs yet. Create a request or run rules from the Requests page.</p> :
            recentRuns.slice(0, 5).map((r) => (<div key={r.id} className="text-sm py-1 border-b border-slate-100"><b>{r.ruleName}</b> → {r.requestTitle}<div className="text-xs text-slate-500">{new Date(r.triggeredAt).toLocaleString()} — {r.outcome}</div></div>))}
        </div>
        <div className="card">
          <h2 className="font-semibold mb-2">Pending approvals ({pending.length})</h2>
          {pending.length === 0 ? <p className="text-sm text-slate-500">Nothing pending.</p> :
            pending.slice(0, 5).map((r) => (<div key={r.id} className="flex justify-between items-center text-sm py-1 border-b border-slate-100"><Link href="/approvals" className="hover:underline">{r.title}</Link><StatusBadge value={r.status} /></div>))}
          <Link href="/approvals" className="text-sm text-sky-700 hover:underline">Open approval queue →</Link>
        </div>
      </div>
      <div className="card">
        <h2 className="font-semibold mb-2">How this demo works</h2>
        <ol className="list-decimal ml-5 text-sm space-y-1 text-slate-700">
          <li>Create a request — automation rules run immediately on intake and are logged.</li>
          <li>Run AI triage — a deterministic rules engine classifies it; the Claude step runs only if you add your own API key in Settings, otherwise it shows “not configured”.</li>
          <li>Approve or reject from the Approvals queue — every state change is written to the audit trail.</li>
        </ol>
      </div>
    </div>
  );
}
