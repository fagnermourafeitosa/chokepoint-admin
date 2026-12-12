# Specification: Test the Rules of a Tool Against a Sample Call

- **Specification ID**: 071
- **Date**: 2026-12-12
- **Slug**: test-rules-against-a-sample-call
- **Status**: Implemented
- **Owner**: Admin — Access and Permissions (tool panel, rule editor, review panel)
- **Related Specification**: [Backend 120 — Test the Rules of a Tool Against a Sample Call](../../backend/specs/120-2026-12-12-test-rules-against-a-sample-call.md) (the route, the result contract and the open questions on scope, attribute values, totals, comparison, saved samples and replay)
- **Related Specification**: [048 — Relation Side Panel](048-2026-11-06-relation-side-panel.md) (tool panel and rule editor)
- **Related Specification**: [054 — Cumulative Limits and Signal Severity](054-2026-11-13-cumulative-limits-and-signal-severity.md) (limit lines in the rule editor)
- **Related Specification**: [068 — Permission Change Proposals in the Agent Editor](068-2026-12-08-permission-change-proposals.md) (proposal, review panel)
- **Visual reference**: prototype [`specs/prototypes/071-2026-12-12-test-rules-against-a-sample-call/`](prototypes/071-2026-12-12-test-rules-against-a-sample-call/), an overlay on the real Admin with the demo data: `/prototype/rule-test` installs it and goes to Access; open refunds-assistant, then the relation to refund_order. Built with the recommendations of Q1 (label Test rules, pending approval) and Q2 (a section of the tool panel under the rules). Layout of the test area approved by the user 2026-12-12.

---

## Context & Background

In the tool panel of an agent · server · tool link, **Add rule** opens the rule editor (Admin 048): a name, conditions on call arguments and trusted attributes, limit lines (Admin 054), **Reads as**, and **Edit as CEL (advanced)**. **Add to proposal** puts the rule in the proposal; it applies after approval (Admin 068). The editor checks nothing against input: the backend compiles the CEL when the proposal is saved, and the effect shows only in Investigate, after approval, with real calls, ideally in Report-only.

Backend 120 adds a route that evaluates the rules of a link against a sample call with the same evaluation as a real call, and changes nothing. This specification is the screen that uses it.

---

## Problem Statement

### 1. The author cannot try a rule

The editor shows the sentence of a rule but not what it does with a given call. The order of rules, which rule stops a call, and whether a mixed rule reports **Rule not met** or **Limit reached** are visible only in the decision inspector of a real call.

### 2. The review panel cannot say whether a changed rule is stricter

For a changed rule, the **Access is lost** warning says calls *can* be denied, because the proposal alone does not tell (Admin 064, Admin 068). The author has no way to check one concrete case.

### 3. A typo in CEL is found in production

Raw CEL that reads a misspelled argument compiles and is saved. After approval every call of the tool is blocked by an evaluation error.

---

## Solution

1. The tool panel gets a test area for the rules of the link: a form with the inputs that the rules read, a run action, and a result per rule.
2. The form is built from what the rules read: the tool arguments from the reviewed schema, a value for each trusted attribute of the rules' bindings, and the earlier totals of each limit line (Backend 120 Implementation Decisions 2, 3 and 8).
3. The rules tested are those of the link as the editor holds them: in effect plus the proposal edits, including a rule open in the editor and not yet added.
4. The result uses the words and states of the decision inspector: **Passed**, **Failed**, **Not evaluated**, the reason (**Rule not met** or **Limit reached**) and the failed clause as a sentence.
5. A fixed notice says what the test does not cover (Backend 120 Implementation Decision 5).

---

## Practical Gains & Operational Outcomes

1. **Authoring**:
   - *Before*: the effect of a rule is learned after approval.
   - *Now*: the author tries the rule with a sample before adding it to the proposal.
2. **Review**:
   - *Before*: "calls can be denied".
   - *Now*: one concrete case shows whether the proposal denies it (with Backend 120 Open Question 4, side by side with what is in effect).
3. **Safety**:
   - *Before*: a CEL typo blocks every call after approval.
   - *Now*: the test reports the missing argument or attribute by name.

---

## User Stories

