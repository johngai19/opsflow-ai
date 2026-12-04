const colors: Record<string, string> = {
  New: 'bg-blue-100 text-blue-800', Triaged: 'bg-violet-100 text-violet-800',
  'In Review': 'bg-amber-100 text-amber-800', Approved: 'bg-emerald-100 text-emerald-800',
  Done: 'bg-slate-200 text-slate-700', Rejected: 'bg-red-100 text-red-800',
  Low: 'bg-slate-100 text-slate-600', Medium: 'bg-blue-100 text-blue-800',
  High: 'bg-orange-100 text-orange-800', Urgent: 'bg-red-100 text-red-800',
};
export default function StatusBadge({ value }: { value: string }) {
  return <span className={`badge ${colors[value] ?? 'bg-slate-100 text-slate-600'}`}>{value}</span>;
}
