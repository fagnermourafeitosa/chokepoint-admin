// Admin 069 prototype: fixed data. A person signed up and created the workspace "Harbor Supplies";
// its Demo environment has the sample, and its Sandbox and Production are empty.

export const person = { email: 'marina@harborsupplies.com' };
export const ownWorkspace = { name: 'Harbor Supplies', environment: 'Sandbox' };
export const demoWorkspace = { name: 'Xokepoint demo' };

// The values that the connection dialog shows for the Sandbox of Harbor Supplies (Backend 040).
export const sandboxTrust = {
  issuer: 'https://app.xokepoint.com/as/7f3c9a2e-5b1d-4e8a-9c40-2d6b8e1f0a37/41a0c8d2-93e7-4f5b-b6a1-0e9d2c7f8b54',
  jwksUri: 'https://app.xokepoint.com/as/7f3c9a2e-5b1d-4e8a-9c40-2d6b8e1f0a37/41a0c8d2-93e7-4f5b-b6a1-0e9d2c7f8b54/jwks',
};
export const typedEndpoint = 'https://mcp.harborsupplies.com/mcp';

// What the Sandbox has after steps 1 to 4, for the dialog of the first call.
export const sandboxServers = [{ value: 'c2d81f3a-6b0e-4f7d-9a15-8e4b3c7d2f60', label: 'Issues' }];
export const sandboxAgents = [{ value: 'issues-assistant', label: 'issues-assistant' }];

export type GuideStep = {
  title: string;
  detail: string;
  action: string;
  // The real state that marks the step done (Admin 069, decision on the guided path).
  doneWhen: string;
};

export const guideSteps: GuideStep[] = [
  {
    title: 'Connect your first MCP server',
    detail: 'Your server checks a short token on each call. Add three values to it, then discover and review its tools.',
    action: 'Connect MCP server',
    doneWhen: 'The environment has an MCP server with a reviewed tool.',
  },
  {
    title: 'Connect your identity provider',
    detail: 'The people and the services that delegate to agents come from it.',
    action: 'Connect identity provider',
    doneWhen: 'The environment has an identity provider connection.',
  },
  {
    title: 'Create an agent',
    detail: 'The agent acts for the people and the services that delegate to it.',
    action: 'Create agent',
    doneWhen: 'The environment has an agent.',
  },
  {
    title: 'Approve its permissions',
    detail: 'Choose who delegates to the agent and the tools it can call, then approve them.',
    action: 'Open permissions',
    doneWhen: 'An agent has an approved permission.',
  },
  {
    title: 'Make the first call',
    detail: 'From Claude Code with the MCP URL, or from your service with a token exchange.',
    action: 'Make a call',
    doneWhen: 'Investigate has an allowed call, from a harness or from a token exchange.',
  },
];

export type DemoStop = { screen: string; title: string; content: string; code?: string; open?: 'environments' };

// The tour runs on the Demo environment of the person's own workspace, filled with the sample of Backend 085.
// Each stop keeps the target of Admin 052; stop 1 opens the environment selector.
export const demoStops: DemoStop[] = [
  { screen: 'Environment selector, open', open: 'environments', title: 'Three environments', content: 'Demo has examples to explore. Sandbox is for trying your own setup. Production is for your real setup.' },
  { screen: 'Overview (center)', title: 'Your workspace', content: 'You are in the Demo environment of your workspace. It already has an identity provider, an MCP server, an agent with rules, and calls.' },
  { screen: 'Identity providers', title: 'Identity provider', content: 'The people of an identity provider delegate to agents, and each agent acts for them.' },
  { screen: 'MCP servers', title: 'MCP server', content: 'The tools of each MCP server are discovered and reviewed before an agent can call them.' },
  { screen: 'Context sources', title: 'Context source', content: 'A context source receives the person of the call and returns trusted attributes. Rules read them.' },
  { screen: 'Access, Delegation and access', title: 'Agent and permissions', content: 'Who delegates to the agent and the tools that it can call.' },
  { screen: 'Access, side panel of a tool', title: 'Rules of a tool', content: 'Rules restrict each call of a tool. A rule reads the arguments of the call or a trusted attribute of the person.' },
  { screen: 'Access, Identity', title: 'Claude Code is allowed', content: 'Claude Code can log in to this agent. The MCP URL of its server is on this card.' },
  {
    screen: 'Access, Identity',
    title: 'Try it from Claude Code',
    content: 'Add the server in your terminal, run /mcp and log in as ana, password 123. A refund of 300 passes; one of 800 is denied.',
    code: 'claude mcp add --transport http --client-id https://claude.ai/oauth/claude-code-client-metadata billing <MCP URL>',
  },
  { screen: 'Access, Harness sessions', title: 'Harness sessions', content: 'Each person and machine that logged in from Claude Code shows here. You can revoke one machine or block a person.' },
  { screen: 'Investigate', title: 'Calls', content: 'Each call of an agent, allowed or denied, with the rule that applied. Your calls show here too.' },
  { screen: 'Overview (center)', title: 'Now your setup', content: 'Your environments start empty. Start with your first MCP server.' },
];