- [x] 1. As an administrator, I want a test area in the tool panel, next to the rules, so that I test the rules where I write them.
- [x] 2. As an administrator, I want one field per tool argument that the rules read, typed by the schema (number, text, boolean), so that I type a sample call without writing JSON.
- [x] 3. As an administrator, I want one field per trusted attribute that the rules read, labelled like the rule editor (`subject.refund_limit · number — Acme Employee Directory / Employee profile`), so that I know what each value stands for.
- [x] 4. As an administrator, I want one input per limit line, phrased as what happened before (for example "already refunded to this customer in the last 24 hours"), so that I test the call that crosses the limit.
- [x] 5. As an administrator, I want the rule I am editing to be part of the test before I add it to the proposal, so that I fix it before it goes anywhere.
- [x] 6. As an administrator, I want each rule in order with **Passed**, **Failed** or **Not evaluated**, so that I see which rule stops the call.
- [x] 7. As an administrator, I want a failed rule to show **Rule not met:** or **Limit reached:** and the failed clause as a sentence, as in the decision inspector, so that I learn one vocabulary.
- [x] 8. As an administrator, I want a limit line to show the total it read, including the sample call, so that I understand why it failed.
- [x] 9. As an administrator, I want a rule that cannot be evaluated to say which argument or attribute is missing, so that I fix the CEL.
- [x] 10. As an administrator, I want arguments that do not match the schema to be reported before the rules, so that I do not trust a sample the platform would refuse.
- [x] 11. As an administrator, I want a notice that the test does not check delegation, grants, sources, Barricade, the lethal trifecta or the mode, so that I do not read a pass as permission to call.
- [x] 12. As an administrator, I want the test to leave no trace in Investigate, the Inbox, the Overview or the events export, so that I can test in Production.
- [x] 13. As a read-only administrator, I want the test hidden or disabled like the other edit actions, so that the screen matches my role.

---

## Architecture Gate

### 1. Bounded Context & Ubiquitous Language

- **Context**: Access — agent editor.
- **Package Ownership**: the test area, its form and its result list in the delegation feature folder, beside the tool panel and the rule editor; the API call in the feature's API client. Each in its own file.
- **Ubiquitous Terms**: rule, limit line, trusted attribute, context source, proposal, in effect, **Rule not met**, **Limit reached**: as in the rule editor and the decision inspector. The label of the feature itself is Open Question 1.

### 2. Aggregate Root & State Transitions

- **State**: form values (local, never saved), request in flight, last result. Editing a value or a rule marks the last result as outdated until the next run.
- **Invariants**: the sample values are never stored in the browser beyond the panel's life (no local storage, no URL); the result never claims more than the rules (the notice is always shown with a result).

### 3. Commands, Queries & Domain Ports

```golang
// Admin API client (TypeScript in the code); the contract is Backend 120.
// POST …/agents/{agent}/permissions/rule-test
// body: { server_id, tool, rules, sample: { arguments, attributes, earlier, limits } }
// result: { schema, result, reason, rules: [{ id, state, reason, clause, usage, error }], not_covered: [...] }
```

---

## Implementation Decisions

