import type { AgentRef, ExchangeReasonLabel, ReasonLabel, SubjectRef } from './types';

// Deny reasons in short words (Admin 030 section 2).
export const denyText: Record<ReasonLabel, string> = {
  no_delegation: 'The subject did not delegate to this agent.',
  no_grant: 'The agent can not call this tool.',
  no_resource: 'The value of the call is not one of the allowed values of the agent.',
  condition: 'A rule of this agent · server · tool was not met.',
  // Backend 087: a rule that reads earlier calls of the agent (a limit) was not met.
  reach_limit: 'A limit of this agent · server · tool was reached.',
  tool_not_reviewed: 'The tool has not been reviewed (blocked before the PDP).',
  // Backend 099: a behavior drift response suspended the tool for the agent (Admin 060 decision 11).
  tool_suspended: 'The tool is suspended for this agent.',
  // Backend bug-001: the agent instance named other tools in its token (Admin bug-003).
  outside_instance_tools: 'The agent is not authorized to call this tool.',
};

// Token exchange reasons (Admin 030 section 4, Admin 037).
export const exchangeShort: Record<ExchangeReasonLabel, string> = {
  invalid_client: 'Agent key did not match',
  subject_token_expired: 'Subject token expired',
  subject_token_invalid: 'Subject token not valid',
  subject_connection_disabled: 'Identity provider disabled',
  no_delegation: 'Subject did not delegate',
  invalid_authorization_details: 'Instance limits not valid',
  no_group: 'Person not in an allowed group',
  // Backend 114 (Admin bug-005).
  group_directory_unavailable: 'Groups could not be read',
  blocked: 'Person blocked on the agent',
  not_allowed_client: 'Harness not allowed',
  code_reuse: 'Authorization code used twice',
  refresh_reuse: 'Refresh token used twice',
  dpop_invalid: 'DPoP proof not valid',
  login_error: 'Sign-in could not continue',
  approval_pending: 'Waits for approval',
};
export const exchangeText: Record<ExchangeReasonLabel, string> = {
  invalid_client: 'The agent key did not match. The file may be old or exposed.',
  subject_token_expired: 'The provider may have disabled the user, or the agent did not renew the token.',
  subject_token_invalid: 'Signature, issuer or audience.',
  subject_connection_disabled: 'The connection of this identity provider is disabled.',
  no_delegation: 'The subject did not delegate to this agent.',
  invalid_authorization_details: 'The instance asked for limits that are not valid, or for a tool that the agent can not call (RFC 9396).',
  // Backend 114: a refresh refuses it too (Admin bug-005).
  no_group: 'The person is not in an eligible group of an agent of this harness, at a harness login or at a refresh.',
  group_directory_unavailable: 'The groups of the person could not be read from the directory at a harness refresh. The consent stays.',
  blocked: 'Harness login: the person is blocked on the agent.',
  not_allowed_client: 'Harness login: the harness is not allowed for an agent.',
  code_reuse: 'An authorization code was used twice. The machine was revoked.',
  refresh_reuse: 'A refresh token was used twice. The machine was revoked.',
  dpop_invalid: 'The DPoP proof is missing, not valid or from another key.',
  login_error: 'Harness login: the sign-in stopped before consent. The person saw a generic page with the reference code.',
  approval_pending: 'Harness login: the person waits for an administrator to approve them in People of the connection.',
};

export const stepLabel: Record<string, string> = {
  identity: 'Identity',
  tool_review: 'Tool review',
  // Backend 099: the suspension check, recorded only when the tool is suspended.
  tool_suspension: 'Tool suspension',
  // Backend bug-001: the tools that the agent instance named, recorded only when the check failed (Admin bug-003).
  instance_tools: 'Tool authorization',
  delegation: 'Delegation',
  capability: 'Tool',
  resource: 'Resource',
  condition: 'Rules',
  // Steps of records written before Backend 034.
  relation: 'Relation',
  context: 'Context',
};
export const stateText = { passed: 'Passed', failed: 'Failed', not_evaluated: 'Not evaluated', not_applicable: 'Not applicable' } as const;

export const subjectName = (s: SubjectRef) => s.name || s.subject;
export const kindText = (s: SubjectRef) => (s.kind === 'service' ? 'Service' : s.kind === 'person' ? 'Person' : undefined);

// agentText names an agent and marks a deleted one, which keeps its name (Backend 038).
export function agentText(agent: AgentRef): string {
  return (agent.name || agent.id) + (agent.status === 'deleted' ? ' (deleted)' : '');
}
