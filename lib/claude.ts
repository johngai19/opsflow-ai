// Claude integration module — real Anthropic API client + MCP-style tool definitions.
// Runs ONLY when ANTHROPIC_API_KEY is set (server route). Without a key the UI shows
// "not configured" and this code is never called with invented output.

export interface ClaudeTool {
  name: string;
  description: string;
  input_schema: { type: 'object'; properties: Record<string, { type: string; description: string }>; required: string[] };
}

export const MCP_TOOLS: ClaudeTool[] = [
  {
    name: 'lookup_policy',
    description: 'Look up the internal policy relevant to a request category (spending limits, access rules, vendor requirements).',
    input_schema: { type: 'object', properties: { category: { type: 'string', description: 'Request category' } }, required: ['category'] },
  },
  {
    name: 'draft_reply',
    description: 'Draft a short reply to the requester summarising the triage outcome and next steps.',
    input_schema: { type: 'object', properties: { request_id: { type: 'string', description: 'Request id' }, summary: { type: 'string', description: 'Triage summary' } }, required: ['request_id', 'summary'] },
  },
  {
    name: 'create_task',
    description: 'Create a follow-up task linked to a request.',
    input_schema: { type: 'object', properties: { request_id: { type: 'string', description: 'Request id' }, title: { type: 'string', description: 'Task title' } }, required: ['request_id', 'title'] },
  },
];

// Local stand-ins for the MCP tools: in a production deployment these would call
// real policy/task services. They are deterministic and labelled as policy lookups,
// never presented as Claude output.
export function lookupPolicy(category: string): string {
  const policies: Record<string, string> = {
    'Procurement': 'Spending policy: purchases over $500 need manager approval; over $2,000 need finance sign-off.',
    'IT access': 'Access policy: contractor access is time-boxed to the engagement; production access needs a security review.',
    'Leave cover': 'Cover policy: cover must be confirmed 3 working days before the leave starts.',
    'Vendor onboarding': 'Vendor policy: NDA + insurance certificate must be on file before the first payment.',
    'Other': 'General policy: route to Ops Lead for manual triage.',
  };
  return policies[category] ?? policies['Other'];
}

export interface ClaudeTriageInput {
  id: string;
  title: string;
  description: string;
  category: string;
  amount?: number;
  priority: string;
  riskFlags: string[];
}

export async function runClaudeTriage(input: ClaudeTriageInput): Promise<string> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) throw new Error('ANTHROPIC_API_KEY is not configured');
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
      'content-type': 'application/json',
      'anthropic-dangerous-direct-browser-access': 'true',
    },
    body: JSON.stringify({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 512,
      tools: MCP_TOOLS,
      messages: [
        {
          role: 'user',
          content: `You are triaging an internal operations request. Use the lookup_policy tool for the relevant policy, then give a 2-3 sentence triage note: confirm priority, note any risks, and state the next step.\n\nRequest: ${JSON.stringify(input)}`,
        },
      ],
    }),
  });
  if (!res.ok) throw new Error(`Anthropic API error: ${res.status}`);
  const data = await res.json();
  // Execute any tool calls locally (lookup_policy) and continue the conversation.
  const toolUses = (data.content ?? []).filter((b: any) => b.type === 'tool_use');
  if (toolUses.length) {
    const toolResults = toolUses.map((t: any) => ({
      type: 'tool_result',
      tool_use_id: t.id,
      content: t.name === 'lookup_policy' ? lookupPolicy(t.input?.category ?? input.category) : `Tool ${t.name} is not implemented in this demo.`,
    }));
    const res2 = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'x-api-key': apiKey, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 512,
        messages: [
          { role: 'user', content: `Triage this request: ${JSON.stringify(input)}` },
          { role: 'assistant', content: data.content },
          { role: 'user', content: toolResults },
        ],
      }),
    });
    if (!res2.ok) throw new Error(`Anthropic API error: ${res2.status}`);
    const data2 = await res2.json();
    return (data2.content ?? []).filter((b: any) => b.type === 'text').map((b: any) => b.text).join('\n') || 'No text returned.';
  }
  return (data.content ?? []).filter((b: any) => b.type === 'text').map((b: any) => b.text).join('\n') || 'No text returned.';
}

// Browser variant for the static demo: the caller supplies their own key at runtime
// (Settings page, sessionStorage only, never persisted or sent anywhere else).
// The request goes directly from the browser to Anthropic — only use a key you are
// willing to expose to your own browser session.
export async function runClaudeTriageBrowser(apiKey: string, input: ClaudeTriageInput): Promise<string> {
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
      'content-type': 'application/json',
      'anthropic-dangerous-direct-browser-access': 'true',
    },
    body: JSON.stringify({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 512,
      tools: MCP_TOOLS,
      messages: [{ role: 'user', content: `You are triaging an internal operations request. First call lookup_policy for the request category, then give a 2-3 sentence triage note: confirm priority, note risks, state the next step.\n\nRequest: ${JSON.stringify(input)}` }],
    }),
  });
  if (!res.ok) throw new Error(`Anthropic API error: ${res.status}`);
  const data = await res.json();
  const toolUses = (data.content ?? []).filter((b: any) => b.type === 'tool_use');
  let text = (data.content ?? []).filter((b: any) => b.type === 'text').map((b: any) => b.text).join('\n');
  if (toolUses.length) {
    const policy = toolUses.map((t: any) => `${t.name}: ${t.name === 'lookup_policy' ? lookupPolicy(t.input?.category ?? input.category) : 'not implemented in this demo'}`).join('\n');
    text = (text ? text + '\n\n' : '') + `[Policy lookup]\n${policy}`;
  }
  return text || 'No text returned.';
}
