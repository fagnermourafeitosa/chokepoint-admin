# Specification: First Access on the Demo


- **Specification ID**: 069
- **Date**: 2026-12-09
- **Slug**: first-access-on-the-demo
- **Status**: Waiting Approve
- **Owner**: Admin — Overview, onboarding, account area
- **Related Specification**: [052 — First-access Onboarding](052-2026-11-12-first-access-onboarding.md) (superseded in part), [051 — Account Area](051-2026-11-11-account-area.md), [Backend 117 — Demo Environment of the First Workspace](../../backend/specs/117-2026-12-09-demo-environment-of-the-first-workspace.md), [Backend 085 — First-workspace Sample](../../backend/specs/085-2026-11-12-first-workspace-sample.md), [070 — Workspace Permissions in the Admin](070-2026-12-09-workspace-permissions.md), [029 — Agent Identity and Chokepoint Token Setup](029-2026-10-31-agent-identity-and-chokepoint-token-setup.md)
- **Visual reference**: prototype [`specs/prototypes/069-2026-12-09-first-access-on-the-demo/`](prototypes/069-2026-12-09-first-access-on-the-demo/), pages `/prototype/tour` (the tour, animated), `/prototype/demo-tour` (its stops side by side), `/prototype/first-steps`, `/prototype/first-call` and `/prototype/first-server`

---

## Context & Background

Since Admin 052 and Backend 085 (2026-11-12), the creation of the first workspace fills its Sandbox with a sample (the identity connection `Sample Identity`, the MCP server `Sample Billing`, the context source `Sample Employee Directory`, the agent `refunds-assistant`, its permissions and a few calls), and a guided tour of 11 stops runs over that Sandbox.

The public demo workspace of Backend 107 and Admin 066, with its published read-only login, stays as it is.

---

## Problem Statement

### 1. The sample fills the Sandbox where the person sets up their own work

The sample and the person's own records share the Sandbox: the person must tell them apart, and the Inbox and the Overview of the Sandbox count calls that nobody of the customer made. Seen in production on 2026-11-30 with a real sign-up.

### 2. The first access does not lead to the person's own setup

After the tour, nothing says what to do to connect their own MCP server, nor what is already done.

### 3. The first value comes late

Reaching a first call of one's own takes five steps of setup. The tour must show the product working before any of them.

---

## Solution

1. The first workspace gets a third environment, Demo, beside Production and Sandbox, filled with the sample. Sandbox and Production start empty (Backend 117).
2. After the creation of the first workspace, the tour opens by itself on the Demo environment, on its real screens. Its first stop opens the environment selector and shows the three environments.
3. An environment without a first call shows the guide of the first steps in place of the Overview: connect the first MCP server, the identity provider, an agent, approve its permissions, and make the first call, from Claude Code or from a service. Each step is marked from the real state of the environment.
4. The connection of an MCP server has a quick setup: an example server per framework with the issuer, the JWKS and the audience of the environment in place.
5. The first call opens a dialog with the Claude Code command and a service example, with the values of the environment in place.

---

## User Stories

- [ ] 1. As a person who just signed up, I want to see the product working with examples, so that I understand it before I set up anything.
- [ ] 2. As a person who just signed up, I want my Sandbox and Production without examples, so that every record and alert there is mine.
- [ ] 3. As a new administrator, I want to see the next step of my setup and what is already done, so that I reach the first call.
- [ ] 4. As a new administrator, I want a server example that already has the values of my environment, so that my MCP server accepts the token on the first discovery.
- [ ] 5. As a developer, I want the first call from Claude Code or from my service, so that I reach it with the client I really use.

---

## Implementation Decisions

