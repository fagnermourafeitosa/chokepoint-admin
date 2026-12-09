import { OverviewDashboard } from '../overview/OverviewDashboard';
import { useAuth } from '../auth/AuthContext';
import { canView } from '../auth/permissions';
import type { EnvironmentScope } from '../access/environment-scope';
export function AttentionOverview({ scope }: { scope: EnvironmentScope }) {
  const auth = useAuth();
  // Admin 070: a member (no can_view) sees the dashboard without the Inbox and the quick incident.
  return <OverviewDashboard scope={scope} environment={auth.environment?.name || 'Environment'} full={canView(auth.workspace)} />;
}
