import './globals.css';
import Link from 'next/link';
import { StoreProvider } from '../lib/store';

export const metadata = { title: 'OpsFlow AI — Internal Operations Console', description: 'Request intake, AI triage, automation rules and approvals for a small company.' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <StoreProvider>
          <header className="bg-slate-900 text-white">
            <div className="max-w-6xl mx-auto px-4 py-3 flex flex-wrap items-center gap-4">
              <Link href="/" className="text-lg font-bold">OpsFlow <span className="text-sky-400">AI</span></Link>
              <nav className="flex gap-4 text-sm">
                <Link href="/" className="hover:text-sky-300">Dashboard</Link>
                <Link href="/requests" className="hover:text-sky-300">Requests</Link>
                <Link href="/rules" className="hover:text-sky-300">Automation Rules</Link>
                <Link href="/approvals" className="hover:text-sky-300">Approvals</Link>
                <Link href="/settings" className="hover:text-sky-300">Settings</Link>
              </nav>
              <span className="ml-auto text-xs bg-amber-400 text-slate-900 font-semibold px-2 py-1 rounded">Sample data — demo only</span>
            </div>
          </header>
          <main className="max-w-6xl mx-auto px-4 py-6">{children}</main>
          <footer className="max-w-6xl mx-auto px-4 pb-8 text-xs text-slate-500">
            OpsFlow AI — portfolio demo. Sample data only; no real client names, employers or users. The public demo runs on the local (browser localStorage) adapter; the Claude step needs your own API key (Settings).
          </footer>
        </StoreProvider>
      </body>
    </html>
  );
}
