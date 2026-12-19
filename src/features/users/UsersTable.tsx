import { SelectMenu } from '../../components/ui/dropdown/SelectMenu';
import type { UserRow } from './api';
import { roleLabels, roleOptions, type Role } from './roles';

type Props = {
  rows: UserRow[];
  // The roles the person signed in gives (Solution item 5).
  roles: Role[];
  busy: boolean;
  onRole: (row: UserRow, role: Role) => void;
  onResend: (row: UserRow) => void;
  onRemove: (row: UserRow) => void;
};

const day = (value: string) => value.slice(0, 10);
const initials = (text: string) => text.split(/[\s.@_-]/).filter(Boolean).slice(0, 2).map(s => s[0]!.toUpperCase()).join('');

const statusBadge = (row: UserRow) => row.kind === 'person'
  ? <span className="mcp-badge" data-tone="success">Active</span>
  : row.status === 'invited' ? <span className="mcp-badge" data-tone="warning">Invited</span>
    : <span className="mcp-badge">Expired</span>;

// Admin 074 Solution item 3: columns User, Role, Status, Since and Actions.
export function UsersTable({ rows, roles, busy, onRole, onResend, onRemove }: Props) {
  // A row the person signed in may change: never their own (Solution item 6), and an admin only
  // viewers and members. The role of an invitation shows as a badge: the backend changes the role
  // of a person only (Backend 129, Solution item 3); a new role means a new invitation.
  const canChange = (row: UserRow) => !(row.kind === 'person' && row.you) && roles.includes(row.role);
  return <div className="cp-admin-table-scroll" role="region" aria-label="Users" tabIndex={0}>
    <table className="cp-admin-table account-table users-table">
      <thead><tr><th scope="col">User</th><th scope="col">Role</th><th scope="col">Status</th><th scope="col">Since</th><th scope="col">Actions</th></tr></thead>
      <tbody>{rows.map(row => {
        const own = row.kind === 'person' && row.you;
        const editable = canChange(row);
        const label = row.kind === 'person' ? row.name : row.email;
        return <tr key={`${row.kind}:${row.id}`}>
          <td><div className="account-name">
            <span className="users-avatar" aria-hidden="true">{initials(label)}</span>
            {row.kind === 'person'
              ? <span><strong>{row.name}{own ? <span className="mcp-badge users-you">You</span> : null}</strong><small>{row.email}</small></span>
              : <span><small className="users-email-only">{row.email}</small></span>}
          </div></td>
          <td>{editable && row.kind === 'person'
            ? <SelectMenu label={`Role of ${label}`} value={row.role} disabled={busy} options={roleOptions(roles)} onChange={v => { if (v !== row.role) onRole(row, v as Role); }} />
            : <span className="mcp-badge">{roleLabels[row.role]}</span>}</td>
          <td>{statusBadge(row)}</td>
          <td>{row.kind === 'person'
            ? day(row.joinedAt)
            : <span className="users-since">{day(row.sentAt)}<small className="cp-admin-muted">Invited by {row.invitedBy}</small></span>}</td>
          <td><div className="account-row-actions">{!editable ? null
            : row.kind === 'person'
              ? <button type="button" className="cp-admin-button cp-admin-button--danger-soft cp-admin-button--small" disabled={busy} onClick={() => onRemove(row)}>Remove</button>
              : <>
                <button type="button" className="cp-admin-button cp-admin-button--ghost cp-admin-button--small" disabled={busy} onClick={() => onResend(row)}>Resend</button>
                <button type="button" className="cp-admin-button cp-admin-button--danger-soft cp-admin-button--small" disabled={busy} onClick={() => onRemove(row)}>Cancel invitation</button>
              </>}</div></td>
        </tr>;
      })}</tbody>
    </table>
  </div>;
}
