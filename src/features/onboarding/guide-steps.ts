import type { FirstSteps } from './first-steps-api';

// Admin 069, decision 7: the five steps of the guide, each marked done by its own record (Backend 117).
// `path` is the screen whose obvious action does the step; the last step opens the dialog of the first call.
export type GuideStep = { key: keyof FirstSteps; title: string; detail: string; action: string; path?: string };

export const guideSteps: GuideStep[] = [
  {
    key: 'mcp_server',
    title: 'Connect your first MCP server',
    detail: 'Your server checks a short token on each call. Add three values to it, then discover and review its tools.',
    action: 'Connect MCP server',
    path: '/access/integrations?type=custom',
  },
  {
    key: 'identity_provider',
    title: 'Connect your identity provider',
    detail: 'The people and the services that delegate to agents come from it.',
    action: 'Connect identity provider',
    path: '/access/integrations?type=identity',
  },
  {
    key: 'agent',
    title: 'Create an agent',
    detail: 'The agent acts for the people and the services that delegate to it.',
    action: 'Create agent',
    path: '/access',
  },
  {
    key: 'approved_permission',
    title: 'Approve its permissions',
    detail: 'Choose who delegates to the agent and the tools it can call, then approve them.',
    action: 'Open permissions',
    path: '/access',
  },
  {
    key: 'first_call',
    title: 'Make the first call',
    detail: 'From Claude Code with the MCP URL, or from your service with a token exchange.',
    action: 'Make a call',
  },
];

export const doneCount = (steps: FirstSteps) => guideSteps.filter(step => steps[step.key]).length;
