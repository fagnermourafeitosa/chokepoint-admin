---
spec: 071-2026-12-12-test-rules-against-a-sample-call
title: Test the Rules of a Tool Against a Sample Call
stack:
  - Demo instance (dev-infra/demo-instance - up.sh, after populate.py once; traffic.py for a recent history), workspace Acme, environment Production
  - Admin on http://acme.localhost:5174, signed in as beatriz@acme.test
data: Agent refunds-assistant, server Acme Billing, tool refund_order, with the rules in effect from populate.py and limit_rules.py (Refund up to 500, Daily refunds per customer among them). Every argument of refund_order is required (order_id ORD-nnnnn, customer_id, amount 1 to 10000, reason). The scenarios save nothing; cancel the rule editor and discard any proposal edit at the end.
scenarios:
  - id: S1
    title: A sample under every rule passes, and nothing is recorded
    criteria: [1, 2, 5, 6]
    steps:
      - Note the newest call of refunds-assistant in Investigate
      - Open Access, refunds-assistant, then the relation to Acme Billing · refund_order
      - In Test rules, type order_id ORD-10482, customer_id CUS-2201, amount 100, reason Damaged item, the trusted attributes the rules read, and 0 for each earlier total
      - Run test
      - Open Investigate again
    expected:
      - One input per argument of the schema, per trusted attribute the rules read and per limit line
      - Each rule shows Passed in its order; a limit line shows the total it read, this call included
      - The collapsed notice Only the rules are tested is under the result
      - Investigate shows no new call; the Inbox and the Overview do not change
    last_run:
      date: 2026-12-12
      result: passed
      notes: "Demo instance with backend-120 and admin-071 branches. Inputs - amount, reason, order_id, customer_id (every argument of the schema), subject.refund_limit (Acme Employee Directory / Employee profile), and the three limit lines (Daily refunds per customer, Check refunds first as a checkbox, Refunds per customer per hour). ORD-10482, CUS-2201, 100, refund_limit 1000, earlier 0, list_refunds ticked - the five rules Passed in both columns; Read sum of amount: 100 and count of calls: 1, this call included. Overview stayed at 24 calls today before and after the runs; the API log has no rule-test line and no sample value."
  - id: S2
    title: The first failed rule stops, with the reason of its first false clause
    criteria: [2]
    steps:
      - Same panel; amount 600; run
      - Amount 150 and 900 already summed for this customer_id; run
    expected:
      - "First run - Refund up to 500 shows Failed, Rule not met: amount is at most 500; the rules after it show Not evaluated"
      - "Second run - Daily refunds per customer shows Failed, Limit reached, and reads sum of amount: 1,050, this call included"
    last_run:
      date: 2026-12-12
      result: passed
      notes: "amount 600 - Refund up to 500 Failed, Rule not met: amount is at most 500; the four rules after it Not evaluated. amount 150 with 900 earlier - Daily refunds per customer Failed, Limit reached: sum of amount per customer_id in the last 24 hours is at most 1000; Read sum of amount: 1,050, this call included."
  - id: S3
    title: A rule open in the editor is tested before Add to proposal, compared with what is in effect
    criteria: [3]
    steps:
      - Add rule, name Only order ORD-10482, order_id is ORD-10482; do not add it to the proposal
      - Run the test with order_id ORD-10517 and values that pass every rule in effect
    expected:
      - The chip Was allowed is above the list; Only order ORD-10482 is marked New and shows Failed, Rule not met
      - Without the draft rule there is no chip
      - The proposal bar still shows no change
    last_run:
      date: 2026-12-12
      result: passed
      notes: "Rule editor open with name Only order ORD-10482, CEL order_id == ORD-10482, order_id ORD-10517 - the chip Was allowed showed above the list; the five rules in effect Passed and Only order ORD-10482, marked New, Failed, Rule not met: order_id is ORD-10482. Before the editor was opened the same sample showed no chip. The proposal bar still read No changes."
  - id: S4
    title: A CEL typo and a schema mismatch are reported, never as a pass
    criteria: [4]
    steps:
      - Add rule, Edit as CEL, type context.chokepoint.arguments["amont"] <= 500; run the test
      - Type the text abc in amount; run the test
      - Type 1.5 in an earlier total
    expected:
      - "First run - the rule shows Failed, Could not evaluate: the argument amont is missing"
      - Second run - The sample does not match the tool schema, with the error, and no rule is listed
      - The total is refused under its field and Run test is disabled
    last_run:
      date: 2026-12-12
      result: passed
      notes: "CEL arguments['amont'] <= 500 - Only order ORD-10482 Failed, Could not evaluate: the argument amont is missing. amount abc - The sample does not match the tool schema: /properties/amount has type string, want integer; A real call stops here, before the rules; no rule listed. After the review: 1.5, abc or -5 in an earlier total shows Type a whole number of 0 or more. under the field and Run test is disabled until it is fixed."
  - id: S5
    title: The result goes stale when the sample changes, and the test follows the edit permission
    criteria: [2]
    steps:
      - After a run, change the amount
      - Switch the editor to the version in effect
    expected:
      - The result is dimmed with The sample or the rules changed. Run the test again.
      - In the version in effect, the inputs and Run test are disabled, like Add rule
    last_run:
      date: 2026-12-12
      result: passed
      notes: "Changing the amount after a run dimmed the result with The sample or the rules changed. Run the test again.; cancelling the rule editor did the same. In the version in effect the test area is inside the disabled fieldset: every input and Run test disabled, like Add rule."
---

# Functional test: Test the Rules of a Tool Against a Sample Call

The scenarios follow the answers of the open questions of Backend 120: rules only, typed attribute values and earlier totals, side by side with the rules in effect, nothing saved, no replay.
