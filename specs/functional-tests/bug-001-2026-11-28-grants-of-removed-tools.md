---
# Functional test of one specification. File name: the file name of the specification.
spec: bug-001-2026-11-28-grants-of-removed-tools
title: Grants of Removed Tools Are Hidden and Can Not Be Removed
stack:
  - Demo instance (dev-infra/demo-instance - up.sh, after populate.py once; traffic.py for a recent history), workspace Acme, environment Production
  - Admin on http://acme.localhost:5174, signed in as beatriz@acme.test
data: "refunds-assistant with grants of tools that Acme Billing no longer offers. To make them: run a copy of the Billing server with 60 more read-only tools on the Billing port (dev-infra/functional-tests/harness-cli.md, section E), Discover, Approve the read-only tools, grant them to refunds-assistant and publish; start servers.py billing again and Discover. Restore: remove the grants as in S2 and publish."
scenarios:
  - id: S1
    title: The grants of removed tools are listed, and the counter and the graph leave them out
    criteria: [1, 3]
    steps:
      - "Access, refunds-assistant, Production: read the Servers and tools counter and the Acme Billing tools of the graph."
      - "Open Manage tools."
    expected:
      - "The counter counts only the tools that the graph shows; the graph does not group the grants of removed tools."
      - "Manage tools has the group No longer on the server, with each removed tool, its server, the text the server no longer offers this tool, and a Remove action."
    last_run:
      date: 2026-11-28
      result: passed
      notes: "Before the change the counter showed 66 and the graph grouped Acme Billing as 63 tools. With the change: counter 6, three Acme Billing tools in the graph, and the group listed the 60 ledger_check tools of Acme Billing with Remove."
  - id: S2
    title: Removing the grants unblocks the publication of the agent
    criteria: [2]
    steps:
      - "With a pending change of the agent (a service added to the delegation of Acme Identity), select Remove on each tool of No longer on the server."
      - "Review & publish, then Publish."
    expected:
      - "The group disappears; the review lists the removed grants; the publication succeeds and the published document keeps only the grants of tools on their server."
    last_run:
      date: 2026-11-28
      result: passed
      notes: "Before the removal, the publication of the delegation change failed with Check the selected subjects, the reviewed tools, the resource types, the rules and their bindings. After removing the 60 grants: Publish 61 changes succeeded, revision 186 has 6 grants, and the API log shows permission tuples reconciled with deleted=60 written=1."
  - id: S3
    title: Remove asks for confirmation before it changes the draft
    criteria: [6]
    steps:
      - "In Manage tools, select Remove on a tool of No longer on the server, then Cancel."
      - "Select Remove again, then Remove access in the dialog. Review & publish, then Publish."
    expected:
      - "The dialog Remove access names the agent, the tool and its server; Cancel keeps the tool in the group and leaves the draft without changes."
      - "Remove access takes the tool out of the group and adds one change to the draft; the publication removes the grant."
    last_run:
      date: 2026-11-28
      result: passed
      notes: "One extra tool, ledger_check_00, granted and published (revision 190), then removed from Acme Billing by a new discovery. Cancel: the group kept ledger_check_00 and the draft stayed at No unpublished changes. Remove access: the group disappeared, 1 unpublished change; Publish 1 change gave revision 192 and the API log shows deleted=1 written=0."
---

# Functional test: Grants of Removed Tools Are Hidden and Can Not Be Removed

The publication refuses a permission document with a grant of a tool that is not a reviewed tool of the catalog, so these scenarios prove both the listing of such grants and that their removal makes the agent publishable again.
