# Specification: Users of a Workspace

- **Specification ID**: 074
- **Date**: 2026-12-19
- **Slug**: workspace-users
- **Status**: Implemented
- **Owner**: Admin (`src/features/account`)
- **Related Specification**: [Backend 129 — Workspace Users and Invitations](../../backend/specs/129-2026-12-19-workspace-users-and-invitations.md), [Backend 116 — Environment Roles in OpenFGA](../../backend/specs/116-2026-11-30-environment-roles-in-openfga.md), [070 — Workspace Permissions in the Admin](070-2026-12-09-workspace-permissions.md)
- **Visual reference**: [prototype folder](prototypes/074-2026-12-19-workspace-users/), pages `/account/prototype/users` and `/prototype/invite`

> The layouts of the Users tab and of the accept page of an invitation were approved by the user on 2026-12-19. The user approved the specification on 2026-12-19.

---

## Context & Background

Backend 116 keeps the roles of a workspace in OpenFGA: superadmin, admin, viewer and member, each containing the ones below it, and a role on the workspace reaches every environment of it. Admin 070 makes the Admin read the permissions of the person and shows the role of the person in the Workspaces table of the account area.

Only three paths write a role today: the creator of a workspace becomes its superadmin, the development seed, and the owner of the public demo as viewer. No route lists the people of a workspace, invites a person or changes a role (Backend 116 Implementation Decision 11 leaves it to a members specification). In practice every workspace has one person.

---

## Problem Statement

### 1. A workspace cannot have a second person

A superadmin cannot bring a colleague into the workspace. Admin, viewer and member work in the access checks, but nothing in the product gives them to anyone.

### 2. Nobody sees who reaches a workspace

There is no list of the people with a role on a workspace, so a superadmin cannot check or take away access.

---

## Solution

The account area gets a **Users** tab, between Workspaces and Events export. It follows the members page of GitHub, Vercel and Linear: one table with the people of the workspace and the open invitations, the role editable in the row, and an Invite people dialog with addresses and a role.

1. **Who sees the tab.** A person who is admin or superadmin of at least one workspace (`can_edit`). The Workspace select lists only those workspaces, as Barricade does.
2. **Heading.** Title Users, one line of help, then on the right the Workspace select and the primary button **Invite people**.
3. **Table.** Columns User, Role, Status, Since and Actions, with the pager under it.
   - User: a circle with the initials, the bold name and the email under it in mono. An invitation has no name yet: the email is the bold line. The row of the person signed in has a **You** badge.
   - Role: a select in the row of a person when the person signed in may change it, otherwise a neutral badge. An invitation shows its role as a badge: the backend changes the role of a person only, and a new role means a new invitation.
   - Status: **Active** (success), **Invited** (warning) or **Expired** (neutral) badge.
   - Since: the date the person joined, or the date of the invitation with "Invited by <name>" under it.
   - Actions: **Remove** for an active person; **Resend** and **Cancel invitation** for an invitation, Invited or Expired. Remove and Cancel invitation are red and open a confirmation.
4. **Invite people dialog.** Email addresses (several, separated by a comma or a new line), a Role select with the four roles and, under it, one line of what the chosen role does, Cancel and **Send invitation** (**Send N invitations** for several). Each address gets its own link, valid for 7 days.
5. **Who gives which role** (Backend 116 Implementation Decision 13: the superadmin decides who is admin). A superadmin invites, changes and removes any role. An admin invites viewers and members, and changes or removes only viewers and members; the rows of admins and superadmins show the role as a badge and no action. The dialog of an admin says that only a superadmin invites an admin or a superadmin.
6. **Your own row.** The person signed in never changes or removes their own role: the row shows the role as a badge and no action. Since a superadmin cannot remove themselves, a workspace always keeps one superadmin.
7. **Resend.** It sends a new link with 7 more days; the earlier link stops working.
8. **Remove.** The confirmation says that the person loses the role on the workspace, in Sandbox and Production, that the session stops opening it at the next request, and that the account stays with its other workspaces.
9. **Accepting an invitation** (Backend 129). The link opens `/invite/<token>`, a page outside the Admin layout like the sign-in pages, that works without a session. It shows the workspace, "<who invited> invited you as <role>" with what the role does, and one of these states:
   - **New address**: the email filled and read-only ("The invitation was sent to this address, so it needs no other confirmation"), Your name, and Continue; "Next you create your password, then <workspace> opens". The link proves that the person owns the address, so no second verification email is sent, as Auth0 marks the address verified when an invitation is accepted. The password is typed only on the password page of the identity provider, never in the Admin, as in the signup.
   - **Has an account**: "<email> already has an account. Sign in with it to join", and Sign in and join.
   - **Signed in** with the invited address: Join <workspace>.
   - **Other account**: a warning notice that the invitation is for another address and only that address can accept it, Sign out and continue, and Back to my workspaces (Auth0 requires the address of the invitation). Sign out and continue keeps the token in the sessionStorage of the tab and signs out with `return_to: invite`; the end-session page of the identity provider returns to `/invite`, an address with no token (Backend 129 Implementation Decision 10), which opens the kept invitation once and forgets it. With nothing kept, `/invite` says the invitation no longer works.
   - **Expired**: "This invitation expired", the date the link stopped working (`expires_at` of the read), and to ask the person who invited for a new one.
   - **Canceled or used**: "This invitation no longer works" (canceled, already used, or sent again with a new link).
   - **Joined**: "You joined <workspace>", the role, and the Admin opens the Sandbox of the workspace. A new address comes back from the password page of the identity provider to `/invite` (Backend 129 Implementation Decision 11): the Admin keeps the workspace id, its name and the role in the sessionStorage of the tab before it goes to that page, and `/invite` shows Joined from them once. The Sandbox opens by its name, since without an environment the Admin opens the first one of the workspace.

