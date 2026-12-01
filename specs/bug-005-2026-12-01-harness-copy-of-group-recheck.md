# Specification: Harness Login Copy Says a Group Removal Waits for 24 Hours Without Use

- **Specification ID**: bug-005
- **Date**: 2026-12-01
- **Slug**: harness-copy-of-group-recheck
- **Status**: Implemented
- **Owner**: Access (agent Harness login card), Identity providers (Harness login section), Investigate
- **Visual reference**: [prototype folder](prototypes/bug-005-2026-12-01-harness-copy-of-group-recheck/), page `/prototype/harness-copy`: it shows the new texts, outlined, on the real screens with the demo data, from Overview, until the next full page load. Paths: Access, refunds-assistant, the Acme Identity node, Harness login; Access, Integrations, Identity providers, Edit Acme Identity, Harness login; Investigate, Token exchanges, Reason Person not in an allowed group or Groups could not be read, View; Overview, Inbox, Type Token exchange denied.
- **Related Specification**: [Backend 114 — Group Eligibility Re-checked at the Harness Refresh](../../backend/specs/114-2026-11-30-group-eligibility-recheck-at-refresh.md), [Admin 036 — Interactive Harness Access](036-2026-11-03-interactive-harness-access.md), [Admin 065 — Generic OIDC Connection](065-2026-11-25-generic-oidc-connection.md)

---

## Context & Background

Backend 114 (Implemented) re-reads the groups of a person through the IdP adapter at a harness refresh when the last group read of that person on the connection is older than one hour. A person in no eligible group loses the consent and its grants, and the refusal is recorded with `no_group`. A directory failure refuses the refresh with the new exchange reason `group_directory_unavailable` and revokes nothing. Generic OIDC connections without a directory are not re-checked: their grant ends 24 hours after the login (Backend 106). Backend 114 Further Notes ask the Admin to change its copy.

---

## Problem Statement

### 1. The agent Harness login card states the old window

For a connection with a directory (Keycloak, Okta, Microsoft Entra ID, Google Workspace), the card says "Removing someone from a group in {IdP} does not cut access at once. It ends after 24 hours without use or when the consent ends." (Admin 036 section 1, item 7). Since Backend 114 the removal ends the consent at the first refresh one hour or more after the last group read.

### 2. The identity provider Harness login section says the groups are read at login only

"At each login, Xokepoint reads the groups of the person from the directory…" (Admin 036 section 2, item 5) omits the read at refresh and the refusal on a directory failure. The text also names the product, which Admin copy never does.

### 3. Investigate has no words for `group_directory_unavailable`

The reason has no short label, no text, no hint and no fix link. The filter of reasons does not list it.

### 4. Investigate reads `no_group` as a login refusal only

Its text starts with "Harness login:", and What the client got says "A refused page with the reference code". A `no_group` of a refresh returns `invalid_grant` with the reference code in the OAuth error description. The exchange API does not say whether a refusal came from a login or a refresh.

---

## Solution

1. **Agent Harness login card**, connection with a directory: "{IdP} is read again at a harness refresh when the groups of the person were last read more than one hour ago. A person removed from every group above then loses the consent and their machines. To cut access now, block the person." The Generic OIDC text is unchanged. The hint under the group picker, "Groups of the {IdP} directory. Membership is read at each login.", becomes "Groups of the {IdP} directory. Membership is read at each login, and again at a harness refresh after one hour."
2. **Identity provider Harness login section**: "At each login, and at a harness refresh when the last read is older than one hour, the platform reads the groups of the person from the directory, with the {client} above. {Permission sentence, unchanged.} If the directory does not answer at a refresh, the refresh is refused and the consent stays. Check connection tells you when the permission is missing." The help of the section title says "The platform is an OIDC client here" in place of "Xokepoint is an OIDC client here" (formal review, user decision 2026-12-01).
3. **`group_directory_unavailable` in Investigate and the Inbox**:
   - short label: "Groups could not be read";
   - text: "The groups of the person could not be read from the directory at a harness refresh. The consent stays." (the first sentence is the description of the decision trace API);
   - hint: "Check that the directory of this identity provider answers and that Check connection passes. The person logs in again once it answers.";
   - fix link: "Open the identity provider", to Identity providers;
   - What the client got: `invalid_grant` (the default).
4. **`no_group` text**: "The person is not in an eligible group of an agent of this harness, at a harness login or at a refresh." What the client got: "A refused page at a login, or invalid_grant at a refresh, with the reference code".

---

## User Stories

- [x] 1. As a workspace administrator, I want the Harness login card to say when a group removal takes effect, so that I know when to block a person instead.
- [x] 2. As a workspace administrator, I want the identity provider Harness login section to say when the directory is read and what a directory failure does, so that I grant the directory client the right permission and know why a harness stops.
- [x] 3. As a security reviewer, I want a refresh refused by a directory failure to have its own words in Investigate and the Inbox, so that I tell it apart from a person who left the groups.

---

## Implementation Decisions

1. **Copy**: Solution 1 to 4. Wording is a trivial choice (AGENTS.md, Decisions); the user can change it in one line.
2. **No product name**: the identity provider section says "the platform".
3. **No login or refresh field**: the Admin does not tell a `no_group` of a login from one of a refresh; the text covers both. A field in the exchange API is out of scope.

---

## Testing Decisions

The Admin has no automated tests (AGENTS.md, Verification). Functional test file: `specs/functional-tests/bug-005-2026-12-01-harness-copy-of-group-recheck.md`, on the demo instance. The coding harness test with the real Claude Code CLI (`dev-infra/functional-tests/harness-cli.md`) passed scenario A6 on 2026-12-01 for Backend 114 with the same backend; this change sends no new request, so it is not run again.

---

## Acceptance Criteria

- [x] 1. The agent Harness login card of a Keycloak connection shows the text of Solution 1; a Generic OIDC connection keeps its text. — Functional test S1.
- [x] 2. The Harness login section of the Keycloak identity provider shows the text of Solution 2, without the product name, also in the help of the section title. — Functional test S2.
- [x] 3. Investigate lists "Groups could not be read" in the reason filter of token exchanges, and a `group_directory_unavailable` exchange shows the text, hint and fix link of Solution 3. — Functional test S3.
- [x] 4. A `no_group` exchange shows the text and What the client got of Solution 4. — Functional test S3; the Inbox item shows the new text too.
- [x] 5. `npm run check` and `npm run build` pass. — Both run on this branch.
- [x] 6. Functional test: [bug-005-2026-12-01-harness-copy-of-group-recheck.md](functional-tests/bug-005-2026-12-01-harness-copy-of-group-recheck.md) — S1, S2 and S3 passed.

---

## Out of Scope

- A field in the exchange API that tells a login from a refresh.
- The Generic OIDC text of the Harness login card.
- Admin 036, an Implemented record: this specification supersedes its two texts.
