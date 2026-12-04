'use client';
import { useEffect, useState } from 'react';
import { useStore } from '../../lib/store';

export default function SettingsPage() {
  const { adapterName, claudeConfigured, resetDemo } = useStore();
  const [key, setKey] = useState('');
  const [saved, setSaved] = useState(false);
  useEffect(() => { setSaved(!!sessionStorage.getItem('opsflow-anthropic-key')); }, []);
  const saveKey = () => {
    if (key.trim()) { sessionStorage.setItem('opsflow-anthropic-key', key.trim()); setSaved(true); setKey(''); }
  };
  const clearKey = () => { sessionStorage.removeItem('opsflow-anthropic-key'); setSaved(false); };
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Settings</h1>
      <div className="card space-y-2">
        <h2 className="font-semibold">Data adapter</h2>
        <p className="text-sm">Active adapter: <b>{adapterName}</b></p>
        <p className="text-sm text-slate-600">
          <b>local</b> (default): data lives in your browser&apos;s localStorage — the demo works with zero configuration.
          <b> supabase</b>: set <code>NEXT_PUBLIC_SUPABASE_URL</code> and <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code>, run the SQL in <code>supabase/migrations/</code>, and the same UI reads/writes Postgres with Supabase Auth + RLS. Rebuild after setting the variables.
        </p>
      </div>
      <div className="card space-y-2">
        <h2 className="font-semibold">Claude triage step</h2>
        <p className="text-sm">Status: <b>{claudeConfigured || saved ? 'configured (key in this tab only)' : 'not configured'}</b></p>
        <p className="text-sm text-slate-600">The public demo never invents AI output: without a key the Claude step shows “not configured” and is skipped; the deterministic rules triage still runs. To enable Claude in this tab, paste your own Anthropic API key — it is kept only in sessionStorage, never saved to disk or sent anywhere except api.anthropic.com. For a server deployment, set <code>ANTHROPIC_API_KEY</code> and use <code>lib/claude.ts</code> (<code>runClaudeTriage</code>).</p>
        <div className="flex gap-2">
          <input className="input" type="password" placeholder="sk-ant-…" value={key} onChange={(e) => setKey(e.target.value)} />
          <button className="btn" onClick={saveKey} disabled={!key.trim()}>Save for this tab</button>
          {saved && <button className="btn-secondary" onClick={clearKey}>Clear key</button>}
        </div>
      </div>
      <div className="card space-y-2">
        <h2 className="font-semibold">Demo data</h2>
        <p className="text-sm text-slate-600">All data shown is clearly labelled sample data. Reset restores the original seed set.</p>
        <button className="btn-secondary" onClick={() => { resetDemo(); alert('Demo data reset.'); }}>Reset demo data</button>
      </div>
    </div>
  );
}
