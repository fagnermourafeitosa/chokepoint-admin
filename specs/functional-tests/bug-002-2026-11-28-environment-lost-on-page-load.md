---
# Functional test of one specification. File name: the file name of the specification.
spec: bug-002-2026-11-28-environment-lost-on-page-load
title: The Selected Environment Is Lost on a Page Load
stack:
  - Demo instance (dev-infra/demo-instance - up.sh, after populate.py once; traffic.py for a recent history), workspace Acme, environment Production
  - Admin on http://acme.localhost:5174, signed in as beatriz@acme.test
data: No Acme data changes. The last choice is kept in the browser (localStorage key admin.environment:<user>:<workspace>).
scenarios:
  - id: S1
    title: A reload keeps the environment
    criteria: [1]
    steps:
      - "Access: choose Production in the environment selector."
      - "Reload the page."
    expected:
      - "The address has ?environment=production after the choice and after the reload; the selector shows Production and the agents of Production."
    last_run:
      date: 2026-11-28
      result: passed
      notes: "First open with no choice: Sandbox and ?environment=sandbox. After choosing Production: ?environment=production, kept by the reload."
  - id: S2
    title: A link to a Production agent opens it in Production
    criteria: [2]
    steps:
      - "Choose Sandbox."
      - "Open /access?agent_id=<refunds-assistant of Production>&environment=production."
    expected:
      - "The agent opens in Production, without Agent details are unavailable; the last choice (Sandbox) does not win over the address."
    last_run:
      date: 2026-11-28
      result: passed
      notes: "refunds-assistant of Production opened with its Production graph (Acme Billing 106)."
  - id: S3
    title: Without the environment in the address, the last choice opens
    criteria: [1]
    steps:
      - "Choose Production; open the root address without ?environment."
      - "Open Investigate from the menu; search a reference."
    expected:
      - "The root opens Production and gets ?environment=production; the menu and the search keep it in the address."
    last_run:
      date: 2026-11-28
      result: passed
      notes: "/ opened Production as /?environment=production; Investigate opened as /investigate?environment=production; the search gave /investigate?environment=production&q=sxm6-bidj."
---

# Functional test: The Selected Environment Is Lost on a Page Load

Each scenario starts from a page load, which is what lost the environment before.
