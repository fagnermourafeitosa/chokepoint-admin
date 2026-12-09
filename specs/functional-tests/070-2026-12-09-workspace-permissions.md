---
spec: 070-2026-12-09-workspace-permissions
title: Workspace Permissions in the Admin
stack:
  - Development stack (dev-infra/up.sh) with the backend of Backend 116 and its reset seed; the demo instance has no member (specification Further Notes)
  - Admin on https://xokepoint.localhost, signed in as a seed superadmin, then as Development Member
data: development seed of Backend 116 (Development Admin A superadmin of Development Workspace A; Development Member member of it)
scenarios:
  - id: S1
    title: A superadmin sees the role, the workspace actions and the PII switches
    criteria: [2, 3]
    steps:
      - Sign in as Development Admin A, open Account › Workspaces
    expected:
      - Development Workspace A shows Superadmin, Edit and Delete, and enabled PII switches
    last_run: { date: 2026-12-09, result: passed, notes: "Development Admin A: Superadmin, Edit and Delete, both PII switches enabled" }
  - id: S2
    title: Barricade and Events export list the workspaces the person can edit
    criteria: [4]
    steps:
      - As Development Admin A, open Account › Barricade, then Account › Events export › New destination
    expected:
      - Each lists Development Workspace A
    last_run: { date: 2026-12-09, result: passed, notes: "Barricade selects Development Workspace A; New destination lists it with Production and Sandbox switches" }
  - id: S3
    title: A member sees only the dashboard
    criteria: [2, 4, 5]
    steps:
      - Sign in as Development Member; open the Admin; open /access and /investigate by address; open Account › Workspaces, Barricade and Events export
    expected:
      - Navigation shows only Overview; /access and /investigate go to the Overview; the Overview has metrics and the traffic chart, no Inbox, no quick incident search; the metric cards and the unused tool rows open nothing; the network shows no 403
      - Workspaces shows Member, no Edit or Delete, a dash in the PII column; Barricade and Events export list no workspace
    last_run: { date: 2026-12-09, result: passed, notes: "Development Member: navigation only Overview; /access and /investigate went to the Overview; Overview with metrics, traffic chart and Most denied, no Inbox, no quick incident; Sandbox and Production loaded only overview and report-only (200), no 403; Workspaces shows Member, a dash, only Open Admin; the workspace page address went back to the list; Barricade says no workspace; New destination lists 0 records. Re-run after the review fix: Denied today and Tools reviewed are cards, not buttons; the unused tools dialog lists current_time, get_test_item and list_test_items with no action" }
---

# Functional test: Workspace Permissions in the Admin
