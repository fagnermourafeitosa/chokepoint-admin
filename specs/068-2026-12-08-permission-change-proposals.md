# Specification: Permission Change Proposals in the Agent Editor

- **Specification ID**: 068
- **Date**: 2026-12-08
- **Slug**: permission-change-proposals
- **Status**: Implemented
- **Owner**: Admin — Access and Permissions (delegation editor, publication bar, review panel, revision history)
- **Related Specification**: [Backend 115 — OpenFGA as the Source of Relations](../../backend/specs/115-2026-11-30-openfga-as-the-source-of-relations.md) (the proposal routes; Implementation Decision 18 ships both in the same deploy)
- **Related Specification**: [026 — Agent Delegation Editor](026-2026-10-31-agent-delegation-editor.md) (publication bar)
- **Related Specification**: [032 — Revision History](032-2026-11-02-revision-history.md) (history panel)
- **Related Specification**: [064 — Revision Review](064-2026-11-24-revision-review.md) (review panel, loss-of-access warning, change marks)

---

## Context & Background

The agent editor saves a draft and publishes it (Backend 033, Admin 026). Review & publish opens the review panel of Admin 064, which compares the draft with the published revision; Publish sends `PUT .../permissions/draft` and then `POST .../permissions/publish`. A reconciler then writes the published revision to OpenFGA, so the publication bar shows "Applying revision N" and reads the configuration again every 5 seconds until the revision is `effective`, and the history marks revisions that were never applied.

Backend 115 makes OpenFGA the source of the relations in effect and replaces the draft, publish and discard routes with change proposals (Backend 115 Implementation Decisions 1, 17 and 19):

| Route | Body | Effect |
| :--- | :--- | :--- |
| `PUT .../agents/{id}/permissions/proposal` | `{ "document": <permission document> }` | Saves the document as the open proposal of the agent and computes its plan against what is in effect. Replaces an open proposal. Nothing takes effect. |
| `POST .../agents/{id}/permissions/proposal/approve` | `{ "revision": <base_revision>, "proposed_at": <proposed_at>, "note"?: string }` | Applies the open proposal that was reviewed, named by its `proposed_at`, in one OpenFGA write. A proposal saved again since the review, or no open proposal, is a `409` conflict and nothing is applied (Backend 115 Implementation Decision 19). The change is in effect when the response returns. |
| `DELETE .../agents/{id}/permissions/proposal` | none | Drops the open proposal. |

The configuration that `GET .../permissions` and the three routes return changes too: `draft`, `published_revision` and `reconciliation` are removed; `proposal` (`base_revision`, `document`, `writes`, `deletes`, `proposed_by`, `proposed_at`), `effective` and `effective_revision` are what the Admin reads. `revision` advances only on an approval or a revocation, not on a save (Backend 115 Implementation Decision 2). A history entry is recorded when its OpenFGA write took effect, so `effective_at` always equals `published_at`.

The backend branch removes the old routes in the same change (Backend 115 Implementation Decision 9), so the current Admin cannot publish against it. This specification adapts the editor; both go to production in the same deploy (Backend 115 Implementation Decision 18).

---

## Problem Statement

### 1. The editor calls routes that no longer exist

`permissionApi.change` sends `draft`, `publish` and `discard`. Against Backend 115 every publication and every discard fails, and the editor reads `draft` and `published_revision`, which are gone, so it opens an empty draft.

### 2. The screen describes a reconciler that no longer exists

The publication bar shows "Applying revision N · revision M still applies" and polls every 5 seconds while `reconciliation.state` is `pending`. The history shows "Never applied" and "Not yet. Xokepoint is writing it to OpenFGA.", and explains that revision numbers skip because a draft save takes a number. With Backend 115 none of these states exists: an approved change is in effect when the approval returns, and a save takes no number.

### 3. An approval can be refused for reasons the editor does not know

Backend 115 refuses an approval with `409 stale_plan` when what is in effect changed since the proposal was saved (a consent at a harness login, a revocation, a suspension), with `409` when another administrator approved a change of the same agent since the proposal was made, and with `400 change_too_large` when the change is over one OpenFGA write. The editor maps every 409 to "Reload to see the latest draft".

### 4. An open proposal belongs to the agent, not to the browser

