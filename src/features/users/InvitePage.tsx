import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Building2, CircleCheck } from 'lucide-react';
import { HttpError } from '../../api/http-client';
import { Notice } from '../../components/ui/notice/Notice';
import { AuthFrame, AuthStatus } from '../auth/AuthPages';
import { useAuth } from '../auth/AuthContext';
import { environmentParam } from '../auth/useAuthState';
import { keepReturnLink } from '../auth/returnLink';
import { invitationApi, invitationKey, type InvitationView } from './api';

import { roleHelp, roleLabels, type Role } from './roles';
import '../mcp/mcp.css';
import './users.css';

type OpenView = Exclude<InvitationView, { state: 'invalid' }>;

// Sign out and continue (criterion 12): the sign-out of Backend 129 returns to /invite, an address
// with no token, so the token waits in sessionStorage of the tab and /invite opens it once.
const continueKey = 'cp-admin-invite-continue';
const tokenShape = /^[A-Za-z0-9_-]+$/;
const keepContinue = (token: string) => { try { sessionStorage.setItem(continueKey, token); } catch { /* /invite says the link no longer works */ } };
export const takeContinue = () => {
  try {
    const token = sessionStorage.getItem(continueKey);
    sessionStorage.removeItem(continueKey);
    return token && tokenShape.test(token) ? token : undefined;
  } catch { return undefined; }
};
// The date of the end of the link, as the other tables show dates.
const day = (value: string) => value.slice(0, 10);

// After Sign in and join, the page accepts by itself once the person comes back signed in.
const joinKey = 'cp-admin-invite-join';
const markJoin = (token: string) => { try { sessionStorage.setItem(joinKey, token); } catch { /* the person clicks Join */ } };
const takeJoin = (token: string) => {
  try {
    const marked = sessionStorage.getItem(joinKey) === token;
    sessionStorage.removeItem(joinKey);
    return marked;
  } catch { return false; }
};

// Criterion 14 for a new address: the sign-in after its password page returns to /invite (Backend 129),
// so the workspace and the role of the acceptance wait in sessionStorage of the tab until then.
type Kept = { tenantId: string; workspace: string; role: Role };
const joinedKey = 'cp-admin-invite-joined';
const keepJoined = (kept: Kept) => { try { sessionStorage.setItem(joinedKey, JSON.stringify(kept)); } catch { /* /invite opens the Admin root */ } };
const takeJoined = (): Kept | undefined => {
  try {
    const raw = sessionStorage.getItem(joinedKey);
    sessionStorage.removeItem(joinedKey);
    const kept = raw ? JSON.parse(raw) as Partial<Kept> : undefined;
    return kept && typeof kept.tenantId === 'string' && typeof kept.workspace === 'string' && typeof kept.role === 'string' && kept.role in roleLabels ? kept as Kept : undefined;
  } catch { return undefined; }
};

// "You joined", then the Sandbox of the workspace opens once the workspace list has it (criterion 14).
function Joined({ tenantId, workspace, role }: Kept) {
  const auth = useAuth();
  const navigate = useNavigate();
  const listed = auth.workspaces.find(w => w.tenant_id === tenantId);
  const opened = useRef(false);
  useEffect(() => {
    if (!listed || opened.current) return;
    opened.current = true;
    // The Sandbox by name: without an environment the Admin opens the first one of the workspace.
    if (auth.openWorkspace(listed)) void navigate(`/?${environmentParam}=sandbox`, { replace: true });
  }, [listed, auth, navigate]);
  return <AuthFrame>
    <div className="invite-joined"><CircleCheck size={28} aria-hidden="true" /></div>
    <h1>You joined {workspace}</h1>
    <p>You are <span className="mcp-badge">{roleLabels[role]}</span> of {workspace}. Opening its Sandbox…</p>
  </AuthFrame>;
}

// /invite, where Sign out and continue and the sign-in of a new address come back: it shows the
// acceptance kept before the password page, or opens the invitation kept before the sign-out, once.
// With neither kept, a signed-in person (a new account whose tab kept nothing) opens the Admin root,
// and a signed-out one reads that the link no longer works.
export function InviteContinuePage() {
  const navigate = useNavigate();
  const auth = useAuth();
  const [joined] = useState(takeJoined);
  const [token] = useState(() => joined ? undefined : takeContinue());
  useEffect(() => { if (token) void navigate(`/invite/${token}`, { replace: true }); }, [token, navigate]);
  if (joined) return auth.loading ? <AuthStatus /> : <Joined {...joined} />;
  if (token || auth.loading) return <AuthStatus />;
  if (auth.session) return <Navigate to="/" replace />;
  return <AuthFrame>
    <h1>This invitation no longer works</h1>
    <p>Open the link of the invitation e-mail again.</p>
  </AuthFrame>;
}

