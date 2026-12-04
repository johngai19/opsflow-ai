// Deterministic rules-based triage. Runs entirely in the browser, no key needed.
import { OpsRequest, Priority, RequestCategory } from './types';

export interface TriageResult {
  category: RequestCategory;
  priority: Priority;
  assignee: string;
  riskFlags: string[];
  summary: string;
}

const ASSIGNEE: Record<RequestCategory, string> = {
  'IT access': 'IT Ops',
  'Procurement': 'Ops Lead',
  'Leave cover': 'Ops Lead',
  'Vendor onboarding': 'Facilities',
  'Other': 'Ops Lead',
};

export function triageRequest(req: Pick<OpsRequest, 'title' | 'description' | 'category' | 'amount'>): TriageResult {
  const text = `${req.title} ${req.description}`.toLowerCase();
  const riskFlags: string[] = [];
  let priority: Priority = 'Medium';

  if (req.amount !== undefined && req.amount > 500) riskFlags.push('amount-over-500');
  if (req.amount !== undefined && req.amount > 2000) { riskFlags.push('amount-over-2000'); priority = 'High'; }
  if (/contractor|external|vendor|third[- ]party/.test(text)) riskFlags.push('external-party');
  if (/vpn|security|admin|root|production|credential/.test(text)) { riskFlags.push('security-sensitive'); priority = 'High'; }
  if (/urgent|asap|blocking|down|outage/.test(text)) priority = 'Urgent';
  if (/nda|insurance|certificate|contract/.test(text)) riskFlags.push('missing-documents');
  if (/leave|cover|absence/.test(text) && req.category === 'Leave cover') priority = 'Medium';

  return {
    category: req.category,
    priority,
    assignee: ASSIGNEE[req.category],
    riskFlags,
    summary: `${req.category} request${req.amount ? ` ($${req.amount.toLocaleString()})` : ''}. ` +
      (riskFlags.length ? `Risk flags: ${riskFlags.join(', ')}.` : 'No risk flags.') +
      ` Suggested assignee: ${ASSIGNEE[req.category]}.`,
  };
}
