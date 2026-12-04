export type RequestCategory = 'IT access' | 'Procurement' | 'Leave cover' | 'Vendor onboarding' | 'Other';
export type RequestStatus = 'New' | 'Triaged' | 'In Review' | 'Approved' | 'Done' | 'Rejected';
export type Priority = 'Low' | 'Medium' | 'High' | 'Urgent';

export interface OpsRequest {
  id: string;
  title: string;
  description: string;
  category: RequestCategory;
  amount?: number;
  requester: string;
  status: RequestStatus;
  priority: Priority;
  assignee: string | null;
  riskFlags: string[];
  triageSummary: string | null;
  claudeStatus: 'not-run' | 'not-configured' | 'completed' | 'failed';
  claudeReply: string | null;
  createdAt: string;
  updatedAt: string;
}

export type RuleTrigger =
  | { kind: 'amount-over'; value: number }
  | { kind: 'category-is'; value: RequestCategory }
  | { kind: 'priority-is'; value: Priority }
  | { kind: 'status-is'; value: RequestStatus };

export type RuleAction =
  | { kind: 'require-approval' }
  | { kind: 'auto-assign'; value: string }
  | { kind: 'send-notification'; value: string }
  | { kind: 'create-follow-up-task'; value: string };

export interface AutomationRule {
  id: string;
  name: string;
  trigger: RuleTrigger;
  action: RuleAction;
  enabled: boolean;
  createdAt: string;
}

export interface RuleRun {
  id: string;
  ruleId: string;
  ruleName: string;
  requestId: string;
  requestTitle: string;
  triggeredAt: string;
  outcome: string;
  applied: boolean;
}

export interface AuditEntry {
  id: string;
  requestId: string;
  requestTitle: string;
  at: string;
  actor: string;
  from: string;
  to: string;
  comment: string | null;
}

export interface FollowUpTask {
  id: string;
  requestId: string;
  title: string;
  done: boolean;
  createdAt: string;
}

export interface AppState {
  requests: OpsRequest[];
  rules: AutomationRule[];
  runs: RuleRun[];
  audit: AuditEntry[];
  tasks: FollowUpTask[];
  seeded: boolean;
}