A proposal is saved in the backend and is the same for every administrator (Backend 115 Implementation Decision 19). Another administrator can open the agent, see it and approve it; the editor has no notion of a proposal made by someone else.

---

## Solution

1. **Same editing, new routes.** The administrator edits the whole permission set as today. Edits stay in the browser until the review (Admin 026 Resolved Decision 4).
2. **Review saves the proposal; approval applies it** (user decision 2026-12-08). Review saves the edits as the open proposal and opens the review panel; Approve applies it. Closing the panel leaves the proposal open for any administrator of the workspace.
3. **What is in effect is what the editor shows as the current state.** The read-only view, the change marks, the review diff and the loss-of-access warning compare with `effective`, the document of the revision that the OpenFGA pointer names, the same state the PDP applies (Backend 115 Solution, Practical Gain 1).
4. **No pending state.** The "Applying revision" badge, the polling, "Never applied", the "Applied" line of the history detail and the note on skipped revision numbers are removed.
5. **Each refusal says what happened and what to do** (Implementation Decision 5).

---

## Practical Gains & Operational Outcomes

1. **One state on the screen**:
   - *Before*: the bar shows the published revision and, for a moment, a different effective revision.
   - *Now*: the screen shows what is in effect; an approval is in effect when the button returns.
2. **Review before effect, by anyone**:
   - *Before*: the draft lives in one browser until Publish.
   - *Now*: the saved proposal is visible to every administrator of the workspace, who can approve or discard it.
3. **No silent overwrite**:
   - *Before*: every 409 reads "reload; your edits are lost".
   - *Now*: a stale plan shows the new plan to review again; a change made by another administrator asks for a reload.

---

## User Stories

- [x] 1. As a workspace administrator, I want to save my changes as a proposal and see what will change before it takes effect, so that nothing reaches the agents without a review.
- [x] 2. As a workspace administrator, I want an approved proposal to be in effect when the approval returns, so that the editor never shows a state the PDP does not apply.
- [x] 3. As a workspace administrator, I want to see an open proposal that another administrator saved, and approve or discard it, so that a change does not wait for its author.
- [x] 4. As a workspace administrator, I want an approval refused because the state in effect changed to show me the new plan, so that I approve only what I reviewed.
- [x] 5. As a workspace administrator, I want an approval refused because another administrator changed the agent to tell me so, so that I never overwrite their change.
- [x] 6. As a security reviewer, I want the history to show each approval with its author, time and note, with no pending or never-applied entries, so that it reads as what took effect.

---

## Architecture Gate

### 1. Bounded Context & Ubiquitous Language
- **Context**: Access and Permissions.
- **Package Ownership**: `src/features/access/delegation/` — `api.ts` (routes and types), `useDelegation.ts` (save, approve, discard, refusals), `PublishBar.tsx`, `ReviewPanel.tsx`, `RevisionHistory.tsx`, `DelegationEditor.tsx` (views and their base document), `HarnessSessions.tsx` and `HarnessClients.tsx` (read `effective` instead of `published`).
- **Ubiquitous Terms**:
  - `change proposal`: the saved permission set of one agent that takes effect on approval (Backend 115). Its name in the interface is Proposal (Implementation Decision 11).
  - `in effect`: the relations in OpenFGA and the call conditions of the revision its pointer names.

### 2. Aggregate Root & State Transitions
- **Proposal** (backend): none → `open` (save) → applied (approve) or none (discard). A save while open replaces it. A refused approval leaves it `open`.
- **Editor** (browser): local edits → saved proposal → in effect. Local edits over an open proposal start from the proposal document.
- **Invariants**:
  - The Admin never shows a revision as in effect that the backend did not return as `effective_revision`.
  - The approval sends the `base_revision` of the proposal that the administrator reviewed.

### 3. Commands, Queries & Domain Ports
```ts
permissionApi.get(scope, agentId, signal): Promise<Configuration>
permissionApi.propose(scope, agentId, document, signal): Promise<Configuration>
permissionApi.approve(scope, agentId, baseRevision, note, signal): Promise<Configuration>
permissionApi.discard(scope, agentId, signal): Promise<Configuration>
```

---

## Implementation Decisions

