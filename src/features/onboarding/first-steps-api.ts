import { useQuery } from '@tanstack/react-query';
import { httpClient } from '../../api/http-client';
import type { EnvironmentScope } from '../access/environment-scope';

// Backend 117, decision 7: the state of the five first steps of an environment, read from its records.
export type FirstSteps = {
  mcp_server: boolean;
  identity_provider: boolean;
  agent: boolean;
  approved_permission: boolean;
  first_call: boolean;
};

export const firstStepsKey = (s: EnvironmentScope) => ['first-steps', s.userId, s.tenantId, s.environmentId] as const;

export function useFirstSteps(scope: EnvironmentScope | undefined) {
  return useQuery({
    queryKey: scope ? firstStepsKey(scope) : ['first-steps', 'none'],
    queryFn: ({ signal }) => httpClient<FirstSteps>(`/v1/workspaces/${scope!.tenantId}/environments/${scope!.environmentId}/first-steps`, { signal }),
    enabled: !!scope,
    // A step is done in any browser: the guide reads the state again when the person comes back to it.
    refetchOnWindowFocus: true,
  });
}
