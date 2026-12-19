import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { Building2, CircleCheck } from 'lucide-react';
import { Notice } from '../../../src/components/ui/notice/Notice';
import { Wordmark } from '../../../src/components/brand/Wordmark';
import { WaitingBackend } from '../../../src/features/access/delegation/WaitingBackend';
import '../../../src/features/auth/auth.css';
import '../../../src/features/mcp/mcp.css';
import { invitation, roleHelp, roleLabels } from './data';
import './users.css';

type State = 'new' | 'existing' | 'signed-in' | 'other-account' | 'expired' | 'invalid' | 'joined';

const states: { value: State; label: string }[] = [
  { value: 'new', label: 'New address' },
  { value: 'existing', label: 'Has an account' },
  { value: 'signed-in', label: 'Signed in' },
  { value: 'other-account', label: 'Other account' },
  { value: 'expired', label: 'Expired' },
  { value: 'invalid', label: 'Canceled or used' },
  { value: 'joined', label: 'Joined' },
];

// Admin 074 prototype: the page that the link of an invitation opens, at /invite/<token>, outside
// the Admin layout and without a session. Rendered over the Admin at /prototype/invite?state=…;
// the buttons change nothing. The password is never typed here: a new address goes on to the
// password page of the identity provider, as the signup does.
export function InvitePrototype() {
  const [params, setParams] = useSearchParams();
  const state = (params.get('state') as State | null) ?? 'new';
  const [name, setName] = useState('');
  const { workspace, role, invitedBy, email, expires } = invitation;

  const header = <>
    <div className="invite-workspace"><Building2 size={22} aria-hidden="true" /><strong>{workspace}</strong></div>
    <h1>Join {workspace}</h1>
    <p>{invitedBy} invited you as <span className="mcp-badge">{roleLabels[role]}</span>. {roleHelp[role]}.</p>
  </>;

  const body = (() => {
    switch (state) {
      case 'new':
        return <>
          {header}
          <form className="invite-form" onSubmit={e => e.preventDefault()}>
            <label className="cp-admin-field">Email<input className="cp-admin-input" value={email} readOnly aria-readonly="true" /></label>
            <small className="cp-admin-muted">The invitation was sent to this address, so it needs no other confirmation.</small>
            <label className="cp-admin-field">Your name<input className="cp-admin-input" value={name} required maxLength={100} autoComplete="name" onChange={e => setName(e.target.value)} /></label>
            <button type="submit" className="cp-admin-button auth-primary" disabled={!name.trim()}>Continue</button>
            <small className="cp-admin-muted invite-next">Next you create your password, then {workspace} opens.</small>
          </form>
        </>;
      case 'existing':
        return <>
          {header}
          <p><strong className="invite-email">{email}</strong> already has an account. Sign in with it to join.</p>
          <button type="button" className="cp-admin-button auth-primary">Sign in and join</button>
        </>;
      case 'signed-in':
        return <>
          {header}
          <p>You are signed in as <strong className="invite-email">{email}</strong>.</p>
          <button type="button" className="cp-admin-button auth-primary">Join {workspace}</button>
        </>;
      case 'other-account':
        return <>
          {header}
          <Notice tone="warning" title="Signed in with another account"><span>This invitation is for <span className="invite-email">{email}</span>, and you are signed in as <span className="invite-email">diego.martins@acme.test</span>. Only {email} can accept it.</span></Notice>
          <button type="button" className="cp-admin-button auth-primary">Sign out and continue</button>
          <button type="button" className="cp-admin-button cp-admin-button--secondary auth-primary invite-secondary">Back to my workspaces</button>
        </>;
      case 'expired':
        return <>
          <h1>This invitation expired</h1>
          <p>The link to {workspace} was valid until {expires}. Ask {invitedBy} to send it again.</p>
        </>;
      case 'invalid':
        return <>
          <h1>This invitation no longer works</h1>
          <p>It was canceled, already used, or sent again with a new link. Ask the person who invited you for a new one.</p>
        </>;
      case 'joined':
        return <>
          <div className="invite-joined"><CircleCheck size={28} aria-hidden="true" /></div>
          <h1>You joined {workspace}</h1>
          <p>You are <span className="mcp-badge">{roleLabels[role]}</span> of {workspace}. Opening its Sandbox…</p>
        </>;
    }
  })();

  return <div className="invite-overlay">
    <main className="auth-page">
      <div className="auth-region">
        <span className="auth-public-logo" role="img" aria-label="Logo"><Wordmark /></span>
        <div className="invite-chip"><WaitingBackend spec="129" tip="Reads the invitation of the link (workspace, role, who invited, address, state) and accepts it, creating the account when the address has none." /></div>
        {body}
      </div>
    </main>
    <nav className="invite-states" aria-label="Prototype states">
      {states.map(s => <button key={s.value} type="button" className={`cp-admin-button cp-admin-button--small${s.value === state ? '' : ' cp-admin-button--ghost'}`} onClick={() => setParams({ state: s.value })}>{s.label}</button>)}
    </nav>
  </div>;
}
