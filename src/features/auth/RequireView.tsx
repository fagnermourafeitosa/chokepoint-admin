import { Navigate, Outlet } from "react-router";
import { useAuth } from "./AuthContext";
import { canView } from "./permissions";

// Admin 070: the screens that need can_view send a member to the Overview, the one screen that
// can_view_dashboard opens. While the workspace loads, the screen waits for it.
export function RequireView() {
  const auth = useAuth();
  if (!auth.workspace) return auth.contextLoading ? null : <Outlet />;
  return canView(auth.workspace) ? <Outlet /> : <Navigate to="/" replace />;
}
