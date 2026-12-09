---
# Functional test of one specification. File name: the file name of the specification.
spec: 068-2026-12-08-permission-change-proposals
title: Permission Change Proposals in the Agent Editor
stack:
  - Demo instance (dev-infra/demo-instance - up.sh, after populate.py once; traffic.py for a recent history), workspace Acme, environment Production, with the API of the Backend 115 branch
  - Admin on http://acme.localhost:5174, signed in as beatriz@acme.test
data: The agent Finance Assistant and its tool get_order. Restore its permissions to the populate.py set after the run.
scenarios:
  - id: S1
    title: A reviewed proposal is in effect when the approval returns
    criteria: [1, 2]
    steps:
      - Open Finance Assistant, remove get_order and open the review.
      - Approve with a note.
    expected:
      - The network shows PUT .../permissions/proposal, then POST .../permissions/proposal/approve, and no call to draft or publish.
      - The bar shows the new revision in effect at once, and no request repeats every 5 seconds.
      - traffic.py --once shows get_order denied.
    last_run:
      date: 2026-12-08
      result: passed
      notes: "Removed get_order on refunds-assistant; PUT /proposal then POST /proposal/approve, no draft or publish call; revision 19 in effect at once, no polling; the get_order call of Rafael Souza was denied."
  - id: S2
    title: An open proposal of another administrator can be approved or discarded
    criteria: [3]
    steps:
      - Save a proposal for Finance Assistant through the API as another administrator, then open the agent.
      - Discard it; save it again and approve it.
    expected:
      - The editor opens with the proposal and its author and time.
      - Discard drops it; approve puts it in effect.
    last_run:
      date: 2026-12-08
      result: passed
      notes: "A proposal saved through the API opened with Proposed by Beatriz Nunes and its time; Discard dropped it; a proposal saved again through the API was approved in the Admin (revision 21)."
  - id: S3
    title: Each refused approval says what happened
    criteria: [4]
    steps:
      - Save a proposal, then approve another change of the same agent through the API, then approve the first one in the Admin.
      - Save a proposal, then revoke a consent of the agent through the API, then approve the proposal in the Admin.
    expected:
      - The first approval shows the text of a change by another administrator, with Reload.
      - The second shows the text of a stale plan and the new change list.
    last_run:
      date: 2026-12-08
      result: passed
      notes: "Another save while the review was open: 409, the text of a change by another administrator with Reload, nothing applied; a discard while the review was open: 409, nothing applied; a consent revoked while the review was open: 409 stale_plan, the new change list, the same proposal approved on retry (revision 22). The first run found that an approval carried only the revision and approved a replaced proposal; fixed by sending proposed_at (Backend 115 Implementation Decision 19, Admin 068 Implementation Decision 13). Second run after Implementation Decisions 14 and 15: each refusal shows once, in the review panel; a tuple removed in OpenFGA while the review was open gave a stale plan whose panel listed \"Tool list_refunds on Acme Billing. At the review: removes it. Now: leaves it as is.\", and the retry was approved (revision 24)."
  - id: S4
    title: The history reads as what took effect
    criteria: [5]
    steps:
      - Open the history of Finance Assistant after S1.
    expected:
      - The newest revision is marked in effect; no entry says Never applied, Not yet or Applying; no note on skipped numbers.
    last_run:
      date: 2026-12-08
      result: passed
      notes: "No Never applied, Not yet, Applying, Applied or skipped-number note; the newest revision is marked in effect."
---

# Functional test: Permission Change Proposals in the Agent Editor

The scenarios run against the API of the Backend 115 branch, which removes the draft, publish and discard routes.
