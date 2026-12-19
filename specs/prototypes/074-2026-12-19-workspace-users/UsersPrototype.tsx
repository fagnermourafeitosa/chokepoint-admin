import { useState, type FormEvent } from 'react';
import { Building2, Send, UserPlus, UserRound, Users } from 'lucide-react';
import { WaitingBackend } from '../../../src/features/access/delegation/WaitingBackend';
import { BarricadeIcon } from '../../../src/features/account/BarricadeIcon';
import { ConfirmDialog } from '../../../src/components/ui/dialog/ConfirmDialog';
import { Dialog } from '../../../src/components/ui/dialog/Dialog';
import { SelectMenu } from '../../../src/components/ui/dropdown/SelectMenu';
import { TracePager } from '../../../src/features/investigate/TraceUI';
import '../../../src/features/investigate/investigate.css';
import '../../../src/features/account/account.css';
import '../../../src/features/account/barricade.css';
import '../../../src/features/mcp/mcp.css';
import { people as initial, roleHelp, roleLabels, workspaces, type Person, type Role } from './data';
import './users.css';

const allRoles: Role[] = ['superadmin', 'admin', 'viewer', 'member'];

// Who the person signed in can give: a superadmin gives any role, an admin gives viewer and member
// (Backend 116 Implementation Decision 13: the superadmin decides who is admin).
const grantable = (actor: Role): Role[] => (actor === 'superadmin' ? allRoles : ['viewer', 'member']);
const roleOptions = (actor: Role) => grantable(actor).map(r => ({ value: r, label: roleLabels[r] }));

// A row the person signed in may change: never their own, and an admin only viewers and members.
const canChange = (actor: Role, row: Person) => !row.you && grantable(actor).includes(row.role);

const statusBadge = (row: Person) => row.status === 'active'
  ? <span className="mcp-badge" data-tone="success">Active</span>
  : row.status === 'invited' ? <span className="mcp-badge" data-tone="warning">Invited</span>
    : <span className="mcp-badge">Expired</span>;

const initials = (row: Person) => (row.name ?? row.email).split(/[\s.@]/).filter(Boolean).slice(0, 2).map(s => s[0]!.toUpperCase()).join('');

