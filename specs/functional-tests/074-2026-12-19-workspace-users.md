---
spec: 074-2026-12-19-workspace-users
title: Users of a Workspace
stack:
  - Demo instance (dev-infra/demo-instance - up.sh, after populate.py once), workspace Acme
  - Admin at https://acme.xokepoint.localhost (the demo instance through the local Envoy), signed in as beatriz@acme.test (superadmin of Acme)
  - Mailpit of the development stack, where the invitation e-mails arrive
data: >
  Acme with Beatriz Nunes as its only person. The scenarios invite rafael.costa@acme.test (superadmin),
  marina.albuquerque@acme.test (admin), camila.duarte@acme.test and diego.martins@acme.test (members),
  and use a second workspace, Acme Labs, created by Rafael, where Beatriz is admin. To restore: remove the
  invited people and cancel the open invitations in Users, delete Acme Labs, and delete the created accounts
  in the chokepoint-platform realm; or reset.sh --yes, up.sh, populate.py.
scenarios:
  - id: S1
    title: The Users tab shows only to an admin or superadmin
    criteria: [1]
    steps:
      - As Beatriz, open Account; open the Users tab
      - Sign in as diego.martins@acme.test (member of Acme after S4; run this step after S4); open Account; open /account/users by address
    expected:
      - Beatriz sees Users between Workspaces and Events export, with Acme in the Workspace select
      - Diego sees no Users tab, and /account/users goes to Workspaces
    last_run: { date: 2026-12-19, result: passed, notes: "Beatriz sees Users between Workspaces and Events export with Acme selected; Diego (member) sees no Users tab and /account/users opens Workspaces." }
  - id: S2
    title: The table lists the person signed in with no action on their row
    criteria: [2, 5]
    steps:
      - As Beatriz, open Users with Acme
    expected:
      - One row, Beatriz Nunes with the You badge, the Superadmin badge, Active, the date she joined, and no action; the pager says 1 record
    last_run: { date: 2026-12-19, result: passed, notes: "One row: Beatriz Nunes with You, Superadmin, Active, 2026-12-19, no action; 1 record." }
  - id: S3
    title: A superadmin invites several addresses with one role, and each gets one e-mail
    criteria: [3]
    steps:
      - As Beatriz, Users › Invite people; type camila.duarte@acme.test and diego.martins@acme.test on two lines; choose Member; read the line under the select; Send 2 invitations
      - Open Mailpit
      - Invite camila.duarte@acme.test again
    expected:
      - Two rows Invited, role Member, today, "Invited by Beatriz Nunes"; a notice says two invitations went out
      - Mailpit has one e-mail for each address, with a link to /invite/<token>
      - The second invitation of camila.duarte@acme.test shows that the address already has an open invitation
    last_run: { date: 2026-12-19, result: passed, notes: "Two Invited rows, Member, Invited by Beatriz Nunes; notice \"2 invitations went out as Member\"; Mailpit has one Invitation to Acme e-mail per address with /invite/<token>; a second invitation of camila.duarte@acme.test shows \"already has an open invitation\"." }
  - id: S4
    title: A new address joins from the link, with no second e-mail and no password in the Admin
    criteria: [9, 10, 14]
    steps:
      - In a private window, open the link of rafael.costa@acme.test (invited as Superadmin by Beatriz)
      - Type the name Rafael Costa; Continue; create the password on the password page; finish
      - Open Mailpit
      - Accept the invitations of camila.duarte@acme.test and diego.martins@acme.test (S3) the same way
    expected:
      - The page shows Acme, "Beatriz Nunes invited you as Superadmin" and what the role does; the email is read-only; Continue is disabled until the name is typed
      - The password page of the identity provider opens, with the theme; then the Admin opens the Sandbox of Acme, signed in as Rafael; Account › Workspaces lists Acme as Superadmin
      - Mailpit has no other e-mail for rafael.costa@acme.test after the invitation; the Admin page had no password field
      - Camila and Diego are Members of Acme
    last_run: { date: 2026-12-19, result: passed, notes: "Rafael, Camila and Diego joined from their links: Acme, the inviter and role with its help, read-only email, no password field, Continue disabled until the name; the Keycloak password page, then the Admin signed in; Mailpit has only the invitation for each. Rerun with Backend 129 decision 11: Marina gave her name, set her password on the Keycloak page, and the sign-in came back to /invite, which took the kept acceptance and opened Acme; Workspaces lists Acme with Admin. That run opened the Demo environment, so the Joined page now opens the Sandbox by name; with that change Marina, signed in, joined Acme Labs and Acme Labs / Sandbox opened (Workspaces: Viewer)." }
  - id: S5
    title: An address with an account signs in and joins; a session with the address joins at once
    criteria: [11, 14]
    steps:
      - Rafael creates the workspace Acme Labs and invites beatriz@acme.test as Admin
      - Signed out, open the link; Sign in and join; sign in as Beatriz
      - Rafael invites diego.martins@acme.test to Acme Labs after Diego joined Acme; Diego, signed in as diego.martins@acme.test, opens the link
    expected:
      - "Has an account: beatriz@acme.test already has an account, and Sign in and join; after the sign-in, Beatriz is Admin of Acme Labs"
      - Diego sees Join Acme Labs and joins with one click
    last_run: { date: 2026-12-19, result: passed, notes: "Signed out, Beatriz saw \"already has an account\" and Sign in and join; after the sign-in she joined Acme Labs as Admin and its Sandbox opened. Diego, signed in, saw Join Acme Labs and joined with one click." }
  - id: S6
    title: Another account cannot accept the invitation
    criteria: [12]
    steps:
      - Beatriz invites marina.albuquerque@acme.test to Acme as Admin; signed in as Diego, open Marina's link
    expected:
      - The warning notice says the invitation is for marina.albuquerque@acme.test and Diego is signed in; Sign out and continue, and Back to my workspaces; the invitation stays Invited in Beatriz's table
    last_run: { date: 2026-12-19, result: passed, notes: "The warning with both addresses, Sign out and continue, and Back to my workspaces (opens Workspaces); an accept through the API answers 403 other_account; the invitation stays Invited. Sign out and continue (Beatriz on the link of Marina) went through the end-session page back to https://acme.xokepoint.localhost/invite, which opened the invitation signed out, with the name form of marina.albuquerque@acme.test, and cleared the kept token." }
  - id: S7
    title: An admin gives only viewer and member and acts only on them
    criteria: [4, 8]
    steps:
      - As Beatriz (admin of Acme Labs), open Users with Acme Labs; open Invite people
      - Send a role change of Rafael through the API as Beatriz (curl with the session cookie and CSRF token)
    expected:
      - The rows of Rafael (superadmin) and of Beatriz show the role as a badge and no action; Diego (member) has the select and Remove
      - The dialog offers only Viewer and Member, with the line that only a superadmin invites an admin or a superadmin
      - The API answers 403; nothing changes in the table
    last_run: { date: 2026-12-19, result: passed, notes: "In Acme Labs, Beatriz (admin) sees Rafael and her own row as badges with no action, Diego with the select (Viewer, Member) and Remove; the dialog offers Viewer and Member with the superadmin line; PATCH of Rafael answers 403 and he stays Superadmin." }
  - id: S8
    title: A superadmin changes a role and removes a person
    criteria: [6, 7]
    steps:
      - As Beatriz on Acme, change Diego from Member to Viewer
      - Remove Camila; read the confirmation; confirm
      - Sign in as Camila and open the Admin of Acme
    expected:
      - A notice names Diego, Viewer and Acme; Diego reads every screen at his next request
      - The confirmation says Camila loses Member on Acme in Sandbox and Production and keeps the account; her row goes away
      - Acme is no longer in Camila's workspaces, and its addresses answer as not found
    last_run: { date: 2026-12-19, result: passed, notes: "Notice \"Diego Martins is now Viewer of Acme.\" and Diego reads with can_view at his next sign-in; the confirmation names Camila, Member, Acme, Sandbox and Production and that the account stays; her row went away; signed in, Camila has no workspace (onboarding) and the environments of Acme answer 404." }
  - id: S9
    title: Resend replaces the link; Cancel closes it; an expired link offers no form
    criteria: [7, 13]
    steps:
      - Beatriz invites security@acme.test; Resend; open the first link, then the second
      - Cancel the invitation; open the second link
      - Set the expiry of an invitation in the database to yesterday; open its link
    expected:
      - The first link shows "This invitation no longer works"; the second shows the form; the date in the table is today
      - After Cancel, the second link shows "This invitation no longer works" and the row goes away
      - The expired link shows "This invitation expired", the date and who to ask; the row shows Expired with Resend
    last_run: { date: 2026-12-19, result: passed, notes: "Resend: notice that the earlier link no longer works; the first link shows \"This invitation no longer works\", the second reads open; Cancel: the row goes away and the second link reads invalid. With expires_at set to yesterday, the link shows \"This invitation expired\", \"stopped working on 2026-12-18\" and who to ask, and the row shows Expired; Resend turns it back to Invited with today." }
---

# Functional test: Users of a Workspace

The scenarios run in order: S3 and S4 bring the people that the later scenarios use. Each invitation link is read in Mailpit. S4 and S5 need a private window, so that the session of Beatriz does not answer for the invited person.
