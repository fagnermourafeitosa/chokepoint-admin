---
spec: bug-007-2026-12-18-first-workspace-without-slug
title: The First Workspace Screen Sends No Workspace Slug
stack:
  - Demo instance (dev-infra/demo-instance), from a reset - reset.sh --yes, up.sh, populate.py --until signup
  - Admin on http://acme.localhost:5174, signed in as beatriz@acme.test
data: Beatriz signed up and without a workspace (populate.py --until signup after reset.sh --yes). After the run, populate.py builds Acme on the workspace that S1 created. No new platform user.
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
      date: null
      result: not_run
      notes: null
  - id: S2
    title: A slug in use keeps the onboarding page with its error
    criteria: [3]
    steps:
      - Before S1, open /onboarding/workspace in a second tab and leave it there.
      - After S1, in the second tab, type "Acme Two" in Workspace name and "acme" in Workspace slug, then click Create workspace.
    expected:
      - The page shows "Another workspace uses this slug." and stays on Create your workspace.
    last_run:
      date: null
      result: not_run
      notes: null
  - id: S3
    title: The demo instance builds Acme on the workspace of the onboarding page
    criteria: [4]
    steps:
      - After S1, run populate.py.
    expected:
      - populate.py finds the workspace Acme, creates no second workspace and builds its configuration; GET /api/v1/workspaces lists one workspace Acme.
    last_run:
      date: null
      result: not_run
      notes: null
---

# Functional test: The First Workspace Screen Sends No Workspace Slug

The onboarding page is the page a new account sees right after sign-up. The demo instance used to create the workspace Acme through the API, so this page never ran in a functional test. `populate.py --until signup` stops after the sign-up of Beatriz, so the page runs with the seed user from a reset.
