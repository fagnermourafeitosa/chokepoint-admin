// Admin 074 prototype: fixed data. Acme, the company of the demo instance. Nothing here is a real
// field, endpoint or state; the specification owns the meaning.

export type Role = 'superadmin' | 'admin' | 'viewer' | 'member';
export type Status = 'active' | 'invited' | 'expired';

export type WorkspaceOption = { value: string; label: string; role: Role };

export type Person = {
  id: string;
  name?: string;
  email: string;
  role: Role;
  status: Status;
  // Active: when the person joined. Invited or expired: when the invitation was sent, and by whom.
  date: string;
  by?: string;
  you?: boolean;
};

export const roleLabels: Record<Role, string> = { superadmin: 'Superadmin', admin: 'Admin', viewer: 'Viewer', member: 'Member' };

export const roleHelp: Record<Role, string> = {
  superadmin: 'Renames and deletes the workspace and decides who is admin',
  admin: 'Configures everything in Sandbox and Production',
  viewer: 'Reads every screen and changes nothing',
  member: 'Sees the Overview only',
};

export const workspaces: WorkspaceOption[] = [
  { value: 'acme', label: 'Acme', role: 'superadmin' },
  { value: 'acme-labs', label: 'Acme Labs', role: 'admin' },
];

export const people: Record<string, Person[]> = {
  acme: [
    { id: 'p1', name: 'Beatriz Nunes', email: 'beatriz@acme.test', role: 'superadmin', status: 'active', date: '2026-11-12', you: true },
    { id: 'p2', name: 'Rafael Costa', email: 'rafael.costa@acme.test', role: 'superadmin', status: 'active', date: '2026-11-14' },
    { id: 'p3', name: 'Marina Albuquerque', email: 'marina.albuquerque@acme.test', role: 'admin', status: 'active', date: '2026-11-20' },
    { id: 'p4', name: 'Camila Duarte', email: 'camila.duarte@acme.test', role: 'viewer', status: 'active', date: '2026-12-02' },
    { id: 'p5', name: 'Diego Martins', email: 'diego.martins@acme.test', role: 'member', status: 'active', date: '2026-12-05' },
    { id: 'p6', email: 'joao.pereira@acme.test', role: 'admin', status: 'invited', date: '2026-12-17', by: 'Beatriz Nunes' },
    { id: 'p7', email: 'security@acme.test', role: 'viewer', status: 'expired', date: '2026-12-08', by: 'Rafael Costa' },
  ],
  'acme-labs': [
    { id: 'q1', name: 'Rafael Costa', email: 'rafael.costa@acme.test', role: 'superadmin', status: 'active', date: '2026-11-15' },
    { id: 'q2', name: 'Beatriz Nunes', email: 'beatriz@acme.test', role: 'admin', status: 'active', date: '2026-11-15', you: true },
    { id: 'q3', name: 'Diego Martins', email: 'diego.martins@acme.test', role: 'member', status: 'active', date: '2026-12-05' },
    { id: 'q4', email: 'ana.lima@acme.test', role: 'viewer', status: 'invited', date: '2026-12-18', by: 'Beatriz Nunes' },
  ],
};

// The invitation that the accept page reads from its link.
export const invitation = { workspace: 'Acme', role: 'admin' as Role, invitedBy: 'Rafael Costa', email: 'joao.pereira@acme.test', expires: '2026-12-24' };
