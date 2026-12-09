import { useSearchParams } from 'react-router';
import { OverviewDashboard } from '../overview/OverviewDashboard';
import { useAuth } from '../auth/AuthContext';
import type { EnvironmentScope } from '../access/environment-scope';
import { Loader } from '../../components/ui/loader/Loader';
import { useFirstSteps } from '../onboarding/first-steps-api';
import { FirstStepsGuide } from '../onboarding/FirstStepsGuide';

// Admin 069, decision 6: an environment is empty until it has its first allowed call. Until then, Sandbox and
// Production show the guide of the first steps in place of the Overview; "Dashboard" opens the Overview
// (?view=dashboard). Demo never shows the guide. When the state cannot be read, the Overview shows.
export function AttentionOverview({ scope }: { scope: EnvironmentScope }) {
  const auth = useAuth();
  const [params, setParams] = useSearchParams();
  const demo = auth.environment?.name === 'demo';
  const steps = useFirstSteps(demo ? undefined : scope);
  const empty = !demo && steps.data ? !steps.data.first_call : false;
  if (!demo && steps.isPending) return <Loader>Loading this environment…</Loader>;
  // Take the tour opens the guide while a step is open, also after the first call (?view=first-steps).
  const view = params.get('view');
  if (steps.data && ((empty && view !== 'dashboard') || view === 'first-steps'))
    return <FirstStepsGuide scope={scope} steps={steps.data} onDashboard={() => setParams(next => { next.set('view', 'dashboard'); return next; })} />;
  return <OverviewDashboard scope={scope} environment={auth.environment?.name || 'Environment'} empty={empty} />;
}
