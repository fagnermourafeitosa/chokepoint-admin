import { httpClient } from '../../api/http-client';
import type { Role } from './roles';

// Backend 129: the people and invitations of a workspace, and the accept page of an invitation.
// The JSON field names are not fixed yet: each wire type and its mapping to the screen types sit
// only in this file, so aligning with the backend changes this file alone.

// ---- Screen types -------------------------------------------------------------------------

export type UserRow =
  | { kind: 'person'; id: string; name: string; email: string; role: Role; joinedAt: string; you: boolean }
  | { kind: 'invitation'; id: string; email: string; role: Role; status: 'invited' | 'expired'; sentAt: string; invitedBy: string };

export type UsersPage = { rows: UserRow[]; total: number };

// One refused address of an invitation request, with the backend reason.
export type Refusal = { email: string; reason: 'already_member' | 'already_invited' | 'invalid' | 'not_sent' | string };
export type InviteResult = { sent: string[]; refused: Refusal[] };

// At most this many addresses in one request (Backend 129).
export const maxInvites = 20;

export type InvitationView =
  | { state: 'invalid' }
  | { state: 'open' | 'expired'; workspace: string; role: Role; invitedBy: string; email: string;
    // Whether the address already has an account: chooses between the name form and Sign in and join.
    hasAccount: boolean;
    // When the link stops working (RFC 3339, UTC); the expired page shows its date.
    expiresAt: string };

// A new address goes on to the password page of the identity provider; a session that accepted
// opens the workspace.
export type AcceptResult = { redirectUrl?: string; tenantId?: string };

// ---- Wire types (Backend 129) -------------------------------------------------------------

type WirePerson = { kind: 'user'; user_id: string; name: string; email: string; role: Role; status: 'active'; since: string; you: boolean };
type WireInvitation = { kind: 'invitation'; invitation_id: string; email: string; role: Role; status: 'invited' | 'expired'; sent_at: string; expires_at: string; invited_by: string };
type WireUsersPage = { items: (WirePerson | WireInvitation)[]; total: number };
type WireInviteResult = { results: { email: string; status: 'invited' | Refusal['reason'] }[] };
type WireInvitationView =
  | { state: 'invalid' }
  | { state: 'open' | 'expired'; workspace: string; role: Role; invited_by: string; email: string; has_account: boolean; expires_at: string };
type WireAcceptResult = { redirect?: string; tenant_id?: string };

const toRow = (item: WirePerson | WireInvitation): UserRow => item.kind === 'user'
  ? { kind: 'person', id: item.user_id, name: item.name, email: item.email, role: item.role, joinedAt: item.since, you: item.you }
  : { kind: 'invitation', id: item.invitation_id, email: item.email, role: item.role, status: item.status, sentAt: item.sent_at, invitedBy: item.invited_by };

// ---- Routes -------------------------------------------------------------------------------

export const pageSize = 20;
const base = (tenantId: string) => `/v1/workspaces/${encodeURIComponent(tenantId)}` as const;

export const usersKey = (tenantId: string) => ['workspace-users', tenantId] as const;
export const invitationKey = (token: string) => ['invitation', token] as const;

export const usersApi = {
  list: async (tenantId: string, page: number, signal: AbortSignal): Promise<UsersPage> => {
    const body = await httpClient<WireUsersPage>(`${base(tenantId)}/users?limit=${pageSize}&offset=${(page - 1) * pageSize}`, { signal });
    return { rows: body.items.map(toRow), total: body.total };
  },
  invite: async (tenantId: string, emails: string[], role: Role): Promise<InviteResult> => {
    const body = await httpClient<WireInviteResult>(`${base(tenantId)}/invitations`, { method: 'POST', json: { emails, role } });
    return {
      sent: body.results.filter(r => r.status === 'invited').map(r => r.email),
      refused: body.results.filter(r => r.status !== 'invited').map(r => ({ email: r.email, reason: r.status })),
    };
  },
  changeRole: (tenantId: string, userId: string, role: Role) =>
    httpClient<unknown>(`${base(tenantId)}/users/${encodeURIComponent(userId)}`, { method: 'PATCH', json: { role } }),
  remove: (tenantId: string, userId: string) =>
    httpClient<void>(`${base(tenantId)}/users/${encodeURIComponent(userId)}`, { method: 'DELETE' }),
  resend: (tenantId: string, invitationId: string) =>
    httpClient<unknown>(`${base(tenantId)}/invitations/${encodeURIComponent(invitationId)}/resend`, { method: 'POST' }),
  cancel: (tenantId: string, invitationId: string) =>
    httpClient<void>(`${base(tenantId)}/invitations/${encodeURIComponent(invitationId)}`, { method: 'DELETE' }),
};

// The error codes of accept: other_account (403), account_exists, invitation_expired (409),
// invitation_invalid (404).
export const invitationApi = {
  read: async (token: string, signal: AbortSignal): Promise<InvitationView> => {
    const body = await httpClient<WireInvitationView>(`/v1/invitations/${encodeURIComponent(token)}`, { signal });
    if (body.state === 'invalid') return { state: 'invalid' };
    return { state: body.state, workspace: body.workspace, role: body.role, invitedBy: body.invited_by, email: body.email, hasAccount: body.has_account, expiresAt: body.expires_at };
  },
  accept: async (token: string, name?: string): Promise<AcceptResult> => {
    const body = await httpClient<WireAcceptResult>(`/v1/invitations/${encodeURIComponent(token)}/accept`, { method: 'POST', json: name === undefined ? {} : { name } });
    return { redirectUrl: body.redirect, tenantId: body.tenant_id };
  },
};
