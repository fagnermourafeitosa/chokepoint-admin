---
# Functional test of one specification. File name: the file name of the specification.
spec: bug-005-2026-12-01-harness-copy-of-group-recheck
title: Harness Login Copy Says a Group Removal Waits for 24 Hours Without Use
stack:
  - Demo instance (dev-infra/demo-instance - up.sh), workspace Acme, environment Production
  - Admin of the demo instance, signed in as beatriz@acme.test
data: "The Keycloak connection of Acme with harness login on, an agent with harness login of that connection, and the token exchanges of the Backend 114 harness run (scenario A6: no_group and group_directory_unavailable), when the demo data still holds them."
scenarios:
  - id: S1
    title: The agent Harness login card states the one-hour re-check
    criteria: [1]
    steps:
      - "Access, open an agent with harness login of the Keycloak connection, People, the Keycloak connection."
    expected:
      - "Under the consent days, the warning reads: {IdP} is read again at a harness refresh when the groups of the person were last read more than one hour ago. A person removed from every group above then loses the consent and their machines. To cut access now, block the person."
    last_run:
      date: null
      result: not_run
      notes: ""
  - id: S2
    title: The identity provider Harness login section states the read at refresh
    criteria: [2]
    steps:
      - "Access, Identity providers, open the Keycloak connection, Harness login."
    expected:
      - "The note says the platform reads the groups at each login and at a harness refresh when the last read is older than one hour, and that a refresh is refused and the consent stays when the directory does not answer. It does not name the product."
    last_run:
      date: null
      result: not_run
      notes: ""
  - id: S3
    title: Investigate names a refresh refused by a directory failure
    criteria: [3, 4]
    steps:
      - "Investigate, token exchanges: open the reason filter."
      - "Filter on Groups could not be read and open an exchange, if the data has one."
      - "Filter on Person not in an allowed group and open an exchange."
    expected:
      - "The filter lists Groups could not be read."
      - "The group_directory_unavailable exchange shows its text, the hint, What the client got invalid_grant and Open the identity provider."
      - "The no_group exchange shows the text that covers a login and a refresh, and What the client got: A refused page at a login, or invalid_grant at a refresh, with the reference code."
    last_run:
      date: null
      result: not_run
      notes: ""
---

# Functional test: Harness Login Copy Says a Group Removal Waits for 24 Hours Without Use

The scenarios read the copy of the Harness login card, the identity provider Harness login section and Investigate on the Acme data.