// Admin 074 prototype: the Users tab of the account area. Rendered under /account/prototype/users.
// Every change stays in the page; nothing is written.
export function UsersPrototype() {
  const [workspace, setWorkspace] = useState(workspaces[0]!.value);
  const [rows, setRows] = useState(initial);
  const [inviting, setInviting] = useState(false);
  const [removing, setRemoving] = useState<Person>();
  const [notice, setNotice] = useState('');
  const actor = workspaces.find(w => w.value === workspace)!.role;
  const list = rows[workspace] ?? [];
  const name = workspaces.find(w => w.value === workspace)!.label;
  const update = (change: (list: Person[]) => Person[]) => setRows(all => ({ ...all, [workspace]: change(all[workspace] ?? []) }));

  return <main id="main-content" className="admin-page cp-admin-container" aria-label="Users" tabIndex={-1}>
    <div className="cp-admin-inner-tabs account-tabs" role="group" aria-label="Account sections">
      <button type="button"><Building2 size={17} aria-hidden="true" />Workspaces</button>
      <button type="button" aria-current="page"><Users size={17} aria-hidden="true" />Users</button>
      <button type="button"><Send size={17} aria-hidden="true" />Events export</button>
      <button type="button"><BarricadeIcon />Barricade</button>
      <button type="button"><UserRound size={17} aria-hidden="true" />Account info</button>
    </div>
    <header className="access-page-heading barricade-heading">
      <div>
        <h1 className="cp-admin-title">Users</h1>
        <p className="cp-admin-muted">The people who can open a workspace and their role. A role reaches Sandbox and Production.</p>
      </div>
      <div className="barricade-scope">
        <label className="cp-admin-field">Workspace<SelectMenu block label="Workspace" value={workspace} options={workspaces.map(w => ({ value: w.value, label: w.label }))} onChange={v => { setWorkspace(v); setNotice(''); }} /></label>
        <button type="button" className="cp-admin-button users-invite-button" onClick={() => setInviting(true)}><UserPlus size={16} aria-hidden="true" />Invite people</button>
      </div>
    </header>
    <div className="users-chips"><WaitingBackend spec="129" tip="Lists the people with a role on the workspace and the open invitations, and changes, removes, sends and cancels them." /></div>
    {notice ? <div className="cp-admin-notice cp-admin-notice--success" role="status">{notice}</div> : null}
    <div className="cp-admin-table-scroll" role="region" aria-label="Users" tabIndex={0}>
      <table className="cp-admin-table account-table users-table">
        <thead><tr><th scope="col">User</th><th scope="col">Role</th><th scope="col">Status</th><th scope="col">Since</th><th scope="col">Actions</th></tr></thead>
        <tbody>{list.map(row => <tr key={row.id}>
          <td><div className="account-name">
            <span className="users-avatar" aria-hidden="true">{initials(row)}</span>
            <span>{row.name ? <strong>{row.name}{row.you ? <span className="mcp-badge users-you">You</span> : null}</strong> : null}<small className={row.name ? undefined : 'users-email-only'}>{row.email}</small></span>
          </div></td>
          <td>{canChange(actor, row)
            ? <SelectMenu label={`Role of ${row.name ?? row.email}`} value={row.role} options={roleOptions(actor)} onChange={v => { update(l => l.map(p => (p.id === row.id ? { ...p, role: v as Role } : p))); setNotice(`${row.name ?? row.email} is now ${roleLabels[v as Role]} of ${name}.`); }} />
            : <span className="mcp-badge">{roleLabels[row.role]}</span>}</td>
          <td>{statusBadge(row)}</td>
          <td><span className="users-since">{row.date}{row.by ? <small className="cp-admin-muted">Invited by {row.by}</small> : null}</span></td>
          <td><div className="account-row-actions">{!canChange(actor, row) ? null
            : row.status === 'active'
              ? <button type="button" className="cp-admin-button cp-admin-button--danger-soft cp-admin-button--small" onClick={() => setRemoving(row)}>Remove</button>
              : <>
                <button type="button" className="cp-admin-button cp-admin-button--ghost cp-admin-button--small" onClick={() => { update(l => l.map(p => (p.id === row.id ? { ...p, status: 'invited', date: '2026-12-19', by: 'Beatriz Nunes' } : p))); setNotice(`A new invitation went to ${row.email}. The earlier link no longer works.`); }}>Resend</button>
                <button type="button" className="cp-admin-button cp-admin-button--danger-soft cp-admin-button--small" onClick={() => setRemoving(row)}>Cancel invitation</button>
              </>}</div></td>
        </tr>)}</tbody>
      </table>
    </div>
    <TracePager page={1} size={20} total={list.length} onPage={() => undefined} />

    {inviting ? <InviteDialog workspace={name} actor={actor} onClose={() => setInviting(false)} onSent={(emails, role) => {
      update(l => [...l, ...emails.map((email, i) => ({ id: `n${Date.now()}${i}`, email, role, status: 'invited' as const, date: '2026-12-19', by: 'Beatriz Nunes' }))]);
      setInviting(false);
      setNotice(emails.length === 1 ? `An invitation went to ${emails[0]}.` : `${emails.length} invitations went out.`);
    }} /> : null}

    {removing ? <ConfirmDialog
      title={removing.status === 'active' ? 'Remove user?' : 'Cancel invitation?'}
      confirmLabel={removing.status === 'active' ? 'Remove user' : 'Cancel invitation'}
      onClose={() => setRemoving(undefined)}
      onConfirm={() => {
        update(l => l.filter(p => p.id !== removing.id));
        setNotice(removing.status === 'active' ? `${removing.name} no longer opens ${name}.` : `The invitation of ${removing.email} was canceled.`);
        setRemoving(undefined);
      }}
      warning={removing.status === 'active' ? <>The session of {removing.name} stops opening {name} at the next request. The account stays, with its other workspaces.</> : undefined}>
      <p>{removing.status === 'active'
        ? <><strong>{removing.name}</strong> ({removing.email}) loses the {roleLabels[removing.role]} role on {name}, in Sandbox and Production.</>
        : <>The link sent to <strong>{removing.email}</strong> stops working. You can invite the address again later.</>}</p>
    </ConfirmDialog> : null}
  </main>;
}

function InviteDialog({ workspace, actor, onClose, onSent }: { workspace: string; actor: Role; onClose: () => void; onSent: (emails: string[], role: Role) => void }) {
  const [emails, setEmails] = useState('');
  const [role, setRole] = useState<Role>('viewer');
  const list = emails.split(/[\s,;]+/).map(e => e.trim()).filter(Boolean);
  const submit = (event: FormEvent) => { event.preventDefault(); if (list.length) onSent(list, role); };
  return <Dialog title={`Invite people to ${workspace}`} onClose={onClose}>
    <form onSubmit={submit}>
      <div className="admin-dialog-body users-invite-body">
        <label className="cp-admin-field">Email addresses<textarea className="cp-admin-input users-emails" rows={3} required value={emails} placeholder="name@company.com, other@company.com" onChange={e => setEmails(e.target.value)} /></label>
        <small className="cp-admin-muted">Separate the addresses with a comma or a new line. Each one gets its own link, valid for 7 days.</small>
        <label className="cp-admin-field">Role<SelectMenu block label="Role" value={role} options={roleOptions(actor)} onChange={v => setRole(v as Role)} /></label>
        <small className="cp-admin-muted">{roleHelp[role]}. The role reaches Sandbox and Production.</small>
        {actor === 'admin' ? <small className="cp-admin-muted">Only a superadmin invites an admin or a superadmin.</small> : null}
      </div>
      <div className="admin-dialog-actions">
        <button type="button" className="cp-admin-button cp-admin-button--secondary" onClick={onClose}>Cancel</button>
        <button type="submit" className="cp-admin-button" disabled={!list.length}>{list.length > 1 ? `Send ${list.length} invitations` : 'Send invitation'}</button>
      </div>
    </form>
  </Dialog>;
}
