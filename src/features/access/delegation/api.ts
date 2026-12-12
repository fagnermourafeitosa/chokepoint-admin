import { httpClient } from '../../../api/http-client';
import type { AgentScope } from '../agent-api';
import type { EnvironmentScope } from '../environment-scope';

// The agent permission document of Backend 033 (Admin contract 1). Times are RFC 3339 in UTC.
export type SubjectKind = 'person' | 'service';
export type ConsentRecord = { source: 'administrator'; recorded_by?: string; recorded_at?: string | null; recorded_by_name?: string };
// person_consent lets members of the chosen IdP groups consent at a harness login (Backend 045
// Administration API 3). null disables it. groups has at least one entry when published.
export type ConsentGroupRecord = { id: string; name: string; path?: string };
export type PersonConsentRecord = { groups: ConsentGroupRecord[]; default_validity_days: number; max_validity_days: number };
export type ScopeRecord = { identity_connection_id: string; kinds: SubjectKind[]; expires_at: string | null; consent: ConsentRecord | null; person_consent?: PersonConsentRecord | null };
// A person vetoed on the agent (Backend 045 Administration API 4).
export type BlockedRecord = { identity_connection_id: string; subject: string; reason?: string };
export type DelegationRecord = { identity_connection_id: string; subject: string; kind: SubjectKind };
export type CapabilityRecord = { server_id: string; tool: string; expires_at: string | null };
export type ResourceRecord = { server_id: string; type: string; id: string };
// A usage definition of a call condition (Backend 087 Implementation Decision 16): it reads the earlier
// calls of the agent in a rolling window of at most 24 hours. The CEL reads context.chokepoint.usage["<id>"].value.
export type UsageOperator = 'sum' | 'count_calls' | 'count_distinct' | 'formerly_within' | 'since_within';
export type UsageRecord = { id: string; operator: UsageOperator; argument?: string; key?: string; window_seconds: number; tool?: string; anchor_tool?: string; match?: { argument: string; tool_argument: string } };
export type ConditionRecord = { id: string; name: string; server_id: string; tool: string; expression: string; required_bindings: string[]; required_limits: string[]; usage?: UsageRecord[] };
export type PermissionDocument = { scopes: ScopeRecord[]; delegations: DelegationRecord[]; capabilities: CapabilityRecord[]; resources: ResourceRecord[]; conditions: ConditionRecord[]; blocked?: BlockedRecord[] };
// The open change proposal of an agent (Backend 115 Implementation Decisions 17, 19 and 22): the document
// as an administrator wants it, the plan against what is in effect (not shown, Admin 068 Implementation
// Decision 4) and its author. proposed_by_name is absent when the name is not known.
export type TupleChange = { object: string; relation: string; user: string; expires_at?: string };
export type Proposal = { base_revision: number; document: PermissionDocument; writes: TupleChange[]; deletes: TupleChange[]; proposed_by: string; proposed_by_name?: string; proposed_at: string };
// revision advances only on an approval or a revocation. effective and effective_revision are what the
// OpenFGA pointer names, the state the PDP applies (Backend 115). published_by, published_by_name,
// published_at and note describe the latest published or revoked revision, all null before the first one (Backend 038).
export type Configuration = { agent_id: string; revision: number; published?: PermissionDocument; proposal?: Proposal; effective_revision: number; effective?: PermissionDocument; published_by: string | null; published_by_name: string | null; published_at: string | null; note: string | null };
// One published or revoked revision of the history (Backend 038). document is set only by the read of one revision.
// Backend 057: the history also lists mode changes (kind enforcement), which have no revision number.
export type Revision = { kind?: 'revision' | 'enforcement'; revision: number; action: 'publish' | 'revoke' | 'enforcement'; published_by: string; published_by_name?: string; published_at: string; effective_at: string | null; note: string | null; document?: PermissionDocument; from?: 'enforce' | 'report_only'; to?: 'enforce' | 'report_only'; review_by?: string };
export type RevisionPage = { items: Revision[]; total: number; page: number; page_size: number };
// A resource that the effective mapping of a managed tool projects (Backend 037).
export type ServerResourceType = { tool: string; type: string; argument: string | null };

