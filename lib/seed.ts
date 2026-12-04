import { AppState } from './types';

export function seedState(): AppState {
  const now = new Date();
  const iso = (daysAgo: number) => new Date(now.getTime() - daysAgo * 86400000).toISOString();
  return {
    seeded: true,
    requests: [
      { id: 'REQ-1001', title: 'Laptop for new hire (Design)', description: 'MacBook Pro 14" for the new product designer starting Monday. Needs Figma + VPN access.', category: 'Procurement', amount: 1899, requester: 'Sam Chen', status: 'New', priority: 'High', assignee: null, riskFlags: ['amount-over-500'], triageSummary: null, claudeStatus: 'not-run', claudeReply: null, createdAt: iso(2), updatedAt: iso(2) },
      { id: 'REQ-1002', title: 'GitHub org access for contractor', description: 'Contractor needs read access to the internal repos for a 3-week engagement.', category: 'IT access', requester: 'Priya Nair', status: 'Triaged', priority: 'Medium', assignee: 'IT Ops', riskFlags: ['external-party'], triageSummary: 'IT access request from a contractor; verify engagement dates before granting.', claudeStatus: 'not-configured', claudeReply: null, createdAt: iso(3), updatedAt: iso(1) },
      { id: 'REQ-1003', title: 'Leave cover — support inbox, 12–16 Dec', description: 'Cover the support inbox while Alex is on leave. Needs inbox + CRM access.', category: 'Leave cover', requester: 'Alex Wong', status: 'In Review', priority: 'Medium', assignee: 'Ops Lead', riskFlags: [], triageSummary: null, claudeStatus: 'not-run', claudeReply: null, createdAt: iso(4), updatedAt: iso(1) },
      { id: 'REQ-1004', title: 'Onboard vendor: office cleaning', description: 'New cleaning vendor, monthly contract $420. Needs NDA + insurance certificate on file.', category: 'Vendor onboarding', amount: 420, requester: 'Sam Chen', status: 'Approved', priority: 'Low', assignee: 'Facilities', riskFlags: ['missing-documents'], triageSummary: null, claudeStatus: 'not-run', claudeReply: null, createdAt: iso(6), updatedAt: iso(1) },
      { id: 'REQ-1005', title: 'Standing desks for the team (x4)', description: 'Four height-adjustable desks for the new pod. Quote attached, $2,400 total.', category: 'Procurement', amount: 2400, requester: 'Priya Nair', status: 'New', priority: 'Medium', assignee: null, riskFlags: ['amount-over-500'], triageSummary: null, claudeStatus: 'not-run', claudeReply: null, createdAt: iso(0), updatedAt: iso(0) },
      { id: 'REQ-1006', title: 'VPN access for remote contractor', description: 'Temporary VPN for a contractor doing a security review. 2-week window.', category: 'IT access', requester: 'Alex Wong', status: 'Done', priority: 'High', assignee: 'IT Ops', riskFlags: ['external-party', 'security-sensitive'], triageSummary: null, claudeStatus: 'not-run', claudeReply: null, createdAt: iso(7), updatedAt: iso(5) },
    ],
    rules: [
      { id: 'RULE-1', name: 'High-value purchases need approval', trigger: { kind: 'amount-over', value: 500 }, action: { kind: 'require-approval' }, enabled: true, createdAt: iso(10) },
      { id: 'RULE-2', name: 'Auto-assign procurement to Ops Lead', trigger: { kind: 'category-is', value: 'Procurement' }, action: { kind: 'auto-assign', value: 'Ops Lead' }, enabled: true, createdAt: iso(10) },
      { id: 'RULE-3', name: 'Notify IT on access requests', trigger: { kind: 'category-is', value: 'IT access' }, action: { kind: 'send-notification', value: '#it-ops channel' }, enabled: false, createdAt: iso(9) },
    ],
    runs: [],
    audit: [
      { id: 'AUD-1', requestId: 'REQ-1004', requestTitle: 'Onboard vendor: office cleaning', at: iso(1), actor: 'Ops Lead', from: 'In Review', to: 'Approved', comment: 'NDA received, insurance cert pending — approved conditionally.' },
      { id: 'AUD-2', requestId: 'REQ-1006', requestTitle: 'VPN access for remote contractor', at: iso(5), actor: 'IT Ops', from: 'Approved', to: 'Done', comment: 'VPN revoked after window ended.' },
    ],
    tasks: [],
  };
}
