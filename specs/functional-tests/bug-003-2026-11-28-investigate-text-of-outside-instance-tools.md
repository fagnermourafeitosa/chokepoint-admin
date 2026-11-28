---
# Functional test of one specification. File name: the file name of the specification.
spec: bug-003-2026-11-28-investigate-text-of-outside-instance-tools
title: Investigate Has No Text for a Tool Outside the Instance Tools
stack:
  - Demo instance (dev-infra/demo-instance - up.sh) with the API of Backend bug-001, workspace Acme, environment Production
  - Admin on http://acme.localhost:5174, signed in as beatriz@acme.test
data: "A denied call of refunds-assistant for a tool that the agent instance did not name in its token: the Acme service of dev-infra/functional-tests/acme_service.py asks only for get_order and calls list_refunds."
scenarios:
  - id: S1
    title: The reason and the step show the decided words
    criteria: [1, 2]
    steps:
      - "Investigate, By problem: find the deny of list_refunds by the Acme service."
      - "View the decision."
    expected:
      - "The list and the decision panel show The agent is not authorized to call this tool."
      - "The path shows Tool authorization as Failed, and Delegation, MCP tool and Rules as Not evaluated."
    last_run:
      date: 2026-11-28
      result: passed
      notes: "Decision 33246 (reference sxm6-bidj, Enforce): the list and the panel show the text; the path shows Tool authorization Failed, Delegation, MCP tool and Rules Not evaluated, Tool call Failed. No action is offered."
---

# Functional test: Investigate Has No Text for a Tool Outside the Instance Tools

The scenario reads a decision that the API of Backend bug-001 recorded for a real call of a service through the platform.
