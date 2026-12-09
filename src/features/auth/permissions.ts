import type { Workspace } from "./AuthContext";

// Admin 070: the Admin decides by the permissions of the person on a workspace (Backend 116
// Implementation Decision 16). Each role of the platform model contains the ones below it
// (Backend 116 Implementation Decision 13), so the strongest permission names the role.
export type RoleLabel = "Superadmin" | "Admin" | "Viewer" | "Member";

export function roleLabel(workspace: Workspace): RoleLabel {
  const p = workspace.permissions;
  if (p.can_manage) return "Superadmin";
  if (p.can_edit) return "Admin";
  if (p.can_view) return "Viewer";
  return "Member";
}

export const canManage = (workspace: Workspace | undefined) => !!workspace?.permissions.can_manage;
export const canEdit = (workspace: Workspace | undefined) => !!workspace?.permissions.can_edit;
export const canView = (workspace: Workspace | undefined) => !!workspace?.permissions.can_view;
