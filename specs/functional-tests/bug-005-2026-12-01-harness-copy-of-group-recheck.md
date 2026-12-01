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
      - "Access, refunds-assistant, click the Acme Identity node, Harness login; then the Acme login node."
    expected:
      - "Under the groups, the hint ends with: Membership is read at each login, and again at a harness refresh after one hour. Under the consent days, the warning reads: {IdP} is read again at a harness refresh when the groups of the person were last read more than one hour ago. A person removed from every group above then loses the consent and their machines. To cut access now, block the person."
    last_run:
      date: 2026-12-01
      result: passed
      notes: "Branch Admin on the demo instance: refunds-assistant, Acme Identity shows the new warning and the group hint Membership is read at each login, and again at a harness refresh after one hour.; Acme login (Generic OIDC) keeps A change in Acme login applies at the next login."
  - id: S2
    title: The identity provider Harness login section states the read at refresh
    criteria: [2]
    steps:
      - "Access, Identity providers, open the Keycloak connection, Harness login."
    expected:
      - "The note says the platform reads the groups at each login and at a harness refresh when the last read is older than one hour, and that a refresh is refused and the consent stays when the directory does not answer. It does not name the product."
    last_run:
      date: 2026-12-01
      result: passed
      notes: "Acme Identity, Edit, Harness login: the note reads the new text and does not name the product; after the formal review, the help of the section title reads The platform is an OIDC client here."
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
      date: 2026-12-01
      result: passed
      notes: "The Reason filter lists Groups could not be read; the exchange of Rafael Souza (Dec 1, 03:01:35 UTC, reference da6r-mgkc) shows the text, the hint, Open the identity provider to Identity providers and invalid_grant. The no_group exchange of Camila Rocha (Dec 1, 03:08:22 UTC) shows the new text and Returned to the agent. The Inbox item of Dec 1, 03:00 UTC shows the new no_group text."
---

# Functional test: Harness Login Copy Says a Group Removal Waits for 24 Hours Without Use

The scenarios read the copy of the Harness login card, the identity provider Harness login section and Investigate on the Acme data.
