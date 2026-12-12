---
spec: 071-2026-12-12-test-rules-against-a-sample-call
title: Test the Rules of a Tool Against a Sample Call
stack:
  - Demo instance (dev-infra/demo-instance - up.sh, after populate.py once; traffic.py for a recent history), workspace Acme, environment Production
  - Admin on http://acme.localhost:5174, signed in as beatriz@acme.test
data: Agent refunds-assistant, server Acme Billing, tool refund_order, with its rules from populate.py (Refund up to 500, Daily refunds per customer). The scenarios save nothing; discard any proposal edit at the end.
scenarios:
  - id: S1
    title: A sample under every rule passes, and nothing is recorded
    criteria: [1, 2, 5, 6]
    steps:
      - Open refunds-assistant, then the tool panel of Acme Billing · refund_order
      - In the test area, type amount 100, customer_id C-1, earlier refunded to C-1 in 24 hours 0
      - Run the test
      - Open Investigate and filter refunds-assistant
    expected:
      - Every rule shows Passed and the result is allowed
      - The limit line shows the total it read, 100
      - The notice of what the test does not cover is shown
      - No new decision appears in Investigate
    last_run:
      date: null
      result: not_run
      notes: ""
  - id: S2
    title: The first failed rule stops, with the reason of its first false clause
    criteria: [2]
    steps:
      - Same panel; type amount 600, customer_id C-1, earlier refunded 0; run
      - Type amount 150, earlier refunded 900; run
    expected:
      - "First run - Refund up to 500 shows Failed, Rule not met: amount is at most 500; Daily refunds per customer shows Not evaluated"
      - Second run - Daily refunds per customer shows Failed, Limit reached, total 1050
    last_run:
      date: null
      result: not_run
      notes: ""
  - id: S3
    title: A rule open in the editor is tested before Add to proposal
    criteria: [3]
    steps:
      - Add rule, name Only order 1001, order_id is one of [1001]; do not add it to the proposal
      - Run the test with order_id 1002
    expected:
      - Only order 1001 is listed and shows Failed, Rule not met
      - The proposal bar still reads No changes
    last_run:
      date: null
      result: not_run
      notes: ""
  - id: S4
    title: A CEL typo and a schema mismatch are reported, never as a pass
    criteria: [4]
    steps:
      - Add rule, Edit as CEL, type context.chokepoint.arguments["amont"] <= 500; run the test
      - Type the text abc in amount; run the test
    expected:
      - First run - the rule shows an evaluation error naming amont; the result is not allowed
      - Second run - the arguments are reported as not matching the schema and no rule is evaluated
    last_run:
      date: null
      result: not_run
      notes: ""
---

# Functional test: Test the Rules of a Tool Against a Sample Call

The scenarios follow the recommended answers of the open questions (typed attribute values and earlier totals, proposal only). When the user answers them differently, rewrite the scenarios before the implementation.
