# Specification: Workspace Permissions in the Admin

- **Specification ID**: 070
- **Date**: 2026-12-09
- **Slug**: workspace-permissions
- **Status**: Implemented
- **Owner**: Admin (`src/features/auth`, `src/features/account`, `src/features/overview`, `src/app`, `src/layouts`)
- **Related Specification**: [Backend 116 — Environment Roles in OpenFGA](../../backend/specs/116-2026-11-30-environment-roles-in-openfga.md)

---

## Context & Background

Backend 116 moves the Admin roles to OpenFGA: superadmin, admin, viewer and member of a workspace, reaching both environments. Every Admin route declares the permission it checks: `can_view_dashboard`, `can_view`, `can_edit` on the environment, `can_manage` on the workspace (Backend 116 Implementation Decisions 2, 6 and 19). `GET /api/v1/workspaces`, the creation and the rename return `permissions` (`can_manage`, `can_edit`, `can_view`, `can_view_dashboard`) of the person on each workspace in place of `role` (Backend 116 Implementation Decision 16).

The Admin still reads `role`, which the backend no longer sends. This specification makes the Admin read `permissions` and show each person only what their permissions open.

---

## Problem Statement

### 1. The Admin reads a field that is gone

`Workspace.role` (`src/features/auth/AuthContext.ts`) is always missing now. Barricade and Events export filter workspaces with `(w.role ?? 'admin') === 'admin'`, so they list every workspace, also those where the person cannot edit: each save answers 403. The Workspaces table prints "Admin" for every workspace.

### 2. Every person sees the actions of a superadmin

The Workspaces table offers Edit (rename) and Delete on every row; only `can_manage` opens them. The PII switches change an environment; only `can_edit` opens them.

### 3. A member gets errors on every screen but the dashboard

A member has `can_view_dashboard` only (Backend 116 Implementation Decision 12; the development seed has Development Member). The Admin shows Access and Investigate in the navigation, and the Overview loads the Inbox and the quick incident search, which need `can_view`: each answers 403. The PII column of the Workspaces table reads Barricade, which needs `can_view`, and stays on "Loading…".

---

## Solution

1. **`permissions` replaces `role`.** `Workspace` carries `permissions: { can_manage, can_edit, can_view, can_view_dashboard }`, read from the workspace list, the creation and the rename. No fallback to `role`.
2. **Role label.** The "Your role" column of the Workspaces table shows the strongest role that the permissions imply: Superadmin (`can_manage`), Admin (`can_edit`), Viewer (`can_view`), Member (`can_view_dashboard` only). The model makes each role contain the ones below it (Backend 116 Implementation Decision 13).
3. **Actions by permission.** Edit and Delete of a workspace show only with `can_manage`; the workspace page rejects a direct address without it by going back to the Workspaces list. The PII switches are enabled only with `can_edit`. Without `can_view`, the PII column shows a dash and is not read.
4. **Barricade and Events export.** Both list only the workspaces where the person has `can_edit`, the permission their saves check (Backend 116 Implementation Decision 18).
5. **Member view.** In a workspace without `can_view`, the navigation shows only Overview, any other Admin address goes to the Overview, and the Overview shows its dashboard (metrics, traffic chart, unused tools, Report-only banner) without the Inbox and the quick incident search.
6. **Viewer.** A viewer reads every screen; the only viewer today is the owner of the public demo, whose screens already say that the demo only reads (Admin 066). Hiding change actions for a viewer who is not the demo belongs in the members specification that assigns roles (Backend 116 Further Notes).

No new screen and no new layout: the change removes actions and navigation items that the person cannot use. It has no layout prototype.

---

## User Stories

- [x] 1. As a superadmin, I want the Workspaces table to show my role and the Edit and Delete actions, so that I manage my workspaces as before.
- [x] 2. As a person who is not superadmin of a workspace, I want no Edit or Delete on it, so that I never meet a refused action.
- [x] 3. As a person, I want Barricade and Events export to list only the workspaces I can edit, so that every save I make is accepted.
- [x] 4. As a member, I want to see only the dashboard of my workspace, without screens that answer errors.

---

## Acceptance Criteria

- [x] `Workspace` has `permissions` and no `role`; `npm run check` passes (2026-12-09).
- [x] Workspaces table: role label from permissions; Edit and Delete only with `can_manage`; PII switches enabled only with `can_edit`; PII column a dash without `can_view`.
- [x] Workspace page without `can_manage` returns to the Workspaces list.
- [x] Barricade and Events export list only workspaces with `can_edit`.
- [x] Member: navigation shows only Overview; Access and Investigate addresses go to the Overview; the Overview shows no Inbox and no quick incident search, and no request answers 403.
- [x] `npm run build` passes.
- [x] Functional test: [070-2026-12-09-workspace-permissions.md](functional-tests/070-2026-12-09-workspace-permissions.md)

---

## Further Notes

- The functional test signs in as the seed superadmin and as Development Member on the development stack: the demo instance has no member, and Backend 116 data is reset, not migrated (Backend 116 Implementation Decision 4).
- Roles on one environment only (Backend 116 Implementation Decision 7) have no assignment screen yet; the Admin reads workspace permissions. The members specification decides how an environment role shows.