// The rule test of Backend 120 (Implementation Decision 12a): the rules of one link as the editor holds
// them and a sample call; the result of each rule in order, for the proposal and for what is in effect.
// The sample is never stored or logged.
export type RuleSample = {
  arguments: Record<string, unknown>;
  attributes?: Partial<Record<'subject' | 'resource', Record<string, Record<string, unknown>>>>;
  earlier?: Record<string, { total?: number; values?: string[]; seen?: boolean }>;
  limits?: Record<string, unknown>;
};
export type RuleTestRequest = { server_id: string; tool: string; rules: ConditionRecord[]; sample: RuleSample };
export type RuleTestErrorCode = 'missing_argument' | 'missing_attribute' | 'invalid_usage' | 'evaluation_failed';
export type RuleTestRule = { id: string; name: string; state: 'passed' | 'failed' | 'not_evaluated' | 'error'; reason?: 'condition' | 'reach_limit'; clause?: string; usage?: { id: string; operator: UsageOperator; value: unknown }[]; error?: { code: RuleTestErrorCode; name?: string } };
export type RuleTestRules = { result: 'allowed' | 'denied' | 'error'; reason?: string; rules: RuleTestRule[] };
export type RuleTestResult = { schema: { valid: boolean; errors: string[] }; proposal?: RuleTestRules; in_effect?: RuleTestRules; not_covered: string[] };

export const emptyDocument = (): PermissionDocument => ({ scopes: [], delegations: [], capabilities: [], resources: [], conditions: [], blocked: [] });
export const delegationKey = (s: AgentScope, id: string) => ['agent-permissions', s.userId, s.tenantId, s.environmentId, id] as const;
export const revisionsKey = (s: AgentScope, id: string) => [...delegationKey(s, id), 'revisions'] as const;
const path = (s: AgentScope, id: string): `/v1/${string}` => `/v1/workspaces/${s.tenantId}/environments/${s.environmentId}/agents/${id}/permissions`;

// Edits stay in the browser until Review saves them as the open proposal; Approve applies it (Admin 068).
export const permissionApi = {
  get: (s: AgentScope, id: string, signal: AbortSignal) => httpClient<Configuration>(path(s, id), { signal }),
  propose: (s: AgentScope, id: string, document: PermissionDocument, signal: AbortSignal) =>
    httpClient<Configuration>(`${path(s, id)}/proposal`, { method: 'PUT', json: { document }, signal }),
  // revision is the base_revision of the reviewed proposal; note is the optional reason (Backend 038).
  // proposed_at names the reviewed proposal: one saved again since the review is refused (Backend 115
  // Implementation Decision 19).
  approve: (s: AgentScope, id: string, proposal: Pick<Proposal, 'base_revision' | 'proposed_at'>, signal: AbortSignal, note?: string) =>
    httpClient<Configuration>(`${path(s, id)}/proposal/approve`, { method: 'POST', json: { revision: proposal.base_revision, proposed_at: proposal.proposed_at, ...(note ? { note } : {}) }, signal }),
  discard: (s: AgentScope, id: string, signal: AbortSignal) => httpClient<Configuration>(`${path(s, id)}/proposal`, { method: 'DELETE', signal }),
  revisions: (s: AgentScope, id: string, page: number, signal: AbortSignal) => httpClient<RevisionPage>(`${path(s, id)}/revisions?page=${page}&page_size=20`, { signal }),
  revision: (s: AgentScope, id: string, revision: number, signal: AbortSignal) => httpClient<Revision>(`${path(s, id)}/revisions/${revision}`, { signal }),
  // A rule test changes nothing (Backend 120 Implementation Decision 4).
  ruleTest: (s: AgentScope, id: string, request: RuleTestRequest, signal: AbortSignal) => httpClient<RuleTestResult>(`${path(s, id)}/rule-test`, { method: 'POST', json: request, signal }),
};

export const resourceTypesApi = {
  list: (s: EnvironmentScope, serverId: string, signal: AbortSignal) => httpClient<{ items: ServerResourceType[] }>(`/v1/workspaces/${s.tenantId}/environments/${s.environmentId}/mcp-servers/${encodeURIComponent(serverId)}/resource-types`, { signal }),
};
