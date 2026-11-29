---
# Functional test of one specification. File name: the file name of the specification.
spec: bug-004-2026-11-28-investigate-text-of-suspended-tool
title: Investigate Says a Suspended Tool Is Blocked Before the PDP
stack:
  - Demo instance (dev-infra/demo-instance - up.sh), workspace Acme, environment Production
  - Admin on https://acme.xokepoint.localhost, signed in as beatriz@acme.test
data: "A deny tool_suspended of refunds-assistant on list_refunds, from the harness run of Backend 112 (reference mbic-jmga)."
scenarios:
  - id: S1
    title: The reason of a suspended tool shows the decided words
    criteria: [1]
    steps:
      - "Investigate, By problem: find the deny of list_refunds with the suspended tool."
      - "View the decision."
    expected:
      - "The list and the decision panel show The tool is suspended for this agent., without a parenthesis."
    last_run:
      date: 2026-11-28
      result: passed
      notes: "Decision 33259 (reference mbic-jmga, Enforce), with this branch on the demo Admin: the list and the panel show The tool is suspended for this agent., with no parenthesis; the path shows Tool suspension Failed, Delegation, MCP tool and Rules Not evaluated, Tool call Failed. The text of tool_not_reviewed is unchanged."
---

# Functional test: Investigate Says a Suspended Tool Is Blocked Before the PDP

The scenario reads a decision that the PDP recorded for a real call of Claude Code through the platform.