1. **The sample goes into a Demo environment** (user, 2026-12-09). The first workspace has three environments: Production, Sandbox and Demo. The sample of Backend 085 fills Demo; Sandbox and Production start empty (Backend 117). How Demo is managed and deleted is decided later (user, 2026-12-09).
2. **The tour runs on the Demo environment** (user, 2026-12-09) and opens by itself after the first workspace is created. Its stops keep the targets of Admin 052 and speak of the Demo environment of the person's workspace; the Claude Code stop logs in as the sample person `ana`, password `123` (Backend 085). The last stop, or Skip, goes to the Sandbox.
3. **The first stop shows the three environments** (user, 2026-12-09). It opens the environment selector on Demo, "Three environments": "Demo has examples to explore. Sandbox is for trying your own setup. Production is for your real setup." The second stop is "Your workspace": "You are in the Demo environment of your workspace. It already has an identity provider, an MCP server, an agent with rules, and calls." The last stop is "Now your setup": "Your environments start empty. Start with your first MCP server.", with the button "Start my setup". Labels approved by the user.
4. **The environment selector** (user, 2026-12-09). It lists Production, Sandbox and Demo, in that order, with Demo in light gray. Below them, a separator and "Manage environments…", which opens the detail of the open workspace in Account > Workspaces, where its environments are listed. Label approved by the user.
5. **A guide of the first steps, from the real state** (user, 2026-12-09). Each step is marked done when its record exists in the environment, in any browser. Not chosen: a checklist that the person marks by hand (the account checklist of Stripe, [Stripe, Account checklist](https://docs.stripe.com/get-started/account/checklist)); no checklist, only the empty states of each screen. Okta shows the same kind of guide to a new admin: five tasks, each marked when done, and the guide leaves the menu when all are done ([Okta, Get started with Okta](https://help.okta.com/oie/en-us/content/topics/security/admin-get-started.htm)).
6. **Where the guide shows** (user, 2026-12-09). An environment is empty until Investigate has its first allowed call: until then, Sandbox and Production show the guide in place of the Overview, and the Overview shows after it. Take the tour, the button at the bottom of the page, opens the guide while a step is open, and the guided tour once the five steps are done. The guide has no Hide; its header has "< Dashboard", back to the Overview. "All clear for now" is not shown in an empty environment. The guide does not show in Demo.
7. **The five steps** (user, 2026-12-09):

   | Step | Action | Done when |
   | :--- | :--- | :--- |
   | Connect your first MCP server | Connect MCP server | The environment has an MCP server with a reviewed tool. |
   | Connect your identity provider | Connect identity provider | The environment has an identity provider connection. |
   | Create an agent | Create agent | The environment has an agent. |
   | Approve its permissions | Open permissions | An agent has an approved permission. |
   | Make the first call | Make a call | Investigate has an allowed call, from a harness or from a token exchange. |

   The guide is "FIRST STEPS", "From your MCP server to the first call", "Each step is marked when it exists in this environment.", with "N of 5 done". Steps 2 and 3 speak of people and services. The current step has the primary button; a done step has a check and "Done".
8. **The first call, two ways in one step** (user, 2026-12-09). "Make a call" opens the dialog "Make the first call", "The call shows in Investigate, and the step is done.", with two inner tabs, Claude Code and Service, and the MCP server of the environment. Claude Code: the `claude mcp add` command with `--client-id` and the MCP URL of the server, then `/mcp` and the login with the identity provider, then a tool. Service: the agent, and a Python example that gets the service token with `client_credentials` from the identity provider, exchanges it with the key file of the agent (`private_key_jwt`, RFC 8693) and calls a tool through the platform (Backend 027, `presence: headless`). The footer has Close and Open Investigate. Labels approved by the user.
9. **Quick setup per framework** (user, 2026-12-09): Python (FastMCP) and TypeScript (official MCP SDK), the two most used SDKs for MCP servers; more frameworks later through the same component. The quick setup is in the connection dialog, under the three values, with a Framework select, and replaces its collapsed "Example: FastMCP" (Admin 029). This follows the quick setup per stack of Auth0, whose new tenant starts with the registration of the first application ([Auth0, Get started](https://auth0.com/docs/get-started)).
10. **Each empty screen has one obvious action** (market practice: one action to create the first item, and a line on what will appear, [Supademo, Onboarding UX best practices](https://supademo.com/blog/onboarding-ux-best-practices)).
11. **The guide and the tour follow the permissions of the workspace** (Admin 070; user, 2026-12-09). The steps of the guide create records, so only a person who can edit the workspace (`can_edit`) sees the guide; a viewer, the published login of the public demo included, sees the full Overview, as before. The tour stops on screens of Access and Investigate, so a member, who sees the dashboard only (no `can_view`), has no tour and no Take the tour. A person who cannot edit has no setup to start, so the tour leaves out "Now your setup" and ends with Done, the last button of the public demo tour. "Manage environments…" shows only to a person who manages the workspace (`can_manage`), who is the one who opens its detail. The Demo environment is linked to its workspace in the platform store, so every role of the workspace reaches it (Backend 116, Backend 117).

### Rejected options

- **No sample at all, and the tour on the shared public demo, read in the person's own session** (user, 2026-12-09). It needed a public read of the demo for every signed-in person (Backend 118, rejected) and a way in and out of a workspace that is not the person's.
- **Send the person to the published demo login.** It ends the person's own session: the session cookie is one per browser on the application host (`__Host-chokepoint_session`).
- **The sample in the Sandbox, as Admin 052** (user, 2026-12-09). It mixes the sample with the person's own setup.
- **An opt-in "load sample" button**, as the demo data of Grafana Cloud ([Grafana Cloud, Explore demo data](https://grafana.com/docs/grafana-cloud/learn-and-build/get-started/set-up-your-account/connect-send/explore-demo-data/)). It asks for a choice before the person has seen anything.
- **A recorded tour on the site**, as the interactive demo of Sentry beside its live sandbox ([Sentry, Sandbox](https://sentry.io/demo/sandbox)). It shows still screens that age with each layout change and no real calls.
- **A guide on the Overview that the person hides** (user, 2026-12-09). A large panel in the middle of the Overview with five rows read as a form.

---

## Backend dependencies

- The Demo environment of the first workspace with the sample, and Sandbox and Production empty: [Backend 117](../../backend/specs/117-2026-12-09-demo-environment-of-the-first-workspace.md).
- The state of the five steps of the guide, in one read: [Backend 117](../../backend/specs/117-2026-12-09-demo-environment-of-the-first-workspace.md).

---

## Out of Scope

- The management and the deletion of the Demo environment: decided later.
- The public demo workspace and its published login (Backend 107, Admin 066): unchanged.
- Other frameworks in the quick setup and other languages in the service example.

---

## Further Notes

- Market research of 2026-12-09: Grafana Cloud demo data on demand; the Splunk Playground shared and read-only ([Splunk, Playground](https://www.splunk.com/en_us/blog/observability/splunk-observability-cloud-playground.html)); the WSO2 Choreo demo organization ([WSO2 Choreo, Explore the demo organization](https://wso2.com/choreo/docs/choreo-samples/explore-the-demo-organization/)); Honeycomb Play and the Sentry sandbox, open without an account ([Honeycomb, Play](https://www.honeycomb.io/blog/honeycomb-play-test-drive)); the Auth0 quick setup per stack; the Okta get started guide; Datadog recommends a sandbox first ([Datadog, Getting started](https://docs.datadoghq.com/administrators_guide/getting_started/)).
