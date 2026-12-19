---
spec: bug-007-2026-12-18-first-workspace-without-slug
title: The First Workspace Screen Sends No Workspace Slug
stack:
  - Demo instance (dev-infra/demo-instance), from a reset - reset.sh --yes, up.sh, populate.py --until signup
  - Admin on http://acme.localhost:5174, signed in as beatriz@acme.test
data: Beatriz signed up and without a workspace (populate.py --until signup after reset.sh --yes). After the run, populate.py builds Acme on the workspace that S1 created. No new platform user, except Diego Ramos (second_admin.py) for S2, a second platform admin without a workspace.
scenarios:
  - id: S1
    title: The first workspace is created on the onboarding page with the slug of its name
    criteria: [1, 2, 5]
    steps:
      - Sign in as Beatriz; the Admin opens Create your workspace at /onboarding/workspace.
      - Type "Demo" in Workspace name, then "123", then "Acme", and read the help below it each time.
      - Click Create workspace.
    expected:
      - The page has Workspace name and no slug field.
      - The help shows demo-<4 characters> for "Demo", workspace for "123" and acme for "Acme", in "Developers connect to https://acme.xokepoint.localhost/mcp/<slug>/<environment>. The slug cannot change after the workspace is created."
      - POST /api/v1/workspaces sends {"name":"Acme","slug":"acme"} and answers 201; the preparing steps show, then the Overview of Acme opens.
    last_run:
      date: 2026-12-19
      result: passed
      notes: From reset.sh --yes, up.sh with the Admin of the task branch and populate.py --until signup. Only Workspace name on the page; the help showed demo-a83c, workspace and acme; Create workspace answered 201 and the Overview opened. After the review fix, as Diego with his workspace deleted: "Demo" showed demo-lobs before and after more keystrokes, and the workspace was created with demo-lobs.
  - id: S2
    title: A slug in use gets a suffix and the workspace is created
    criteria: [3]
    steps:
      - After S1, run second_admin.py; sign out and sign in as diego@globex.test (.local/second-admin.json); the Admin opens the onboarding page.
      - Type "Acme" in Workspace name, the name whose slug the workspace of Beatriz uses, then click Create workspace.
    expected:
      - The first POST answers 409 slug_in_use, the second sends acme-<4 characters> and answers 201, with no message; the Overview opens.
    last_run:
      date: 2026-12-19
      result: passed
      notes: POST /api/v1/workspaces answered 409, then 201; GET /api/v1/workspaces of Diego lists Acme with the slug acme-or73. No message on the page. After the review fix, again from a deleted workspace: Acme created with acme-iky6, no message.
  - id: S3
    title: The demo instance builds Acme on the workspace of the onboarding page
    criteria: [4]
    steps:
      - After S1, run populate.py.
    expected:
      - populate.py finds the workspace Acme, creates no second workspace and builds its configuration; GET /api/v1/workspaces lists one workspace Acme.
    last_run:
      date: 2026-12-19
      result: passed
      notes: populate.py after the onboarding page found the workspace Acme (same tenant id as the one created on the page), created no second workspace and built the whole configuration; GET /api/v1/workspaces listed one workspace.
---

# Functional test: The First Workspace Screen Sends No Workspace Slug

The onboarding page is the page a new account sees right after sign-up. The demo instance used to create the workspace Acme through the API, so this page never ran in a functional test. `populate.py --until signup` stops after the sign-up of Beatriz, so the page runs with the seed user from a reset.
