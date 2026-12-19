import type { Workspace } from '../auth/AuthContext';
import { canManage } from '../auth/permissions';

// Admin 074 decision 6: one role per person, chosen in a single select. The four roles of Backend
// 116 are a ladder, member < viewer < admin < superadmin, each containing the one below it.
export type Role = 'member' | 'viewer' | 'admin' | 'superadmin';

export const ladder: Role[] = ['member', 'viewer', 'admin', 'superadmin'];

export const roleLabels: Record<Role, string> = { superadmin: 'Superadmin', admin: 'Admin', viewer: 'Viewer', member: 'Member' };

export const roleHelp: Record<Role, string> = {
  superadmin: 'Renames and deletes the workspace and decides who is admin',
  admin: 'Configures everything in Sandbox and Production',
  viewer: 'Reads every screen and changes nothing',
  member: 'Sees the Overview only',
};

// Solution item 5 (Backend 116 Implementation Decision 13): a superadmin gives any role, an admin
// gives viewer and member. The Users tab shows only to can_edit, so an actor is admin or more.
export const grantable = (workspace: Workspace | undefined): Role[] => (canManage(workspace) ? [...ladder].reverse() : ['viewer', 'member']);

export const roleOptions = (roles: Role[]) => roles.map(r => ({ value: r, label: roleLabels[r] }));
