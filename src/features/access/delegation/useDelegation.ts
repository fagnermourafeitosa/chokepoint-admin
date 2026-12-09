import { useEffect, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { HttpError } from '../../../api/http-client';
import { usePendingChanges } from '../../auth/pending/PendingChanges';
import type { AgentScope } from '../agent-api';
import { delegationKey, emptyDocument, permissionApi, revisionsKey, type Configuration, type Proposal } from './api';
import { countChanges, fromDocument, toDocument, type Catalog, type Doc } from './model';
import { planChanges, type PlanChange } from './planChanges';

// A refused save, approval or discard (Admin 068 Implementation Decision 5). stale: what is in effect
// changed since the proposal was saved, so its changes are read again for a new review. conflict:
// another administrator changed the agent; only a reload shows it.
type Failure = { text: string; conflict?: boolean; stale?: boolean; plan?: PlanChange[] };
function failure(cause: unknown): Failure {
  if (cause instanceof HttpError && cause.code === 'stale_plan') return { text: 'What is in effect changed since this proposal was saved. Review the changes again before you approve.', stale: true };
  if (cause instanceof HttpError && cause.status === 409) return { text: 'Another administrator changed this agent since this proposal was saved. Reload to see it; the proposal stays open.', conflict: true };
  if (cause instanceof HttpError && cause.code === 'change_too_large') return { text: 'This change is too large to apply at once. Split it into smaller changes. Your edits are kept.' };
  if (cause instanceof HttpError && cause.code === 'person_consent_groups_required') return { text: 'Harness login is on without a group. Choose at least one group, or turn it off. Your edits are kept.' };
  if (cause instanceof HttpError && cause.code === 'revision_missing') return { text: 'The revision in effect for this agent can not be read. Its calls are denied until it is repaired. Contact support.' };
  if (cause instanceof HttpError && cause.status === 400) return { text: 'Check the selected subjects, the reviewed tools, the resource types, the rules and their bindings. Your edits are kept.' };
  return { text: 'Could not save. Your edits are kept; retry when the service is available.' };
}

// The permissions of an agent (Backend 115). Edits stay in the browser until Review saves them as the
// open proposal; Approve applies it, in effect when the response returns (Admin 068).
export function useDelegation(scope: AgentScope, agentId: string, catalog: Catalog) {
  const cache = useQueryClient();
  const key = delegationKey(scope, agentId);
  const query = useQuery({ queryKey: key, queryFn: ({ signal }) => permissionApi.get(scope, agentId, signal), retry: false });
  const [edited, setEdited] = useState<Doc>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<Failure>();
  // The proposal the review panel opened with. Approve names it, so a proposal another save replaced
  // while the panel was open is refused, never approved unseen (Backend 115 Implementation Decision 19).
  // The history approves the proposal it shows, the one read last.
  const reviewed = useRef<Proposal>(undefined);
  const controller = useRef<AbortController | null>(null);
  useEffect(() => () => controller.current?.abort(), []);
  usePendingChanges(edited !== undefined || busy);
  const config = query.data;
  // The editor starts from the open proposal, else from what is in effect (Implementation Decision 2).
  const saved = config?.proposal?.document ?? config?.effective ?? emptyDocument();
  const draft = edited ?? fromDocument(saved, catalog);
  const effective = fromDocument(config?.effective ?? emptyDocument(), catalog);
  const changes = config ? countChanges(toDocument(draft), config.effective ?? emptyDocument()) : 0;

  function edit(next: Doc) { setEdited(next); setError(undefined); }
  async function run(work: (signal: AbortSignal) => Promise<Configuration>): Promise<Configuration | undefined> {
    if (!config || controller.current) return undefined;
    const current = new AbortController(); controller.current = current; setBusy(true); setError(undefined);
    try {
      const next = await work(current.signal);
      if (current.signal.aborted) return undefined;
      cache.setQueryData<Configuration>(key, next); setEdited(undefined); return next;
    } catch (cause) {
      if (current.signal.aborted) return undefined;
      const refused = failure(cause);
      setError(refused);
      // A stale plan leaves the proposal open with its new plan: read it for the new review, with what
      // changed in the plan since the approved one was reviewed (Implementation Decision 15).
      if (refused.stale) {
        const before = reviewed.current;
        void query.refetch().then(({ data }) => {
          const now = data?.proposal;
          if (!before || !now || current.signal.aborted) return;
          reviewed.current = now;
          setError({ ...refused, plan: planChanges(before, now, catalog) });
        });
      }
      return undefined;
    } finally { if (!current.signal.aborted) { controller.current = null; setBusy(false); } }
  }
  // Review saves the edits as the open proposal; without edits the open proposal is reviewed as it is.
  async function review() {
    const proposal = edited ? (await run(signal => permissionApi.propose(scope, agentId, toDocument(edited), signal)))?.proposal : config?.proposal;
    reviewed.current = proposal ?? undefined;
    return !!proposal;
  }
  // Approve applies the reviewed proposal on its base revision, with the optional note (Backend 038).
  // Edits made since the review are saved first, so what is approved is what the panel shows.
  const approve = async (note: string) => !!(await run(async signal => {
    const proposal = edited ? (await permissionApi.propose(scope, agentId, toDocument(edited), signal)).proposal : reviewed.current ?? config!.proposal;
    if (!proposal) throw new Error('no open proposal');
    reviewed.current = proposal;
    const next = await permissionApi.approve(scope, agentId, proposal, signal, note.trim());
    void cache.invalidateQueries({ queryKey: revisionsKey(scope, agentId) });
    reviewed.current = undefined;
    return next;
  }));
  const discard = async () => (reviewed.current = undefined, config?.proposal ? !!(await run(signal => permissionApi.discard(scope, agentId, signal))) : (setEdited(undefined), setError(undefined), true));
  const reload = async () => { reviewed.current = undefined; setEdited(undefined); setError(undefined); await query.refetch(); };
  return { query, config, draft, effective, changes, edited: edited !== undefined, edit, busy, error: error?.text ?? '', plan: error?.plan ?? [], conflict: !!error?.conflict, review, approve, discard, reload };
}
export type DelegationState = ReturnType<typeof useDelegation>;
