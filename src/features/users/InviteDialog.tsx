import { useState, type FormEvent } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Dialog } from '../../components/ui/dialog/Dialog';
import { SelectMenu } from '../../components/ui/dropdown/SelectMenu';
import { maxInvites, usersApi, type Refusal } from './api';
import { roleHelp, roleOptions, type Role } from './roles';
import { inviteRefusal, parseEmails, refusalMessage } from './users-errors';

type Props = {
  tenantId: string;
  workspace: string;
  roles: Role[];
  onClose: () => void;
  // The addresses that got an invitation. The dialog closes itself only when none was refused.
  onSent: (emails: string[], role: Role, done: boolean) => void;
};

// Admin 074 Solution item 4: several addresses and one role; each address gets its own link.
export function InviteDialog({ tenantId, workspace, roles, onClose, onSent }: Props) {
  const [emails, setEmails] = useState('');
  const [role, setRole] = useState<Role>(roles.includes('viewer') ? 'viewer' : roles[0]!);
  const [refused, setRefused] = useState<{ role: Role; items: Refusal[] }>();
  const list = parseEmails(emails);
  const tooMany = list.length > maxInvites;
  const send = useMutation({
    mutationFn: () => usersApi.invite(tenantId, list, role),
    onSuccess: result => {
      const done = result.refused.length === 0;
      // The refused addresses stay in the field, with their reasons, so they can be fixed or removed.
      if (!done) { setRefused({ role, items: result.refused }); setEmails(result.refused.map(r => r.email).join('\n')); }
      onSent(result.sent, role, done);
    },
  });
  const submit = (event: FormEvent) => { event.preventDefault(); if (list.length && !tooMany && !send.isPending) { setRefused(undefined); send.mutate(); } };
  const onlyLower = !roles.includes('admin');
  return <Dialog title={`Invite people to ${workspace}`} onClose={() => { if (!send.isPending) onClose(); }}>
    <form onSubmit={submit}>
      <div className="admin-dialog-body users-invite-body">
        <label className="cp-admin-field">Email addresses<textarea className="cp-admin-input users-emails" rows={3} required value={emails} placeholder="name@company.com, other@company.com" onChange={e => setEmails(e.target.value)} /></label>
        <small className="cp-admin-muted">Separate the addresses with a comma or a new line. Each one gets its own link, valid for 7 days.</small>
        {tooMany ? <p className="cp-admin-notice cp-admin-notice--danger" role="alert">Invite at most {maxInvites} addresses at a time. This list has {list.length}.</p> : null}
        <label className="cp-admin-field">Role<SelectMenu block label="Role" value={role} options={roleOptions(roles)} onChange={v => setRole(v as Role)} /></label>
        <small className="cp-admin-muted">{roleHelp[role]}. The role reaches Sandbox and Production.</small>
        {onlyLower ? <small className="cp-admin-muted">Only a superadmin invites an admin or a superadmin.</small> : null}
        {refused ? <div className="cp-admin-notice cp-admin-notice--danger" role="alert"><div>
          <strong>{refused.items.length === 1 ? 'One address was not invited' : `${refused.items.length} addresses were not invited`}</strong>
          <ul className="users-refused">{refused.items.map(r => <li key={r.email}><span className="invite-email">{r.email}</span> {inviteRefusal(r.reason, refused.role)}.</li>)}</ul>
        </div></div> : null}
        {send.isError ? <p className="cp-admin-notice cp-admin-notice--danger" role="alert">{refusalMessage(send.error)}</p> : null}
      </div>
      <div className="admin-dialog-actions">
        <button type="button" className="cp-admin-button cp-admin-button--secondary" disabled={send.isPending} onClick={onClose}>{refused ? 'Close' : 'Cancel'}</button>
        <button type="submit" className="cp-admin-button" disabled={!list.length || tooMany || send.isPending}>{send.isPending ? 'Sending…' : list.length > 1 ? `Send ${list.length} invitations` : 'Send invitation'}</button>
      </div>
    </form>
  </Dialog>;
}
