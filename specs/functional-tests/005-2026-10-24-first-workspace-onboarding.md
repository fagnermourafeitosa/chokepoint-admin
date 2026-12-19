---
spec: 005-2026-10-24-first-workspace-onboarding
title: First Workspace Onboarding
stack:
  - Demo instance (dev-infra/demo-instance - up.sh, after populate.py once; traffic.py for a recent history), workspace Acme, environment Production
  - Admin on http://acme.localhost:5174, signed in as beatriz@acme.test (AGENTS.md, Local Functional Test)
data: S2 runs from a reset of the demo instance with Beatriz, signed up and without a workspace (reset.sh --yes, up.sh, populate.py --until signup; bug-007). No new platform user.
scenarios:
  - id: S1
    title: Signup navigation
    criteria: [1]
    steps:
      - Open /signup and click Continue to sign up; then the Sign in link.
    expected:
      - Continue to sign up opens the Keycloak registration form; Sign in opens /login.
    last_run:
      date: 2026-10-28
      result: passed
      notes: Unnumbered criteria; numbers are list positions. Run with Admin 011.
  - id: S2
    title: First workspace
    criteria: [1, 2]
    steps:
      - Sign in as Beatriz; on Create your workspace, type the name Acme, keep the slug acme, and click Create workspace twice.
    expected:
      - One workspace is created with the slug acme; Sandbox and Production come from the backend.
    last_run:
      date: 2026-12-18
      result: passed
      notes: Rewritten by bug-007 (the slug field of Admin 072 and the run with Beatriz from a reset). One workspace Acme with the slug acme; the second click found no button, because the preparing steps replace the form; the environments are demo, production and sandbox.
---

# Functional test: First Workspace Onboarding