1. **The form lists only what the rules read** (market practice): the IAM policy simulator lists the condition keys of the tested policies and asks for their values ([IAM, Testing IAM policies with the IAM policy simulator](https://docs.aws.amazon.com/IAM/latest/UserGuide/access_policies_testing-policies.html)); the Verified Permissions test bench builds its visual form from the schema ([Verified Permissions, Using the test bench](https://docs.aws.amazon.com/verifiedpermissions/latest/userguide/test-bench.html)). Arguments come from the reviewed schema of the tool: every scalar argument, the ones the rules read first, because a sample without a required argument stops at the schema as a real call does (refund_order requires reason, which no rule reads; written at implementation, 2026-12-12). Attributes come from the bindings of the rules, limit inputs from the usage definitions. A raw CEL rule that reads something the form does not know is reported by the backend by name (Backend 120 Implementation Decision 3).
2. **Result vocabulary**: the states and words of the decision inspector (public docs, Decision inspector): **Passed**, **Failed**, **Not evaluated**, **Rule not met:**, **Limit reached:**, the rule as a sentence or its CEL when it cannot be read as one (Admin 049 rule). The look is the inspector's too (user decision 2026-12-12): no overall Allowed or Denied tag or sentence, because the dots already say it; each rule has the path dot of the inspector, a white check on the allow color for Passed, a white cross on the deny color for Failed and an empty dashed dot for Not evaluated. A rule that cannot be evaluated blocks a real call, so it shows as Failed with "Could not evaluate:" and the missing name.
3. **No trace**: the screen does not refresh Investigate, the Inbox or the Overview after a test, because nothing changed (Backend 120 Implementation Decision 4).
4. **Permission**: the test follows the edit permission, like **Add rule** (Backend 120 Implementation Decision 11).
5. **Notice of what is not covered** (market practice: AWS says simulator results can differ from the live environment, IAM page above): under the result, the collapsed info of the rule editor (`limit-notes`, as "How limits count" in `ConditionEditor.tsx`) titled "Only the rules are tested" (user decision 2026-12-12); opened, it lists the items that the backend returns.
6. **Design system**: existing tokens, fields and buttons of the rule editor; no new component when one exists (follow existing screen patterns). File size near 300 lines is a sign to split.

### Open questions (decisions of the user)

**Q1. The name of the feature.** A name needs the user's approval. Candidates from the market: "Test bench" (Verified Permissions), "Policy simulator" (AWS, Google), "Playground" (agentgateway, OPA, Cedar).

1. **Test rules** — plain, says what it does on this panel.
2. **Simulate a call** — closer to the cloud simulators; "call" may suggest the tool runs.
3. **Rule playground** — the term of agentgateway and OPA; sounds like a separate tool.

➡️ Recommendation: 1.

Answered (user approval 2026-12-12): 1, **Test rules**.

**Q2. Where the test lives.** Market: Verified Permissions, the IAM simulator and the agentgateway playground are separate pages; the OPA and Cedar playgrounds put input and policy side by side.

1. A section of the tool panel under the rules, which tests all the rules of the link and includes the rule open in the editor. Consequence: the author never leaves the link; the panel gets longer.
2. A tab inside the rule editor, for the rule being edited only. Consequence: closest to writing; does not show the order with the other rules.
3. A separate page for any link. Consequence: room for many inputs; far from the rule.

➡️ Recommendation: 1, with a link from the review panel to the tool panel of a changed rule.

Answered (user approval 2026-12-12): 1, a section of the tool panel under the rules. Changed at implementation (2026-12-12): the section sits above the rules, in its own bordered block, so it is seen without scrolling past every rule. Collapsed by default, the block shows only **Run test**; Run test opens the sample form, and a chevron closes it.

**Q3. Layout prototype.** The Admin flow asks, after the grilling, whether a screen changes and makes a prototype only on a yes (AGENTS.md, Visual Specification).

1. Prototype the test area under `/prototype` before the specification is approved. Consequence: the layout is agreed on screen; one more step.
2. No prototype; the implementation follows the existing panel patterns. Consequence: faster; layout settled in the branch.

➡️ Recommendation: 1.

Answered (user approval 2026-12-12): 1, prototype `/prototype/rule-test`, layout approved.

The open questions of Backend 120 (scope, attribute values, earlier totals, comparison with what is in effect, saved samples, replay) change this screen too: with comparison, the result is one list, the proposal, with no result heading: the state of each rule already gives it. When the rules in effect decide the same sample differently, a chip above the list names their result (**Was allowed**, **Was denied**), and a rule the proposal adds is marked **New**. Nothing else of the rules in effect is shown: two columns repeated the same rules (decided 2026-12-12, at implementation).

---

## Testing Decisions

### Unit & Profile Tests

- None: this module has no automated tests (AGENTS.md, Verification).

### Integration & Contract Tests

- `npm run check` and `npm run build`.

### Error Safety & UI Tests

- The functional test in the built-in browser on the demo instance, below. Error states: a 400 for a rule the save would refuse shows the backend message next to the rule; a network error keeps the form values.

### Regression Tests

- The rule editor, **Add to proposal**, the review panel and the decision inspector behave as before.

---

## Acceptance Criteria

- [x] 1. The test area shows one input per argument, trusted attribute and limit line that the rules read. Evidence: S1; every argument of the schema is listed, the ones the rules read first (Implementation Decision 1, 2026-12-12).
- [x] 2. The result lists each rule in order with its state, reason, failed clause and usage value, in the decision inspector's words.
- [x] 3. The rule open in the editor is tested before it is added to the proposal.
- [x] 4. Schema mismatches and evaluation errors are shown by name, never as a pass.
- [x] 5. The notice of what the test does not cover is shown with every result.
- [x] 6. A test leaves no trace in Investigate, the Inbox, the Overview or the events export. Evidence: S1 (Overview 24 calls before and after, no API log line); the rule tester has no trace, usage, signal or outbox port (Backend 120, code inspection).
- [x] 7. The open questions here and in Backend 120 are answered by the user before approval.
- [x] 8. Functional test: [071-2026-12-12-test-rules-against-a-sample-call](functional-tests/071-2026-12-12-test-rules-against-a-sample-call.md). Evidence: S1 to S5 passed 2026-12-12.
- [x] 9. `npm run check` and `npm run build` pass. Evidence: both pass on the branch, 2026-12-12.

---

## Out of Scope

- Everything Backend 120 puts out of scope.
- Changes to the decision inspector, Investigate or Report-only.
- A test for harness login, delegation consent or the token exchange.

---

## Further Notes

- Origin: comparison with agentgateway's CEL playground (2026-12-11). Permit.io is not used as a reference.
- Documentation check at implementation: the public Rules page in both languages (a new section and a screenshot from the demo instance), and `backend/PRODUCT.md`.
