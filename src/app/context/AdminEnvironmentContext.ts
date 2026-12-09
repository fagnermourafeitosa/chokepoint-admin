import { createContext } from 'react';
import type { EnvironmentLabel } from '../../features/auth/environments';
export type Environment = EnvironmentLabel;

export const AdminEnvironmentContext = createContext<Environment | null>(null);
