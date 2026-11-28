# Specification: Grants of Removed Tools Are Hidden and Can Not Be Removed

- **Specification ID**: bug-001
- **Date**: 2026-11-28
- **Slug**: grants-of-removed-tools
- **Status**: Waiting Approve
- **Owner**: Access (permission editor)
- **Related Specification**: [057 — Tool Review History](057-2026-11-15-tool-review-history.md)

---

## Context & Background

Tool discovery marks a tool that the MCP server no longer offers as Removed and Disabled, and creates the Inbox signal "Tool discovery found changes" with the number of removed tools. A disabled tool can not be called. When a tool with the same name comes back, the review shows "Granted to N agents in their published permissions" and keeps the tool disabled until the administrator chooses Keep disabled or Trust this change.

---

## Problem Statement

### 1. The grants of a removed tool are invisible

Functional test of 2026-11-28 on the demo instance (Acme Billing with 60 extra tools, granted to `refunds-assistant`, then removed from the server): after the discovery, the published permission document of the agent still has the 60 grants. The permission graph and Manage tools do not show them, but the tool counter next to Manage tools shows 66 instead of 6.

### 2. They can not be removed

No screen lists them, so the administrator can not remove them. A publish of another change keeps them in the document.

### 3. The agent can no longer be published

The publication checks that each granted tool is a reviewed tool of the catalog (Backend 033). With the grants of removed tools in the document, every later publish of the agent fails with "Check the selected subjects, the reviewed tools, the resource types, the rules and their bindings." Found on 2026-11-28 on the demo instance: adding a service to the delegation of `refunds-assistant` could not be published. The administrator can not fix it from the Admin.

---

## Solution

The permission editor shows the grants of removed tools and lets the administrator remove them. A returning tool keeps today's review, which already shows its grants and keeps it disabled until the administrator decides.

---

## User Stories

- [x] 1. As a workspace administrator, I want to see the grants of tools that the server no longer offers, so that I know what the agent keeps.
- [x] 2. As a workspace administrator, I want to remove those grants, so that a returning tool starts from nothing when I choose.
- [x] 3. As a workspace administrator, I want the tool counter to match the tools that I see.

---

## Implementation Decisions

1. **Keep, show, let remove** (market practice): Google Cloud IAM keeps the bindings of a deleted principal, marked `deleted:` with its unique ID, shows them in the policy, does not apply them to a new principal with the same name, and lets the administrator remove them ([Principal identifiers, deleted principals](https://cloud.google.com/iam/docs/principal-identifiers)). Here, the returning-tool review already plays the role of the unique ID: the grant does not run until the administrator trusts the tool again.

2. **Where they show** (user decision 2026-11-28): in Manage tools, in a group "No longer on the server", with a remove action for each tool. Not chosen: a dimmed tool node in the permission graph.

3. **Remove asks first** (user decision 2026-11-28): the remove action opens the same confirmation as Remove access in the panel of a tool, and the grant leaves the draft only after Remove access.

---

## Testing Decisions

The Admin has no automated tests (AGENTS.md, Verification). Functional test file: `specs/functional-tests/bug-001-2026-11-28-grants-of-removed-tools.md`, on the demo instance.

---

## Acceptance Criteria

- [x] 1. The grants of a removed tool are listed in the permission editor. — Functional test S1.
- [x] 2. The administrator removes them and publishes; the document no longer has them. — Functional test S2.
- [x] 3. The tool counter counts only the tools that the editor shows. — Functional test S1; the graph uses the same rule.
- [x] 4. `npm run check` and `npm run build` pass. — Both run on this branch.
- [x] 5. Functional test: [bug-001-2026-11-28-grants-of-removed-tools.md](functional-tests/bug-001-2026-11-28-grants-of-removed-tools.md) — S1, S2 and S3 passed.
- [x] 6. The remove action asks for confirmation; Cancel keeps the grant. — Functional test S3.

---

## Out of Scope

- The returning-tool review, which already shows the grants.
- Removing grants automatically at discovery.
