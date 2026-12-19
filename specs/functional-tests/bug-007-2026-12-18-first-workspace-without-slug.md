---
spec: bug-007-2026-12-18-first-workspace-without-slug
title: The First Workspace Screen Sends No Workspace Slug
stack:
  - Demo instance (dev-infra/demo-instance), from a reset - reset.sh --yes, up.sh, populate.py --until signup
  - Admin on http://acme.localhost:5174, signed in as beatriz@acme.test
data: Beatriz signed up and without a workspace (populate.py --until signup after reset.sh --yes). After the run, populate.py builds Acme on the workspace that S1 created. No new platform user, except Diego Ramos (second_admin.py) for S2, a second platform admin without a workspace.
scenarios:
  - id: S1
    title: The first workspace is created on the onboarding page with its slug
    criteria: [1, 2, 5]
    steps:
      - Sign in as Beatriz; the Admin opens Create your workspace at /onboarding/workspace.
      - Type "Acme" in Workspace name.
      - Check Workspace slug; clear it and type "Acme"; then type "demo"; then type "acme".
      - Click Create workspace.
    expected:
      - Workspace slug shows "acme" while the name is typed, with the help "Developers connect to http://acme.localhost:5174/mcp/acme/<environment>. The slug cannot change after the workspace is created."
      - '"Acme" in the slug shows the format text and disables Create workspace; "demo" shows "This slug is reserved."'
      - POST /api/v1/workspaces sends {"name":"Acme","slug":"acme"} and answers 201; the preparing steps show, then the Overview of Acme opens.
      - The workspace Acme has the slug acme and the environments Sandbox and Production.
    last_run:
      date: 2026-12-18
      result: passed
      notes: From reset.sh --yes, up.sh with the Admin of the task branch and populate.py --until signup. The slug showed acme while the name was typed; "Acme" showed the format text with Create workspace disabled; "demo" showed "This slug is reserved."; POST /api/v1/workspaces answered 201, the preparing steps showed and the Overview opened. GET /api/v1/workspaces listed one workspace, Acme, slug acme; its environments are demo, production and sandbox (the demo environment comes with the first workspace of an account, Backend 117). A second click found no button, because the preparing steps replace the form.
  - id: S2
    title: A slug in use keeps the onboarding page with its error
    criteria: [3]
    steps:
      - After S1, run second_admin.py; sign out and sign in as diego@globex.test (.local/second-admin.json); the Admin opens the onboarding page.
      - Type "Acme Two" in Workspace name and "acme" in Workspace slug, the slug of the workspace of Beatriz, then click Create workspace.
    expected:
      - The page shows "Another workspace uses this slug." and stays on Create your workspace.
    last_run:
      date: 2026-12-18
      result: passed
      notes: After S1 and populate.py, second_admin.py signed up Diego Ramos without a workspace; Beatriz signed out and Diego signed in, and the Admin opened the onboarding page. "Acme Two" with the slug acme - POST /api/v1/workspaces answered 409, the page showed "Another workspace uses this slug." and stayed open. Then only the slug changed to globex - POST answered 201 (a new idempotency key), the preparing steps showed and the Overview opened; GET /api/v1/workspaces of Diego listed Acme Two, slug globex. An open second tab is not a way to reach this error - the Admin refreshes its workspaces and leaves the onboarding page.
  - id: S3
    title: The demo instance builds Acme on the workspace of the onboarding page
    criteria: [4]
    steps:
      - After S1, run populate.py.
    expected:
      - populate.py finds the workspace Acme, creates no second workspace and builds its configuration; GET /api/v1/workspaces lists one workspace Acme.
    last_run:
      date: 2026-12-18
      result: passed
      notes: populate.py after the onboarding page found the workspace Acme (same tenant id as the one created on the page), created no second workspace and built the whole configuration; GET /api/v1/workspaces listed one workspace.
---

# Functional test: The First Workspace Screen Sends No Workspace Slug

The onboarding page is the page a new account sees right after sign-up. The demo instance used to create the workspace Acme through the API, so this page never ran in a functional test. `populate.py --until signup` stops after the sign-up of Beatriz, so the page runs with the seed user from a reset.
