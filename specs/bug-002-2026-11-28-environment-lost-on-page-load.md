# Specification: The Selected Environment Is Lost on a Page Load

- **Specification ID**: bug-002
- **Date**: 2026-11-28
- **Slug**: environment-lost-on-page-load
- **Status**: Waiting Approve
- **Owner**: Admin shell (header and routing)
- **Related Specification**: [059 — Slack Integration](059-2026-11-15-slack-integration.md)

---

## Context & Background

The environment selector of the header chooses the environment of every screen. A full page load opens the first environment of the workspace (Sandbox in the Acme demo); the module `AGENTS.md` documents it as a step of the functional test. The link of a Slack message already opens the workspace and the environment of its signal (Admin 059).

---

## Problem Statement

### 1. Every page load opens Sandbox

Functional test of 2026-11-28 on the demo instance: each navigation that loads the page (an address typed or pasted, a refresh, a new tab) opened Sandbox, and the administrator had to switch to Production again each time.

### 2. A link to a Production agent fails

`/access?agent_id=<a Production agent>` opened in Sandbox and showed "Agent details are unavailable" with Retry.

---

## Solution

The address of a screen carries its environment, so a page load, a refresh or a shared link opens the same environment.

---

## User Stories

- [x] 1. As a workspace administrator, I want a refresh to keep my environment, so that I do not switch again after each load.
- [x] 2. As a workspace administrator, I want a link that I share to open the agent in its environment.

---

## Implementation Decisions

1. **The environment in the address** (market practice): management consoles keep the scope of a screen in its URL, such as `?project=` in the Google Cloud console and `?region=` in the AWS console, so that a reload and a shared link open the same scope.

2. **Without the environment in the address** (user decision 2026-11-28): a typed root address opens the last environment chosen in this browser, as both consoles above do. Not chosen: the first environment of the workspace, as today.

---

## Testing Decisions

The Admin has no automated tests (AGENTS.md, Verification). Functional test file: `specs/functional-tests/bug-002-2026-11-28-environment-lost-on-page-load.md`, on the demo instance.

---

## Acceptance Criteria

- [x] 1. A refresh keeps the environment. — Functional test S1 and S3.
- [x] 2. A link to an agent of Production opens it in Production. — Functional test S2.
- [x] 3. `npm run check` and `npm run build` pass. — Both run on this branch.
- [x] 4. The step of the module `AGENTS.md` that says a page load opens Sandbox is updated. — Local Functional Test, step 5.
- [x] 5. Functional test: [bug-002-2026-11-28-environment-lost-on-page-load.md](functional-tests/bug-002-2026-11-28-environment-lost-on-page-load.md) — S1, S2 and S3 passed.

---

## Out of Scope

- The workspace selection.