---

## User Stories

- [ ] 1. As a superadmin, I want to invite a colleague by email with a role, so that they reach the workspace with only what that role opens.
- [ ] 2. As a superadmin, I want to see who reaches the workspace and with which role, so that I can check it.
- [ ] 3. As a superadmin, I want to change the role of a person or remove them, so that access follows what each person does.
- [ ] 4. As an admin, I want to invite viewers and members, so that I can open the dashboard or the screens to a colleague without asking the superadmin.
- [ ] 5. As an invited person, I want to choose my name and password from the link and enter at once, so that joining takes one step.

---

## Implementation Decisions

1. The tab is in the account area, not in the Admin of a workspace, with a Workspace select (user, 2026-12-19).
2. Roles are the four of Backend 116; no new role (user, 2026-12-19).
3. Invitation by email; the invited person sets the name and the password from the link, with no second verification email (user, 2026-12-19; market practice, Auth0).
4. The person signed in cannot change or remove their own role (user, 2026-12-19). Read here as the person signed in, not the creator of the workspace: the model has no owner role, and the creator is one superadmin among others, as owners in GitHub.
5. An admin gives only viewer and member (Backend 116 Implementation Decision 13).
6. One role per person, chosen in a single select, not a multi-select (user, 2026-12-19). The four roles stay a ladder, member < viewer < admin < superadmin, each containing the one below it (Backend 116 Implementation Decision 13), so two roles always equal the higher one. What each role opens will be defined later, by the user, inside that ladder.

---

## Backend Dependencies

- The list of the people and invitations of a workspace, the invitation, the change of role, the removal, Resend and Cancel invitation, and the acceptance of a link: [Backend 129](../../backend/specs/129-2026-12-19-workspace-users-and-invitations.md). Chip `Waiting backend · 129` on the table.

---

## Acceptance Criteria

