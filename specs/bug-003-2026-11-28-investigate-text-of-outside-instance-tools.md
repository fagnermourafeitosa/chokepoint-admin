# Specification: Investigate Has No Text for a Tool Outside the Instance Tools

- **Specification ID**: bug-003
- **Date**: 2026-11-28
- **Slug**: investigate-text-of-outside-instance-tools
- **Status**: Waiting Approve
- **Owner**: Investigate
- **Related Specification**: [Backend bug-001 — The Tools Named in a Token Also Limit Its Calls](../../backend/specs/bug-001-2026-11-28-token-tool-list-on-calls.md)

---

## Context & Background

Backend bug-001 adds the deny reason `outside_instance_tools`: the agent instance named some tools in its token, and the call is for another tool. The PDP denies it before the relations, with the step `instance_tools` failed and the later steps not evaluated. Report-only records it as would deny.

---

## Problem Statement

### 1. The reason has no text

Investigate shows each deny reason with a short text (Admin 030 section 2). `outside_instance_tools` has none, so the decision list, the decision panel and the Inbox signal of Report-only show the raw description of the API instead of the text that the user decided.

### 2. The step has no name

The step `instance_tools` has no label, so the steps of the decision show "instance tools", a name that the user did not approve.

---

## Solution

1. The reason text is "The agent is not authorized to call this tool." (Backend bug-001 Implementation Decision 5, user decision 2026-11-28). The token stays out of the wording.
2. The step label is "Tool authorization" (user decision 2026-11-28).
3. The reason has no action: nothing in the Admin changes the tools that an agent instance names in its token.

---

## User Stories

- [x] 1. As a security reviewer, I want a call outside the tools of the agent instance to show why it was denied, in the words of the product.

---

## Implementation Decisions

1. **Text and step name** (user decisions 2026-11-28): see Solution 1 and 2.

---

## Testing Decisions

The Admin has no automated tests (AGENTS.md, Verification). Functional test file: `specs/functional-tests/bug-003-2026-11-28-investigate-text-of-outside-instance-tools.md`, on the demo instance with the API of Backend bug-001.

---

## Acceptance Criteria

- [x] 1. A decision with `outside_instance_tools` shows "The agent is not authorized to call this tool." in the list and in the decision panel. — Functional test S1.
- [x] 2. Its steps show "Tool authorization" as failed and the later steps as not evaluated. — Functional test S1.
- [x] 3. `npm run check` and `npm run build` pass. — Both run on this branch.
- [x] 4. Functional test: [bug-003-2026-11-28-investigate-text-of-outside-instance-tools.md](functional-tests/bug-003-2026-11-28-investigate-text-of-outside-instance-tools.md) — S1 passed.

---

## Out of Scope

- The text of `tool_suspended`, which still says "blocked before the PDP"; it changes with the documentation at deploy.
