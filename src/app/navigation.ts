import type { ComponentType } from 'react';
import { accessRoutes } from '../features/access/routes';
import { AccessPage } from '../pages/AccessPage';
import { InvestigatePage } from '../pages/InvestigatePage';
import { OverviewPage } from '../pages/OverviewPage';

type NavigationRoute = {
  path: string;
  label: string;
  Page: ComponentType;
  children?: readonly { path: string; Page: ComponentType }[];
  // Admin 070: the permission that opens the screen. A member has only the dashboard.
  needs: 'dashboard' | 'view';
};

export const navigation: readonly NavigationRoute[] = [
  { path: '/', label: 'Overview', Page: OverviewPage, needs: 'dashboard' },
  { path: '/access', label: 'Access', Page: AccessPage, children: accessRoutes, needs: 'view' },
  { path: '/investigate', label: 'Investigate', Page: InvestigatePage, needs: 'view' },
] as const;
