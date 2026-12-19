import { useEffect, useRef, useState } from 'react';
import { Navigate } from 'react-router';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { UserPlus } from 'lucide-react';
import { HttpError } from '../../api/http-client';
import { ConfirmDialog } from '../../components/ui/dialog/ConfirmDialog';
import { SelectMenu } from '../../components/ui/dropdown/SelectMenu';
import { TracePager } from '../investigate/TraceUI';
import { useAuth } from '../auth/AuthContext';
import { canEdit } from '../auth/permissions';
import { AccountTabs } from '../account/AccountLayout';
import { pageSize, usersApi, usersKey, type UserRow } from './api';
import { InviteDialog } from './InviteDialog';
import { UsersTable } from './UsersTable';
import { grantable, roleLabels, type Role } from './roles';
import { refusalMessage } from './users-errors';
import '../investigate/investigate.css';
import '../account/barricade.css';
import '../mcp/mcp.css';
import './users.css';

type Message = { tone: 'success' | 'danger'; text: string };
type Scope = { tenantId: string; name: string };

// Admin 074: the people and the open invitations of one workspace, in the account area (Backend 129).
export function UsersPage() {
  const auth = useAuth();
  const client = useQueryClient();
  // Solution item 1: the workspaces where the person is admin or superadmin (can_edit).
  const workspaces = auth.workspaces.filter(canEdit);
  const [chosen, setChosen] = useState<string>();
  const [page, setPage] = useState(1);
  const [inviting, setInviting] = useState(false);
  const [confirming, setConfirming] = useState<UserRow>();
  const [message, setMessage] = useState<Message>();
  // Criterion 8: the notice sits above the table, so a refusal brings it into view and to the screen
  // reader, also from the last row of a full page.
  const notice = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (message?.tone !== 'danger') return;
    notice.current?.scrollIntoView({ block: 'nearest' });
    notice.current?.focus({ preventScroll: true });
  }, [message]);
  const workspace = workspaces.find(w => w.tenant_id === chosen) ?? workspaces[0];
  const tenantId = workspace?.tenant_id ?? '';
  const name = workspace?.name ?? '';
  const roles = grantable(workspace);
  const list = useQuery({
    queryKey: [...usersKey(tenantId), page],
    queryFn: ({ signal }) => usersApi.list(tenantId, page, signal),
    enabled: !!workspace,
    placeholderData: keepPreviousData,
  });
  // Each action carries the workspace it was made in, so a workspace chosen while it runs does not
  // change its notice or the list it refreshes.
  const scope: Scope = { tenantId, name };
  const refresh = (at: Scope) => client.invalidateQueries({ queryKey: usersKey(at.tenantId) });
  // Criterion 8: a refusal shows near the action and changes nothing; a row gone since the list
  // was read refreshes the list.
  const refuse = (error: unknown, at: Scope) => {
    setMessage({ tone: 'danger', text: refusalMessage(error) });
    if (error instanceof HttpError && error.status === 404) void refresh(at);
  };
  const done = (text: string, at: Scope) => { setMessage({ tone: 'success', text }); void refresh(at); };
  const label = (row: UserRow) => (row.kind === 'person' ? row.name : row.email);

  const changeRole = useMutation({
    mutationFn: ({ at, row, role }: { at: Scope; row: UserRow; role: Role }) => usersApi.changeRole(at.tenantId, row.id, role),
    onSuccess: (_, { at, row, role }) => done(`${label(row)} is now ${roleLabels[role]} of ${at.name}.`, at),
    onError: (error, { at }) => refuse(error, at),
  });
  const resend = useMutation({
    mutationFn: ({ at, row }: { at: Scope; row: UserRow }) => usersApi.resend(at.tenantId, row.id),
    onSuccess: (_, { at, row }) => done(`A new invitation went to ${row.email}. The earlier link no longer works.`, at),
    onError: (error, { at }) => refuse(error, at),
  });
  const removal = useMutation({
    mutationFn: ({ at, row }: { at: Scope; row: UserRow; last: boolean }) => (row.kind === 'person' ? usersApi.remove(at.tenantId, row.id) : usersApi.cancel(at.tenantId, row.id)),
    onSuccess: (_, { at, row, last }) => {
      setConfirming(undefined);
      // The last row of a page that is not the first: the page before it opens.
      if (last && at.tenantId === tenantId) setPage(p => Math.max(1, p - 1));
      done(row.kind === 'person' ? `${row.name} no longer opens ${at.name}.` : `The invitation of ${row.email} was canceled.`, at);
    },
    onError: (error, { at }) => { setConfirming(undefined); refuse(error, at); },
  });
  const busy = changeRole.isPending || resend.isPending || removal.isPending;

  if (auth.contextLoading) return <main id="main-content" className="admin-page cp-admin-container"><AccountTabs /><p role="status">Loading your workspaces…</p></main>;
  // Criterion 1: /account/users by address sends a person with no can_edit to Workspaces.
  if (!auth.contextFailed && !workspace) return <Navigate to="/account/workspaces" replace />;

  return <main id="main-content" className="admin-page cp-admin-container" aria-label="Users" tabIndex={-1}>
    <AccountTabs />
    <header className="access-page-heading barricade-heading">
      <div>
        <h1 className="cp-admin-title">Users</h1>
        <p className="cp-admin-muted">The people who can open a workspace and their role. A role reaches Sandbox and Production.</p>
      </div>
      {workspace ? <div className="barricade-scope">
        <label className="cp-admin-field">Workspace<SelectMenu block label="Workspace" value={tenantId} options={workspaces.map(w => ({ value: w.tenant_id, label: w.name }))} onChange={v => { setChosen(v); setPage(1); setMessage(undefined); }} /></label>
        <button type="button" className="cp-admin-button users-invite-button" onClick={() => setInviting(true)}><UserPlus size={16} aria-hidden="true" />Invite people</button>
      </div> : null}
    </header>
    {message ? <div ref={notice} tabIndex={-1} className={`cp-admin-notice cp-admin-notice--${message.tone}`} role={message.tone === 'success' ? 'status' : 'alert'}>{message.text}</div> : null}
    {auth.contextFailed ? <div className="cp-admin-notice" role="alert">Could not load your workspaces. <button type="button" className="cp-admin-button cp-admin-button--ghost" onClick={auth.retry}>Retry</button></div>
      : list.isPending ? <p role="status">Loading users…</p>
        : list.isError ? <div className="cp-admin-notice" role="alert">Could not load the users of {name}. <button type="button" className="cp-admin-button cp-admin-button--ghost" onClick={() => void list.refetch()}>Retry</button></div>
          : list.data.rows.length === 0 ? <p className="cp-admin-muted">No one on this page.</p>
            : <UsersTable rows={list.data.rows} roles={roles} busy={busy}
              onRole={(row, role) => { setMessage(undefined); changeRole.mutate({ at: scope, row, role }); }}
              onResend={row => { setMessage(undefined); resend.mutate({ at: scope, row }); }}
              onRemove={row => { setMessage(undefined); removal.reset(); setConfirming(row); }} />}
    <TracePager page={page} size={pageSize} total={list.data?.total ?? 0} busy={list.isFetching} onPage={setPage} />

    {inviting && workspace ? <InviteDialog tenantId={tenantId} workspace={name} roles={roles} onClose={() => setInviting(false)} onSent={(emails, role, closed) => {
      if (closed) setInviting(false);
      if (emails.length) done(emails.length === 1 ? `An invitation went to ${emails[0]} as ${roleLabels[role]}.` : `${emails.length} invitations went out as ${roleLabels[role]}: ${emails.join(', ')}.`, scope);
    }} /> : null}

    {confirming ? <ConfirmDialog
      title={confirming.kind === 'person' ? 'Remove user?' : 'Cancel invitation?'}
      confirmLabel={confirming.kind === 'person' ? 'Remove user' : 'Cancel invitation'}
      busyLabel={confirming.kind === 'person' ? 'Removing…' : 'Canceling…'}
      busy={removal.isPending}
      onClose={() => setConfirming(undefined)}
      onConfirm={() => removal.mutate({ at: scope, row: confirming, last: page > 1 && list.data?.rows.length === 1 })}
      warning={confirming.kind === 'person' ? <>The session of {confirming.name} stops opening {name} at the next request. The account stays, with its other workspaces.</> : undefined}>
      <p>{confirming.kind === 'person'
        ? <><strong>{confirming.name}</strong> ({confirming.email}) loses the {roleLabels[confirming.role]} role on {name}, in Sandbox and Production.</>
        : <>The link sent to <strong>{confirming.email}</strong> stops working. You can invite the address again later.</>}</p>
    </ConfirmDialog> : null}
  </main>;
}