// Admin 074 Solution item 9: the page of the link of an invitation, outside the Admin layout and
// without a session (Backend 129 Solution item 7). The password is never typed here: a new
// address goes on to the password page of the identity provider.
export function InvitePage() {
  const { token = '' } = useParams();
  const auth = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  // The acceptance of a signed-in person: its page needs no new read of the invitation, which is closed now.
  const [joined, setJoined] = useState<Kept>();
  const invitation = useQuery({
    queryKey: invitationKey(token),
    queryFn: ({ signal }) => invitationApi.read(token, signal),
    retry: false,
    // The invitation is read without a session: the sign-out clearing of useAuthState keeps it.
    meta: { public: true },
  });
  const accept = useMutation({
    mutationFn: (typedName?: string) => invitationApi.accept(token, typedName),
    onSuccess: result => {
      if (result.redirectUrl) {
        const view = invitation.data;
        if (result.tenantId && view && view.state !== 'invalid') keepJoined({ tenantId: result.tenantId, workspace: view.workspace, role: view.role });
        window.location.assign(result.redirectUrl);
        return;
      }
      const view = invitation.data;
      if (result.tenantId && view && view.state !== 'invalid') setJoined({ tenantId: result.tenantId, workspace: view.workspace, role: view.role });
      void auth.refreshWorkspaces();
    },
    // The invitation changed since it was read (an account was created for the address, it expired
    // or it was closed): read it again, and the page shows its current state.
    onError: error => {
      if (error instanceof HttpError && ['account_exists', 'invitation_expired', 'invitation_invalid'].includes(error.code ?? '')) void invitation.refetch();
    },
  });
  // Criterion 11: back from Sign in and join, signed in, the invitation is accepted once.
  const autoJoined = useRef(false);
  const signedIn = !!auth.session && !auth.loading;
  const open = invitation.data?.state === 'open';
  useEffect(() => {
    if (!signedIn || !open || autoJoined.current) return;
    autoJoined.current = true;
    if (takeJoin(token)) accept.mutate(undefined);
  }, [signedIn, open, token, accept]);

  if (auth.loading || auth.signingOut) return <AuthStatus />;
  if (joined) return <Joined {...joined} />;
  if (invitation.isPending) return <AuthFrame><p role="status">Opening the invitation…</p></AuthFrame>;
  if (invitation.isError && !(invitation.error instanceof HttpError && invitation.error.status === 404)) {
    return <AuthFrame>
      <h1>Could not open the invitation</h1>
      <p role="alert">The service is unavailable. Please try again.</p>
      <button type="button" className="cp-admin-button" onClick={() => void invitation.refetch()}>Try again</button>
    </AuthFrame>;
  }
  const view = invitation.data;
  if (!view || view.state === 'invalid') return <AuthFrame>
    <h1>This invitation no longer works</h1>
    <p>It was canceled, already used, or sent again with a new link. Ask the person who invited you for a new one.</p>
  </AuthFrame>;
  if (view.state === 'expired') return <AuthFrame>
    <h1>This invitation expired</h1>
    <p>The link to {view.workspace} was valid for 7 days and stopped working on {day(view.expiresAt)}. Ask {view.invitedBy} to send it again.</p>
  </AuthFrame>;

  const refused = accept.error instanceof HttpError && accept.error.status === 403;
  const changed = accept.error instanceof HttpError && accept.error.status !== 403 && invitation.isFetching;
  const failure = accept.isError && !refused && !changed ? <p className="auth-error" role="alert">The invitation could not be accepted. Please try again.</p> : null;
  const email = auth.session?.user.email;

  if (auth.session) {
    // Criterion 12: only the address of the invitation accepts it.
    if (refused || (email && email.toLowerCase() !== view.email.toLowerCase())) return <Frame view={view}>
      <Notice tone="warning" title="Signed in with another account"><span>This invitation is for <span className="invite-email">{view.email}</span>{email ? <>, and you are signed in as <span className="invite-email">{email}</span></> : null}. Only {view.email} can accept it.</span></Notice>
      <button type="button" className="cp-admin-button auth-primary" onClick={() => { keepContinue(token); void auth.logout({ returnTo: 'invite' }); }}>Sign out and continue</button>
      <button type="button" className="cp-admin-button cp-admin-button--secondary auth-primary invite-secondary" onClick={() => void navigate('/account/workspaces')}>Back to my workspaces</button>
    </Frame>;
    return <Frame view={view}>
      <p>You are signed in as <strong className="invite-email">{email ?? view.email}</strong>.</p>
      {failure}
      <button type="button" className="cp-admin-button auth-primary" disabled={accept.isPending} onClick={() => accept.mutate(undefined)}>{accept.isPending ? 'Joining…' : `Join ${view.workspace}`}</button>
    </Frame>;
  }

  if (view.hasAccount) return <Frame view={view}>
    <p><strong className="invite-email">{view.email}</strong> already has an account. Sign in with it to join.</p>
    {/* The top-level sign-in POST of Admin 004; the link of this page comes back after it. */}
    <form method="post" action="/api/v1/auth/login" onSubmit={() => { keepReturnLink(`/invite/${token}`); markJoin(token); }}>
      <button className="cp-admin-button auth-primary">Sign in and join</button>
    </form>
  </Frame>;

  const submit = (event: FormEvent) => { event.preventDefault(); if (name.trim() && !accept.isPending) accept.mutate(name.trim()); };
  return <Frame view={view}>
    <form className="invite-form" onSubmit={submit}>
      <label className="cp-admin-field">Email<input className="cp-admin-input" value={view.email} readOnly aria-readonly="true" /></label>
      <small className="cp-admin-muted">The invitation was sent to this address, so it needs no other confirmation.</small>
      <label className="cp-admin-field">Your name<input className="cp-admin-input" value={name} required maxLength={100} autoComplete="name" onChange={e => setName(e.target.value)} /></label>
      {failure}
      <button type="submit" className="cp-admin-button auth-primary" disabled={!name.trim() || accept.isPending}>{accept.isPending ? 'Opening…' : 'Continue'}</button>
      <small className="cp-admin-muted invite-next">Next you create your password, then {view.workspace} opens.</small>
    </form>
  </Frame>;
}

// The header of an open invitation: the workspace, who invited and the role with what it does.
function Frame({ view, children }: { view: OpenView; children: ReactNode }) {
  return <AuthFrame>
    <div className="invite-workspace"><Building2 size={22} aria-hidden="true" /><strong>{view.workspace}</strong></div>
    <h1>Join {view.workspace}</h1>
    <p>{view.invitedBy} invited you as <span className="mcp-badge">{roleLabels[view.role]}</span>. {roleHelp[view.role]}.</p>
    {children}
  </AuthFrame>;
}