- [x] 1. **Tab.** Users sits between Workspaces and Events export and shows only to a person with `can_edit` on at least one workspace; `/account/users` by address sends anyone else to Workspaces. The Workspace select lists only the workspaces with `can_edit`. Evidence: S1 on the demo instance with the Backend 129 worktree (2026-12-19).
- [x] 2. **Table.** Columns User, Role, Status, Since and Actions, as in Solution item 3: initials, name and email (the email alone for an invitation), the You badge on the own row, the Active, Invited and Expired badges, the date with "Invited by" for an invitation, the pager under it, and the loading, empty and error states of the other account tables. Evidence: S2, S3, S9; the loading and error states were seen before the backend routes existed.
- [x] 3. **Invite people.** The dialog of Solution item 4 accepts several addresses separated by a comma or a new line, offers only the roles the person may give, shows under the Role select what the chosen role does, and names the count on the button. After sending, each invitation appears in the table as Invited and a notice says where they went. An address the backend refuses shows its reason in the dialog, and the others are sent. Evidence: S3 (two addresses, Member help line, "Send 2 invitations", the notice, and the refusal of an address with an open invitation).
- [x] 4. **Who gives which role.** A superadmin sees the role select and the actions on every row but their own; an admin sees them only on viewers and members, and the dialog offers them only Viewer and Member, with the line that only a superadmin invites an admin or a superadmin (Solution item 5). Evidence: S7 (admin of Acme Labs: badges on Rafael and on her own row, the select on Diego, Viewer and Member only, the superadmin line) and S3 (superadmin: all four roles).
- [x] 5. **Your own row.** The row of the person signed in shows the role as a badge and no action, for every role (Solution item 6). Evidence: S2 and S7.
- [x] 6. **Change role.** Choosing a role in a row saves it, and a notice names the person, the new role and the workspace. A refused change puts back the earlier role and shows the reason. Evidence: S8 (the change saved and the notice "Diego Martins is now Viewer of Acme."). Live on 2026-12-19: with the table of Acme open as Beatriz (Superadmin), Rafael changed Beatriz to Admin through the API; choosing Admin in the row of Rafael sent the PATCH, the backend answered 403, the notice "You cannot do this. Only a superadmin changes, removes or invites an admin or a superadmin." showed above the table, the select of Rafael went back to Superadmin, and the table changed nothing.
- [x] 7. **Remove and Cancel invitation.** Each opens the confirmation of Solution item 8; confirming removes the row and shows the notice. Resend moves the date to today and says the earlier link no longer works (Solution item 7). Evidence: S8 (Remove with its confirmation) and S9 (Resend notice, Cancel invitation with its confirmation).
- [x] 8. **Refusals.** A 403 from the backend shows as a notice near the action and changes nothing in the table. Live on 2026-12-19: with the table of Acme open as Beatriz (Superadmin), Rafael changed Beatriz to Admin through the API; choosing Admin in the row of Rafael sent the PATCH, the backend answered 403, the notice "You cannot do this. Only a superadmin changes, removes or invites an admin or a superadmin." showed above the table, the select of Rafael went back to Superadmin, and the table changed nothing. After the review: a refusal scrolls the notice into view below the sticky top bar and moves the focus to it; rerun at a 420 px high window, scrolled to the last row, the notice showed at 92 px under the 75 px bar, focused, and the select of Rafael went back to Superadmin.
- [x] 9. **Accept page.** `/invite/<token>` opens outside the Admin layout, without a session, with the workspace, who invited and the role with what it does (Solution item 9). Evidence: S4, S5, S6.
- [x] 10. **New address.** The email shows read-only with the line that it needs no other confirmation; Continue is enabled once a name is typed; after it the password page of the identity provider opens and then the Sandbox of the workspace, signed in. No second e-mail arrives. No password field exists in the Admin. Evidence: S4 (Rafael, Camila, Diego; one e-mail each in Mailpit; Camila and Diego opened the Sandbox of Acme).
- [x] 11. **Existing account and signed in.** An address with an account shows Sign in and join and comes back joined after the sign-in; a session with the invited address shows Join <workspace>. Evidence: S5.
- [x] 12. **Other account.** A session with another e-mail shows the warning notice, Sign out and continue, and Back to my workspaces; the invitation stays open. Evidence: S6 (the warning, both buttons, 403 other_account through the API, the invitation stays Invited). Rerun on 2026-12-19 with `return_to: invite`: the API ended the session, and `/invite` reopened the kept invitation with the form of the invited address and cleared it; `/invite` with nothing kept says the invitation no longer works. After Backend 129 registered the `/invite` return of the extra apps, the full run passed: Sign out and continue went through the end-session page of the identity provider back to `https://acme.xokepoint.localhost/invite`, which opened the invitation of marina.albuquerque@acme.test, signed out, with the kept token cleared.
- [x] 13. **Expired and no longer valid.** An expired link shows the date and who to ask; a canceled, used or replaced link shows "This invitation no longer works". Neither shows a form. Evidence: S9 (expired page with who to ask, "This invitation no longer works" for the replaced and the canceled link). Rerun on 2026-12-19 with `expires_at` in the read: the expired page says the link stopped working on 2026-12-18.
- [x] 14. **Joined.** After acceptance the page says the person joined and the role, and the Sandbox of the workspace opens; the Workspaces table lists it with that role. Evidence: S5 (Beatriz and Diego joined and the Sandbox of Acme Labs opened; Workspaces lists the roles). Rerun on 2026-12-19 with Backend 129 Implementation Decision 11: Marina (a new address) gave her name, set her password on the identity provider page, and the sign-in returned to `/invite`, which took the kept acceptance and opened Acme; the Workspaces table lists Acme with Admin. That run opened the first environment (Demo), so the Admin now opens the Sandbox by name (`?environment=sandbox`); with that change, Marina signed in joined Acme Labs, and Acme Labs / Sandbox opened, and Workspaces lists Acme Labs with Viewer. The new-address path and the signed-in path share the Joined page. After the review the Joined page no longer depends on a new read of the invitation (it keeps the workspace and the role of the acceptance), and `/invite` with nothing kept sends a signed-in person to the Admin root; rerun: Marina joined Acme Labs again and Acme Labs / Sandbox opened, and `/invite` signed in opened the Admin root.
- [x] 15. **Prototype.** The routes `/account/prototype/users` and `/prototype/invite` are removed and the prototype is marked Archived in `specs/prototypes/README.md`.
- [x] 16. `npm run check` and `npm run build` pass.
- [x] 16a. **No token in analytics.** The Umami tracker sends `/invite/[token]` in place of the path of an accept page, in the page URL and in the referrer: `public/umami-before-send.js`, loaded before the tracker and named in `data-before-send` (a file, not an inline script, for the Admin Content-Security-Policy), so the token is never stored outside its hash (Backend 129, acceptance criterion 3). Evidence: in a production build with the local Umami values, the view of `/invite/<token>` was sent with `/invite/[token]` as its URL, and the next view with `/invite/[token]` as its referrer.
- [x] 17. Functional test: [074-2026-12-19-workspace-users.md](functional-tests/074-2026-12-19-workspace-users.md) — run on 2026-12-19 on the demo instance with the Backend 129 worktree: S1 to S9 passed.

---

## Out of Scope

- Roles on one environment only (Backend 116 Implementation Decision 7).
- Invite links that anyone can use, and invitation by domain.
- Transfer of the workspace or a separate owner role.

---

## Further Notes

- The accept page is the prototype page `/prototype/invite?state=new|existing|signed-in|other-account|expired|invalid|joined`, drawn over the Admin layout.
