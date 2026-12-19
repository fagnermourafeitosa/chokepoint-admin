# Specification: The First Workspace Screen Sends No Workspace Slug

- **Specification ID**: bug-007
- **Date**: 2026-12-18
- **Slug**: first-workspace-without-slug
- **Status**: Implemented
- **Owner**: Auth (first workspace onboarding)
- **Related Specification**: [Admin 072 — One MCP URL for All the Servers](072-2026-12-12-one-mcp-url.md), [Admin 005 — First Workspace Onboarding](005-2026-10-24-first-workspace-onboarding.md), [Admin 052 — First-access Onboarding](052-2026-11-12-first-access-onboarding.md), [Backend 119 — One MCP URL for All the Servers of an Agent](../../backend/specs/119-2026-12-11-one-mcp-url-for-all-servers.md)

---

## Context & Background

Backend 119, Implementation Decision 18, made the workspace slug part of the creation: `POST /api/v1/workspaces` takes `{ name, slug }`, and a slug outside the format (lowercase letters, digits and hyphens, starting with a letter, 1 to 32 characters) or the reserved `demo` is a 400. Admin 072, Implementation Decision 7, added the Workspace slug field to Create workspace.

The Admin has two places that create a workspace:

1. **Create workspace**, the dialog of the Workspaces page of the account. Admin 072 added the slug field here.
2. **Create your workspace**, the page `/onboarding/workspace` that a new account sees right after sign-up (Admin 005, Admin 052). It has its own form and its own request. Admin 072 did not change it.

Both went to production on 2026-12-12.

---

## Problem Statement

### 1. A new account cannot create its first workspace

The onboarding page sends `{ name }` without `slug`. The backend answers 400, and the page shows "The workspace could not be created. Check your access and try again." No new account can finish onboarding.

Seen in production on 2026-12-19 (UTC): the new account signed in at 01:16:26 (`platform login succeeded`), then `POST /api/v1/workspaces` answered 400 at 01:17:05 and at 01:17:10 (Envoy access log). The account has its platform user and its enrollment with no workspace.

### 2. The functional test never ran the onboarding page

The functional test of Admin 005, scenario S2 (First workspace), was never run: it was `blocked` because it needed a new platform user. The demo instance creates the workspace Acme through the API with a slug (`populate.py`), so no functional test went through the onboarding page after Backend 119.

---

## Solution

Reopened on 2026-12-19 by the user: the slug is implicit. The first version showed a Workspace slug field on the onboarding page; the user decided that the page shows no slug field.

1. The onboarding page has Workspace name only. The slug comes from the name, by the pre-fill rule of Admin 072 (`keyFromName`), and is never typed. Below Workspace name, the help "Developers connect to `<origin>/mcp/<slug>/<environment>`. The slug cannot change after the workspace is created." shows the slug that the name gives.
2. The page sends `{ name, slug }`. When the backend answers 409 `slug_in_use`, the page appends a hyphen and 4 random lowercase letters or digits to the slug (the slug cut to 27 characters, so the result stays within 32) and sends again, with no message. The slug `demo`, which is reserved, gets the same suffix before the first request. A name that gives no slug (no letter in it) uses `workspace` as the slug.
3. The idempotency key changes with each slug sent and when the name changes; a new submit with the same name reuses the last slug and key.
3. The demo instance can stop after the sign-up of Beatriz, so the onboarding page runs with the seed user, from a reset, without a new platform user.

---

## Practical Gains & Operational Outcomes

1. **Onboarding works again**:
   - *Before*: every new account stops at the onboarding page with an error that blames its access.
   - *Now*: a new account creates its first workspace and chooses its slug.

2. **The onboarding page is tested**:
   - *Before*: the first-workspace scenario was blocked and never ran.
   - *Now*: the scenario runs on the demo instance with Beatriz, and its pass is required to accept this specification.

---

## User Stories

- [x] 1. As a new administrator, I want to create my first workspace right after sign-up, so that I can start configuring my agents.
- [x] 2. As a new administrator, I want the slug of my first workspace to come from its name without a field to fill, so that the MCP URL of my developers names my company and a slug in use never stops me.
- [x] 3. As a maintainer, I want the first-workspace scenario to run on the demo instance with the seed user, so that a change to workspace creation cannot break onboarding without a test failing.

---

## Implementation Decisions

1. **Slug from the name.** The onboarding page uses `keyFromName` of Admin 072 and no slug field (Solution item 1).
2. **Collision.** A 409 `slug_in_use` is retried with the 4-character suffix, up to 3 times; after the third, the page shows "The workspace could not be created. Check your access and try again." Any other 409 keeps the behavior of Admin 005: refresh the workspaces. The other errors keep the current text.
3. **Submit guard.** A submit with an empty name sends nothing.
4. **Demo instance.** `populate.py --until signup` runs the Keycloak step and the sign-up of Beatriz, then stops. A later `populate.py` finds the workspace Acme by name and builds the rest on it. `second_admin.py` signs up a second platform admin, Diego Ramos, without a workspace, for a slug in use (user consent 2026-12-18); `reset.sh --yes` deletes him.
5. **Wording** is a trivial choice (AGENTS.md, Decisions): the texts are those of Admin 072.
6. **The dialog of the Workspaces page** (Admin 072) keeps its slug field; this specification changes only the onboarding page.

---

## Testing Decisions

The Admin has no automated tests (AGENTS.md, Verification). Functional test file: `specs/functional-tests/bug-007-2026-12-18-first-workspace-without-slug.md`, on the demo instance, from a reset, with Beatriz.

Scenario S2 of the functional test of Admin 005 described the old onboarding without a slug: it now points to this file (AGENTS.md, Functional Test Files: a newer specification rewrites the scenarios it changes).

---

## Acceptance Criteria

- [x] 1. The onboarding page shows Workspace name and, below it, the help with the slug that the name gives; it has no slug field. — Functional test S1.
- [x] 2. Create workspace on the onboarding page sends `{ name, slug }` with the slug of the name and creates the workspace with that slug; Sandbox and Production come from the backend. — Functional test S1 (201, slug acme).
- [x] 3. A slug that another workspace uses is sent again with a hyphen and 4 random characters, and the workspace is created with no message; `demo` gets the suffix before the first request. — Functional test S1 (demo-lobs shown and created) and S2 (409, then 201 with acme-or73, and acme-iky6 after the review fix).
- [x] 4. `populate.py --until signup` stops after the sign-up, and a later `populate.py` builds Acme on the workspace created in the onboarding page. — Functional test S3.
- [x] 5. **Required:** the first-workspace scenario runs on the onboarding page from a reset of the demo instance, with Beatriz and no new platform user, and passes. This specification does not go to Waiting Approve without it. — Functional test S1, from `reset.sh --yes`.
- [x] 6. `npm run check` and `npm run build` pass. — Both run on this branch.
- [x] 7. Functional test: [bug-007-2026-12-18-first-workspace-without-slug.md](functional-tests/bug-007-2026-12-18-first-workspace-without-slug.md) — S1, S2 and S3 passed on 2026-12-19.

---

## Out of Scope

- The text "Check your access and try again." for errors other than the slug.
- The login of an account that verified its e-mail outside the sign-up (the Keycloak flow that ends in the account console).
- The deploy to production.

---

## Further Notes

Admin 072 marked "Create workspace pre-fills the slug, checks its format and sends it at creation" as met, with the dialog of the Workspaces page only. Admin 072 is Implemented and stays as written; this specification records the gap.
