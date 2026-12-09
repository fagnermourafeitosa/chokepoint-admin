---
spec: 069-2026-12-09-first-access-on-the-demo
title: First Access on the Demo
stack:
  - Demo instance (dev-infra/demo-instance) with the backend of Backend 117 and the Admin of Admin 069, from their worktrees
  - Admin on https://acme.xokepoint.localhost, signed in as Beatriz Nunes, then as the published login of the public demo
data: Beatriz's first workspace Acme, created through the onboarding screen of the Admin after the merge of Backend 116 and Admin 070 (Demo with the sample, linked to the workspace in the platform store; Production and Sandbox empty); the seed user member given the member role of Acme in the platform store; the public demo of Backend 107 with DEMO_WORKSPACE_ENABLED=true
scenarios:
  - id: S1
    title: The first workspace has Production, Sandbox and Demo, with the sample in Demo
    criteria: [1]
    steps:
      - Create the first workspace of Beatriz; open Account › Workspaces › Acme
    expected:
      - The environments list shows Production, Sandbox and Demo, with the text of decision 1; the Demo Overview shows the sample calls; Sandbox has no record
    last_run: { date: 2026-12-09, result: pass, notes: "Demo has the sample agent and calls (5 calls, 2 denied); Sandbox empty" }
  - id: S2
    title: The tour opens by itself on Demo and ends on the Sandbox
    criteria: [2]
    steps:
      - Open the Admin with the tour not seen in the browser; go through every stop; click Start my setup
    expected:
      - The Admin switches to Demo; the first stop opens the environment selector; 12 stops in order, each on its screen; the last button is Start my setup; it marks the tour seen and opens the Sandbox with the guide
    last_run: { date: 2026-12-09, result: pass, notes: "The rules stop renders inside the side panel, as on main" }
  - id: S3
    title: The environment selector
    criteria: [1]
    steps:
      - Open the environment selector in Sandbox; click Manage environments…
    expected:
      - Production, Sandbox, Demo in that order, Demo in light gray; a separator and Manage environments…, which opens the detail of the workspace
    last_run: { date: 2026-12-09, result: pass, notes: "" }
  - id: S4
    title: The guide of the first steps from the real state
    criteria: [3]
    steps:
      - Open the Overview of the empty Sandbox, then of Production
    expected:
      - Sandbox shows 0 of 5, step 1 current; Production shows 3 of 5 (MCP server with a reviewed tool, identity provider, agent done), step 4 current, matching the database
    last_run: { date: 2026-12-09, result: pass, notes: "Database check: reviewed server, identity connection, 1 agent, no approved permission, no permit trace" }
  - id: S5
    title: Dashboard and Take the tour
    criteria: [3]
    steps:
      - In Production, click Dashboard; then click Take the tour
    expected:
      - Dashboard opens the Overview without "All clear for now"; Take the tour, with a step open, opens the guide of the same environment
    last_run: { date: 2026-12-09, result: pass, notes: "First run failed: Take the tour opened the Sandbox guide; fixed to keep the environment in the address, then passed" }
  - id: S6
    title: The first call dialog
    criteria: [5]
    steps:
      - In the guide, click Make a call; open the Claude Code tab, then the Service tab
    expected:
      - Claude Code shows the claude mcp add command with the MCP URL of the selected server in this workspace and environment; Service shows the server and agent selects and the token exchange example with the key file of the agent
    last_run: { date: 2026-12-09, result: pass, notes: "" }
  - id: S7
    title: Quick setup in the connection of an MCP server
    criteria: [4]
    steps:
      - From step 1 of the Sandbox guide, open Connect custom MCP; switch the framework
    expected:
      - Quick setup shows Python (FastMCP) and TypeScript (MCP SDK) examples with the issuer and JWKS of the Sandbox in place
    last_run: { date: 2026-12-09, result: pass, notes: "" }
  - id: S8
    title: The public demo is unchanged
    criteria: [2]
    steps:
      - Sign in with the published login of the public demo; open the environment selector; run the tour from the start
    expected:
      - The demo workspace has Production and Sandbox only, the sample in Sandbox; no Manage environments…; the tour runs in place, 9 stops counted as 9, last button Done
    last_run: { date: 2026-12-09, result: pass, notes: "First run failed: the counter said 12 and the last stop had no final button; fixed by leaving out the Demo stops when there is no Demo, then passed. After the merge of Admin 070 the demo login is a viewer: its empty Production first showed the guide; fixed to show the guide only to a person who can edit, then Production showed the full dashboard" }
  - id: S9
    title: A member sees the dashboard only
    criteria: [3]
    steps:
      - Sign in as the seed user member, member of Acme; open the Overview of Sandbox and of Demo
    expected:
      - The dashboard without the Inbox and the quick incident; no guide of the first steps, no tour and no Take the tour button; no Manage environments… in the environment selector
    last_run: { date: 2026-12-09, result: pass, notes: "Sandbox and Demo show the dashboard only (Demo shows the sample calls, so its link to the workspace reaches the member); the header has Overview only; no tour even with the seen flag cleared, no Take the tour, no Manage environments…" }
  - id: S10
    title: A viewer's tour ends with Done
    criteria: [1]
    steps:
      - Make the seed user member a viewer of Acme; open the Admin with the tour not seen; go through every stop
    expected:
      - The tour opens by itself on Demo with 11 stops, without "Now your setup"; the last button is Done; it opens the Sandbox with the full Overview, not the guide
    last_run: { date: 2026-12-09, result: pass, notes: "" }
---

# Functional test: First Access on the Demo

Run on the demo instance on 2026-12-09. The demo `populate.py` of `dev-infra` does not run as it is: it signs in to the Keycloak on port 8180 while the Admin uses the one behind Envoy, and it still calls the permission draft route that Backend 115 replaced. Beatriz was enrolled by hand for this run. After the merge of Backend 116 and Admin 070 the instance was reset and her first workspace was created through the onboarding screen, so the Demo environment and its link to the workspace came from Backend 117 itself.
