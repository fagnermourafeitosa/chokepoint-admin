---
# Functional test of one specification. File name: the file name of the specification.
spec: bug-006-2026-12-01-blocked-person-in-who-can-delegate
title: A Blocked Person Stays Selectable in Who Can Delegate
stack:
  - Demo instance (dev-infra/demo-instance - up.sh), workspace Acme, environment Production
  - Admin of the demo instance, signed in as beatriz@acme.test
data: "refunds-assistant with Acme Identity, harness login on. Discard the draft at the end."
scenarios:
  - id: S1
    title: A blocked person is marked and can not be selected
    criteria: [1, 2]
    steps:
      - "Access, refunds-assistant, open the Acme Identity node."
      - "In Harness login, block Júlia Mendes."
      - "In Who can delegate, find Júlia Mendes, then select all People."
    expected:
      - "Júlia Mendes shows disabled with the Blocked chip and its tooltip."
      - "Select all checks everyone but Júlia Mendes; the counts leave her out."
    last_run:
      date: null
      result: not_run
      notes: ""
  - id: S2
    title: Unblock enables the row, unchecked
    criteria: [3]
    steps:
      - "Unblock Júlia Mendes in Harness login."
    expected:
      - "Júlia Mendes is enabled and unchecked in Who can delegate."
    last_run:
      date: null
      result: not_run
      notes: ""
---

# Functional test: A Blocked Person Stays Selectable in Who Can Delegate

The scenarios change only the draft of refunds-assistant; discard it at the end.