1. **Types follow Backend 115.** `Configuration` is `{ agent_id, revision, published?, proposal?, effective_revision, effective?, published_by, published_by_name, published_at, note }`; `Proposal` is `{ base_revision, document, writes, deletes, proposed_by, proposed_at }`. `Reconciliation`, `draft` and `published_revision` are removed. No fallback reads the old fields (AGENTS.md, Production).
2. **The editor starts from the open proposal.** The editable document is the local edits, else `proposal.document`, else `effective`, else empty. A save amends the open proposal (Backend 115 Implementation Decision 19).
3. **The diff compares with what is in effect** (Backend 115 Solution 1). The review panel, the change marks of the List and Graph views, the loss-of-access warning and the read-only view use `effective` and `effective_revision`. The revision history keeps comparing each revision with the one before it.
4. **The plan is shown as the change list, not as tuples** (project rule: API and specification names stay out of the user experience, AGENTS.md Language). The change list of Admin 064 is computed from `proposal.document` against `effective`. `writes` and `deletes` are not shown.
5. **Refusals** (Backend 115 Implementation Decisions 2, 3 and 20; HTTP conditional requests, [RFC 9110, section 13.1.1](https://www.rfc-editor.org/rfc/rfc9110#section-13.1.1); Terraform refuses a stale saved plan and asks for a new one, [Terraform, apply](https://developer.hashicorp.com/terraform/cli/commands/apply)) (market practice):

   | Response | Text | Action |
   | :--- | :--- | :--- |
   | `409 stale_plan` | What is in effect changed since this proposal was saved. Review the changes again before you approve. | The configuration is read again. Below the text, the review panel lists what changed in the plan since the review (Implementation Decision 15). Local edits are none at this point. |
   | `409` without code | Another administrator changed this agent since this proposal was saved. Reload to see it; the proposal stays open. | Reload. The panel closes and the editor shows the proposal as it is now; Review opens it again on that version. |
   | `400 change_too_large` | This change is too large to apply at once. Split it into smaller changes. Your edits are kept. | None. |
   | `400 person_consent_groups_required` and other `400` | Unchanged: the texts of `useDelegation` today. | None. |
   | `503 revision_missing` | The revision in effect for this agent can not be read. Its calls are denied until it is repaired. Contact support. | None. |

6. **No pending state.** The publication bar shows "Revision N in effect" from `effective_revision`, or "Nothing in effect yet" when it is 0. The `refetchInterval` of the configuration is removed in `useDelegation` and `DelegationEditor`. In the history the "Effective" badge marks the entry of `effective_revision`; "Never applied", the "Applied" line and the note "Revision numbers skip: saving a draft also takes a number" are removed, since a save takes no number.
7. **The author of an open proposal** (user decision 2026-12-08). The publication bar and the review panel show "Proposed by <name> · <time>" from `proposal.proposed_by_name` and `proposal.proposed_at`, with the first 8 characters of `proposed_by` when the name is not known, as the history does with `published_by`. The backend resolves `proposed_by_name` at read time, as `published_by_name` (Backend 038 Implementation Decision 9); this gap is closed in Backend 115 Implementation Decision 22.
8. **Harness login reads what is in effect.** `HarnessSessions` and `HarnessClients` read `effective` instead of `published`; they differ only while a change completes (Backend 115 `Configuration`).
9. **Delete agent.** The warning of the delete dialog says "Its open proposal is dropped." instead of "Its saved draft is dropped." (Implementation Decision 11).
10. **Demo instance.** The scripts of the demo instance already use the proposal routes on the Backend 115 branch of `dev-infra`; `screenshot.py` and `record.py` scenarios that click Review & publish follow the new labels.
11. **Names** (user decision 2026-12-08). "Draft" becomes "Proposal"; "Review & publish" becomes "Review"; "Publish N changes" becomes "Approve N changes" and "Publishing…" becomes "Approving…"; "Discard draft" becomes "Discard proposal"; the version toggle "Draft / Published" becomes "Proposal / In effect"; "Add to draft" becomes "Add to proposal"; "New in draft" becomes "New in proposal"; "Unpublished" becomes "Not in effect"; "Back to the draft" becomes "Back to the proposal"; the summary line "Draft against revision N" becomes "Proposal against revision N". The history keeps "Revision N" and "Published by" (Admin 032).. **The approval names the reviewed proposal** (Backend 115 Implementation Decision 19, found in the functional test on 2026-12-08). Review keeps the proposal it opened with, and Approve sends its `base_revision` and `proposed_at`. When another administrator saves the same agent while the panel is open, the approval is refused with `409` and nothing is applied, instead of approving a version nobody reviewed. Reload closes the panel and shows the proposal as it is now; Review opens it again, and that version is the one approved.
12. **No layout prototype** (user decision 2026-12-08). The layout of the bar, the review panel and the history stays; only states, labels and calls change.
13. **The approval names the reviewed proposal** (Backend 115 Implementation Decision 19, found in the functional test on 2026-12-08). Review keeps the proposal it opened with, and Approve sends its `base_revision` and `proposed_at`. When another administrator saves the same agent while the panel is open, the approval is refused with `409` and nothing is applied, instead of approving a version nobody reviewed. Reload closes the panel and shows the proposal as it is now; Review opens it again, and that version is the one approved.
14. **One place for a refusal** (user decision 2026-12-08). While the review panel or the history is open, the refusal shows only there, next to the Approve button. The editor shows it only when neither is open. Before, the same text showed twice, in the panel and in the editor behind it.
15. **A stale plan says what changed** (user decision 2026-12-08). The change list compares documents, so after a stale plan it can be the same list as before: what changed is in the plan, for example a consent revoked since the review moves the end date of a delegation. The panel lists each relation whose effect differs between the reviewed plan and the new one, in words and without tuple names (Implementation Decision 4): the subject, tool, server or resource by its name, then what the approval did to it at the review and what it does now, for example "Delegation of Rafael Souza. At the review: sets it to end Jan 7, 20:43 UTC. Now: sets it to end Jan 7, 20:31 UTC." The effects are "sets it to end <time>", "sets it with no end date", "removes it" and "leaves it as is". The relations are delegation, block, harness login eligibility, tool, all tools of a server and resource; another relation reads "Another permission of this agent". The list is the reviewed plan against the plan read after the refusal; a second stale plan compares with the plan of the first.

---

---

## Testing Decisions

### Error Safety & UI Tests
- No automated tests (AGENTS.md, Verification). `npm run check`, `npm run build` and the functional test file.
- Each refusal of Implementation Decision 5 shows its text, and no raw backend message reaches the screen.

### Regression Tests
- The loss-of-access warning, the change list and the change marks of Admin 064 keep their content with `effective` as the base.
- Harness sessions and harness clients keep listing the same people and servers.

---

## Acceptance Criteria

- [x] 1. The editor saves, approves and discards through the proposal routes; no call to `draft`, `publish` or `discard` remains (code inspection). Evidence: code inspection, no `draft`, `publish` or `discard` route in `src/features/access`; the network of S1 shows PUT `/proposal` and POST `/proposal/approve`.
- [x] 2. An approved proposal shows "Revision N in effect" with N from the approval response, with no polling. Evidence: S1 and S3, "Revision N in effect" at once; `refetchInterval` removed.
- [x] 3. An open proposal saved by another administrator opens in the editor with its author and time, and can be approved or discarded. Evidence: S2, and an approval from the history without Review (revision 23).
- [x] 4. Each refusal of Implementation Decision 5 shows its text and action. Evidence: S3, the change by another administrator, the discarded proposal and the stale plan, each shown once, the stale plan with what changed in the plan (revision 24).
- [x] 5. The history shows no pending or never-applied state. Evidence: S4.
- [x] 6. Functional test: [068-2026-12-08-permission-change-proposals](functional-tests/068-2026-12-08-permission-change-proposals.md). Evidence: S1 to S4 passed on 2026-12-08.
- [x] 7. `npm run check` and `npm run build` pass with 0 errors. Evidence: both pass with 0 errors on Node 22.

---

## Out of Scope

- The backend routes and their refusals (Backend 115).
- A required second approver: Backend 115 Solution 2 lets the author approve.
- Coordination of two administrators who save the same agent at once: the last save wins (Backend 115 Implementation Decision 19).
- The tool review, the server switch and the suspension screens: their routes and responses did not change in Backend 115.

---

## Further Notes

- Deploy order: Backend 113, then Backend 115 with this specification in the same deploy.
- Data: Backend 115 Implementation Decision 8 resets the data, so no open draft is carried into a proposal.
