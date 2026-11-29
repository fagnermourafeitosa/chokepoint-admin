# Specification: Investigate Says a Suspended Tool Is Blocked Before the PDP

- **Specification ID**: bug-004
- **Date**: 2026-11-28
- **Slug**: investigate-text-of-suspended-tool
- **Status**: Implemented
- **Owner**: Investigate
- **Related Specification**: [Backend 110 — Suspension and Tool Listing Decided by the PDP](../../backend/specs/110-2026-11-28-suspension-and-tool-listing-in-the-pdp.md), [bug-003 — Investigate Has No Text for a Tool Outside the Instance Tools](bug-003-2026-11-28-investigate-text-of-outside-instance-tools.md)

---

## Context & Background

Backend 110 moved the check of a suspended tool from the PEP to the PDP: the suspension is the first check of the tool decision, and it blocks in every mode. bug-003 left the text of the reason `tool_suspended` for the deploy of Backend 110 (bug-003 Out of Scope).

---

## Problem Statement

### 1. The text names the old place of the check

Investigate shows `tool_suspended` as "The tool is suspended for this agent (blocked before the PDP).". The PDP decides it now, so the parenthesis is false. The text of `tool_not_reviewed` keeps its parenthesis: the PEP still blocks a tool that is not reviewed before the PDP.

---

## Solution

1. The reason text is "The tool is suspended for this agent.", the description that the decision trace API already returns for the reason.
2. The comment of the steps before the decision names the PEP checks only; the suspension step keeps its place in the set, because the evidence has it only when it failed (Backend 110).

---

## User Stories

- [x] 1. As a security reviewer, I want the reason of a suspended tool to say what happened without naming a check order that is no longer true.

---

## Implementation Decisions

1. **Text** (user decision 2026-11-28, at the deploy of Backend 110): see Solution 1.

---

## Testing Decisions

The Admin has no automated tests (AGENTS.md, Verification). Functional test file: `specs/functional-tests/bug-004-2026-11-28-investigate-text-of-suspended-tool.md`, on the demo instance.

---

## Acceptance Criteria

- [x] 1. A decision with `tool_suspended` shows "The tool is suspended for this agent." in the list and in the decision panel. — Functional test S1.
- [x] 2. `npm run check` and `npm run build` pass. — Both run on this branch.
- [x] 3. Functional test: [bug-004-2026-11-28-investigate-text-of-suspended-tool.md](functional-tests/bug-004-2026-11-28-investigate-text-of-suspended-tool.md) — S1 passed.

---

## Out of Scope

- The text of `tool_not_reviewed`.
