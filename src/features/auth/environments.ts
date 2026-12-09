import type { EnvironmentRecord } from './AuthContext';

// The environments of a workspace, as the Admin names and orders them. Every workspace has Production and
// Sandbox; the first workspace of a person also has Demo, with the sample (Admin 069, Backend 117).
export const environmentLabels = { production: 'Production', sandbox: 'Sandbox', demo: 'Demo' } as const;
export type EnvironmentLabel = (typeof environmentLabels)[EnvironmentRecord['name']];

export const environmentLabel = (name: EnvironmentRecord['name']): EnvironmentLabel => environmentLabels[name];

// Production, Sandbox, then Demo (Admin 069, decision 4): Production first, where the agents of the company run.
const order: EnvironmentRecord['name'][] = ['production', 'sandbox', 'demo'];
export const byEnvironmentOrder = (a: EnvironmentRecord, b: EnvironmentRecord) => order.indexOf(a.name) - order.indexOf(b.name);
