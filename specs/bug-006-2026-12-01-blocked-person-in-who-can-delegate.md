# Specification: A Blocked Person Stays Selectable in Who Can Delegate

- **Specification ID**: bug-006
- **Date**: 2026-12-01
- **Slug**: blocked-person-in-who-can-delegate
- **Status**: Implemented
- **Owner**: Access (identity provider side panel of an agent)
- **Visual reference**: [prototype folder](prototypes/bug-006-2026-12-01-blocked-person-in-who-can-delegate/), page `/prototype/blocked-delegate`: an overlay on the real side panel with the demo data, until the next full page load. Path: Access, refunds-assistant, the Acme Identity node.
- **Related Specification**: [Admin 036 — Interactive Harness Access](036-2026-11-03-interactive-harness-access.md), [Admin 048 — Relation Side Panel](048-2026-11-06-relation-side-panel.md), [Backend 045 — Interactive Agent Login](../../backend/specs/045-2026-11-03-interactive-agent-login.md)

---

## Context & Background

The side panel of an identity provider of an agent has the list Who can delegate and, below it, the Harness login card with Blocked. Blocking a person removes their delegation from the draft (Backend 045 Administration API 4), and the draft sent at publish drops every delegation of a blocked person.

---

## Problem Statement

### 1. The list does not know who is blocked

After a block, the person stays in Who can delegate as an ordinary, enabled checkbox. Reproduced on the demo instance on 2026-12-01: refunds-assistant, Acme Identity, Bruno Costa and Camila Rocha blocked, both enabled and without a mark in the list.

### 2. A check that publish discards

Checking a blocked person, or Select all, adds a delegation to the draft and to the count "N of M". Publish drops it without a word, so the published revision differs from what the administrator saw.

---

## Solution

1. A blocked person stays in the list, with the checkbox disabled and a Blocked chip (user decision 2026-12-01). The chip tooltip: "Blocked on this agent. Unblock them in Harness login to let them delegate."
2. Select all skips blocked people, and the section count and "N of M" count only people who can delegate.
3. Unblock enables the checkbox again, unchecked: it does not restore the earlier delegation.

---

## User Stories

- [x] 1. As a workspace administrator, I want a blocked person marked in Who can delegate, so that I know why I can not select them.
- [x] 2. As a workspace administrator, I want what I select to be what is published, so that the published revision matches the draft I reviewed.

---

## Implementation Decisions

1. **Presentation** (user decision 2026-12-01): disabled row with a Blocked chip, not hidden.
2. **Source of truth**: the blocked list of the draft, for the issuer of the panel.
3. **Wording** of the chip and tooltip is a trivial choice (AGENTS.md, Decisions).

---

## Testing Decisions

The Admin has no automated tests (AGENTS.md, Verification). Functional test file: `specs/functional-tests/bug-006-2026-12-01-blocked-person-in-who-can-delegate.md`, on the demo instance.

---

## Acceptance Criteria

- [x] 1. After Block, the person shows disabled with the Blocked chip in Who can delegate, in the same draft. — Functional test S1.
- [x] 2. Select all does not check a blocked person, and the counts leave them out. — Functional test S1.
- [x] 3. Unblock enables the row again, unchecked. — Functional test S2.
- [x] 4. `npm run check` and `npm run build` pass. — Both run on this branch.
- [x] 5. Functional test: [bug-006-2026-12-01-blocked-person-in-who-can-delegate.md](functional-tests/bug-006-2026-12-01-blocked-person-in-who-can-delegate.md) — S1 and S2 passed.

---

## Out of Scope

- Blocking a service.
- The Blocked list of the Harness login card.
