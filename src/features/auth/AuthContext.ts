import { createContext, useContext } from "react";
// created_at: Backend 084. permissions of the person on the workspace: Backend 116
// Implementation Decision 16, read by Admin 070. slug: the workspace slug of the MCP URL (Backend
// 119 Implementation Decision 18, Admin 072).
export type WorkspacePermissions = { can_manage: boolean; can_edit: boolean; can_view: boolean; can_view_dashboard: boolean };
export type Workspace = { tenant_id: string; name: string; slug: string; permissions: WorkspacePermissions; created_at?: string };
export type EnvironmentRecord = { id: string; name: "sandbox" | "production" | "demo" };
export type Session = {
  user: { id: string; display_name: string; email?: string; can_create_workspace?: boolean };
  csrf_token: string;
};
export type AuthState = {
  session: Session | null | undefined;
  loading: boolean;
  failed: boolean;
  retry: () => void;
  workspaces: Workspace[];
  workspace: Workspace | undefined;
  chooseWorkspace: (workspace: Workspace) => void;
  // Admin 051: Open Admin from the account area, with one environment or Sandbox.
  openWorkspace: (workspace: Workspace, environmentId?: string) => boolean;
  environments: EnvironmentRecord[];
  environment: EnvironmentRecord | undefined;
  chooseEnvironment: (id: string) => void;
  contextLoading: boolean;
  contextFailed: boolean;
  // returnTo 'invite': the sign-out comes back to /invite (Admin 074; Backend 129 decision 10).
  logout: (options?: { returnTo?: 'invite' }) => Promise<void>;
  logoutFailed: boolean;
  signingOut: boolean;
  refreshWorkspaces: () => Promise<void>;
};
export const AuthContext = createContext<AuthState | null>(null);
export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("Authentication context required");
  return value;
}
