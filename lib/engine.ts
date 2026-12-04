// Automation rules engine: evaluates enabled rules against a request and returns
// the concrete effects to apply plus a run-log entry for each rule that fired.
import { AutomationRule, OpsRequest, RuleRun } from './types';

export function ruleMatches(rule: AutomationRule, req: OpsRequest): boolean {
  const t = rule.trigger;
  switch (t.kind) {
    case 'amount-over': return (req.amount ?? 0) > t.value;
    case 'category-is': return req.category === t.value;
    case 'priority-is': return req.priority === t.value;
    case 'status-is': return req.status === t.value;
  }
}

export function describeTrigger(rule: AutomationRule): string {
  const t = rule.trigger;
  switch (t.kind) {
    case 'amount-over': return `amount > $${t.value}`;
    case 'category-is': return `category = ${t.value}`;
    case 'priority-is': return `priority = ${t.value}`;
    case 'status-is': return `status = ${t.value}`;
  }
}

export function describeAction(rule: AutomationRule): string {
  const a = rule.action;
  switch (a.kind) {
    case 'require-approval': return 'Require approval (move to In Review)';
    case 'auto-assign': return `Auto-assign to ${a.value}`;
    case 'send-notification': return `Send notification to ${a.value}`;
    case 'create-follow-up-task': return `Create follow-up task: ${a.value}`;
  }
}

export interface RuleEffect {
  status?: OpsRequest['status'];
  assignee?: string;
  taskTitle?: string;
  notification?: string;
}

export function applyRule(rule: AutomationRule): RuleEffect {
  const a = rule.action;
  switch (a.kind) {
    case 'require-approval': return { status: 'In Review' };
    case 'auto-assign': return { assignee: a.value };
    case 'send-notification': return { notification: a.value };
    case 'create-follow-up-task': return { taskTitle: a.value };
  }
}

export function runRules(rules: AutomationRule[], req: OpsRequest): { effects: RuleEffect; runs: RuleRun[] } {
  const effects: RuleEffect = {};
  const runs: RuleRun[] = [];
  const now = new Date().toISOString();
  for (const rule of rules) {
    if (!rule.enabled) continue;
    const matched = ruleMatches(rule, req);
    const eff = matched ? applyRule(rule) : {};
    if (matched) {
      if (eff.status) effects.status = eff.status;
      if (eff.assignee) effects.assignee = eff.assignee;
      if (eff.taskTitle) effects.taskTitle = eff.taskTitle;
      if (eff.notification) effects.notification = eff.notification;
    }
    runs.push({
      id: `RUN-${Date.now()}-${rule.id}`,
      ruleId: rule.id,
      ruleName: rule.name,
      requestId: req.id,
      requestTitle: req.title,
      triggeredAt: now,
      applied: matched,
      outcome: matched ? `Fired — ${describeAction(rule)}` : 'Checked — trigger did not match, no action taken',
    });
  }
  return { effects, runs };
}
