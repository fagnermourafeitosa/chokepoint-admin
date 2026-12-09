import { CircleCheck, History } from 'lucide-react';
import type { Configuration } from './api';

type Props = { config: Configuration; changes: number; edited: boolean; busy: boolean; onReview: () => void; onDiscard: () => void; onHistory: () => void };

export const utc = (at: string) => new Date(at).toLocaleString('en', { timeZone: 'UTC', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false }) + ' UTC';

// The author of the open proposal, or the first 8 characters of the ID when the name is not known
// (Admin 068 Implementation Decision 7).
export const proposer = (config: Configuration) => config.proposal ? `Proposed by ${config.proposal.proposed_by_name || config.proposal.proposed_by.slice(0, 8)} · ${utc(config.proposal.proposed_at)}` : undefined;

// The proposal and what is in effect side by side (Admin 068). An approved proposal is in effect when the
// approval returns: there is no pending state (Backend 115). The author, time and note of the latest
// revision open the history (Admin 032 section 1). changes: the changes of the diff, each counted once
// (Admin 064 Solution 3). Review saves the edits as the open proposal and opens the review panel.
export function PublishBar({ config, changes, edited, busy, onReview, onDiscard, onHistory }: Props) {
  const open = changes > 0 || !!config.proposal;
  const author = config.published_by_name || config.published_by?.slice(0, 8);
  const by = !edited ? proposer(config) : undefined;
  return <div className="delegation-publish" role="region" aria-label="Publication">
    <div className="delegation-publish-state">
      <span>{changes ? <><strong>Proposal</strong> · {changes} {changes === 1 ? 'change' : 'changes'} not in effect{by ? <> · {by}</> : null}</> : 'No changes'}</span>
      <span className="delegation-publish-sep" aria-hidden="true" />
      {config.effective_revision ? <span className="mcp-badge" data-tone="success"><CircleCheck size={13} aria-hidden="true" /> Revision {config.effective_revision} in effect</span> : <span className="mcp-badge">Nothing in effect yet</span>}
      {author && config.published_at ? <button type="button" className="delegation-publish-author" title="Open the revision history" onClick={onHistory}>by <strong>{author}</strong> · {utc(config.published_at)}{config.note ? <> · <em>“{config.note}”</em></> : null}</button> : null}
      {config.effective_revision ? <button type="button" className="rule-switch" onClick={onHistory}><History size={14} aria-hidden="true" />History</button> : null}
    </div>
    <div className="delegation-publish-actions">
      <button type="button" className="cp-admin-button cp-admin-button--secondary cp-admin-button--small" disabled={busy || !open} onClick={onDiscard}>Discard proposal</button>
      <button type="button" className="cp-admin-button cp-admin-button--small" disabled={busy || !changes} onClick={onReview}>{busy ? 'Saving…' : 'Review'}</button>
    </div>
  </div>;
}
