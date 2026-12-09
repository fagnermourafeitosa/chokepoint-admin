// The stops of the first-access tour (Admin 052, Admin 069). Each stop shows a part of a real screen of the
// Demo environment. The tour knows no name of the sample: a stop whose target is not on the screen is skipped.

export type StopAction = 'environments' | 'agent-delegation' | 'tool-rules' | 'agent-identity' | 'agent-sessions';

export type TourStop = {
  // Path of the Admin screen, with its query.
  path: string;
  target: string;
  // Distance between the tooltip and its target, in pixels.
  offset?: number;
  placement?: 'top' | 'bottom' | 'left' | 'right' | 'center';
  action?: StopAction;
  title: string;
  content: string;
  // Commands that the tooltip shows as code.
  code?: string;
  // A stop about the Demo environment: skipped when the tour runs elsewhere, as in the public demo (Admin 066).
  demo?: boolean;
  // The stop that leads to the person's own setup: skipped for a person who cannot edit the workspace (Admin 069, decision 11).
  setup?: boolean;
};

export const tourStops: TourStop[] = [
  {
    path: '/',
    // The panel of the open environment selector (Admin 069, decision 3).
    target: 'details:has(> summary.admin-environment) .admin-dropdown-panel',
    placement: 'bottom',
    action: 'environments',
    demo: true,
    title: 'Three environments',
    content: 'Demo has examples to explore. Sandbox is for trying your own setup. Production is for your real setup.',
  },
  {
    path: '/',
    target: 'body',
    placement: 'center',
    demo: true,
    title: 'Your workspace',
    content: 'You are in the Demo environment of your workspace. It already has an identity provider, an MCP server, an agent with rules, and calls.',
  },
  {
    path: '/access/integrations?type=identity',
    target: '.identity-registry',
    placement: 'top',
    title: 'Identity provider',
    content: 'The people of an identity provider delegate to agents, and each agent acts for them.',
  },
  {
    path: '/access/integrations?type=custom',
    target: '.mcp-registry [aria-label="MCP servers table"]',
    placement: 'top',
    title: 'MCP server',
    content: 'The tools of each MCP server are discovered and reviewed before an agent can call them.',
  },
  {
    path: '/access/context-sources',
    target: '.source-manager',
    placement: 'top',
    title: 'Context source',
    content: 'A context source receives the person of the call and returns trusted attributes. Rules read them.',
  },
  {
    path: '/access',
    target: '.access-workbench',
    placement: 'top',
    action: 'agent-delegation',
    title: 'Agent and permissions',
    content: 'Who delegates to the agent and the tools that it can call.',
  },
  {
    path: '/access',
    target: '.cp-admin-side-panel',
    placement: 'left',
    action: 'tool-rules',
    title: 'Rules of a tool',
    content: 'Rules restrict each call of a tool. A rule reads the arguments of the call or a trusted attribute of the person.',
  },
  {
    path: '/access',
    target: '[aria-label="Harness login"]',
    placement: 'top',
    action: 'agent-identity',
    title: 'Claude Code is allowed',
    content: 'Claude Code can log in to this agent. The MCP URL of its server is on this card.',
  },
  {
    path: '/access',
    target: '[aria-label="Harness login"]',
    placement: 'top',
    action: 'agent-identity',
    title: 'Try it from Claude Code',
    content: 'Add the server in your terminal, run /mcp and log in as ana, password 123. A refund of 300 passes; one of 800 is denied.',
    // --client-id sends the Claude Code client metadata URL. Without it, Claude Code tries dynamic client
    // registration, which the platform does not offer (dev-infra/functional-tests/harness-cli.md).
    code: 'claude mcp add --transport http --client-id https://claude.ai/oauth/claude-code-client-metadata billing <MCP URL>',
  },
  {
    path: '/access',
    target: '[aria-label="Harness sessions"]',
    placement: 'top',
    action: 'agent-sessions',
    title: 'Harness sessions',
    content: 'Each person and machine that logged in from Claude Code shows here. You can revoke one machine or block a person.',
  },
  {
    path: '/investigate',
    // The list is taller than the window: the tooltip shows below the title of the list.
    target: '.trace-list-title',
    placement: 'bottom',
    offset: 24,
    title: 'Calls',
    content: 'Each call of an agent, allowed or denied, with the rule that applied. Your calls show here too.',
  },
  {
    path: '/',
    target: 'body',
    placement: 'center',
    demo: true,
    setup: true,
    title: 'Now your setup',
    content: 'Your environments start empty. Start with your first MCP server.',
  },
];
