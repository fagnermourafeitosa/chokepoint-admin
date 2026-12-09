import { useState } from 'react';
import { SidePanel } from '../../../components/ui/side-panel/SidePanel';
import type { Loss } from './accessLoss';
import { AccessLossNotice } from './AccessLossNotice';
import { ChangeList, ChangeSummary } from './ChangeList';
import type { PlanChange } from './planChanges';
import type { Change } from './revisionDiff';

// What both approval steps need: the changes of the proposal against what is in effect, its losses,
// its author and the approve action (Admin 068). conflict: another administrator changed the agent;
// Reload reads it again and drops the edits. plan: what changed in the plan after a stale plan
// (Implementation Decision 15).
export type DraftReview = { changes: Change[]; losses: Loss[]; base: number; proposer?: string; busy: boolean; error?: string; plan?: PlanChange[]; conflict?: boolean; blocker?: string; onApprove: (note: string) => Promise<boolean>; onReload: () => void };

const sentence = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

// The error of a refused approval, with Reload when the agent changed in another session, and after a
// stale plan what changed in the plan since the review (Implementation Decision 15).
export function PublishError({ review, onReloaded }: { review: DraftReview; onReloaded: () => void }) {
  if (!review.error) return null;
  return <div role="alert" className="cp-admin-notice cp-admin-notice--danger publish-error"><div>{review.error}{review.plan?.length ? <ul className="publish-plan">{review.plan.map(p => <li key={p.subject}><strong>{p.subject}.</strong> At the review: {p.before}. Now: {p.after}.</li>)}</ul> : null}</div>{review.conflict ? <button type="button" className="cp-admin-button cp-admin-button--ghost cp-admin-button--small" disabled={review.busy} onClick={() => { review.onReload(); onReloaded(); }}>Reload</button> : null}</div>;
}

export const changesText = (n: number) => `${n} ${n === 1 ? 'change' : 'changes'}`;

// The note of an approval (Backend 038): optional, shown in the history.
export function PublishNote({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return <label className="delegation-publish-note"><span className="cp-admin-muted">Why this change? Optional. It shows in the history.</span>
    <input className="cp-admin-input" maxLength={500} placeholder="For example: Finance asked for a lower refund limit" value={value} onChange={e => onChange(e.target.value)} /></label>;
}

// Review (Admin 064 Solution 1, Admin 068): the changes of the saved proposal against what is in effect,
// what the approval takes away, its author, the note and Approve.
export function ReviewPanel({ agentName, review, onClose }: { agentName: string; review: DraftReview; onClose: () => void }) {
  const [note, setNote] = useState('');
  const n = review.changes.length;
  return <SidePanel title="Review changes" eyebrow={agentName} width="wide" onClose={onClose}>
    <div className="review-panel">
      <div className="review-panel-body">
        <ChangeSummary title={review.base ? `Proposal against revision ${review.base}` : 'Proposal · nothing is in effect yet'} changes={review.changes} />
        {review.proposer ? <p className="cp-admin-muted">{review.proposer}</p> : null}
        <AccessLossNotice losses={review.losses} agentName={agentName} />
        <ChangeList changes={review.changes} />
      </div>
      <footer className="review-panel-footer">
        <PublishError review={review} onReloaded={onClose} />
        <PublishNote value={note} onChange={setNote} />
        <div className="review-panel-actions">
          <button type="button" className="cp-admin-button cp-admin-button--secondary cp-admin-button--small" disabled={review.busy} onClick={onClose}>Back to the proposal</button>
          <button type="button" className="cp-admin-button cp-admin-button--small" disabled={review.busy || !n || !!review.blocker} title={review.blocker} onClick={() => void review.onApprove(note).then(ok => { if (ok) onClose(); })}>{review.busy ? 'Approving…' : `Approve ${changesText(n)}`}</button>
        </div>
      </footer>
    </div>
  </SidePanel>;
}
