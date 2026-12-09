import type { Proposal, TupleChange } from './api';
import { findTool, serverName, subjectName, type Catalog } from './model';
import { utc } from './PublishBar';

// What changed in the plan of a proposal between the review and a stale-plan refusal (Admin 068
// Implementation Decision 15). The change list compares documents, so it can stay the same while the
// plan moved, for example after a consent was revoked. Each line names the relation in words, never as
// a tuple (Implementation Decision 4), with what the approval did to it at the review and what it does now.
export type PlanChange = { subject: string; before: string; after: string };

const key = (t: TupleChange) => `${t.object}#${t.relation}@${t.user}`;

// The effect of a plan on one relation: a write sets it, with or without an end; a delete alone removes it.
function effect(plan: Pick<Proposal, 'writes' | 'deletes'>, k: string) {
  const write = plan.writes.find(t => key(t) === k);
  if (write) return write.expires_at ? `sets it to end ${utc(write.expires_at)}` : 'sets it with no end date';
  return plan.deletes.some(t => key(t) === k) ? 'removes it' : 'leaves it as is';
}

// The text after the type prefix of an OpenFGA object, such as user:<connection>|<subject>.
const id = (object: string) => object.slice(object.indexOf(':') + 1);

function decodeGroup(encoded: string) {
  try { return atob(encoded.replace(/-/g, '+').replace(/_/g, '/')); } catch { return encoded; }
}

// The name of a subject, group or person userset of the agent, from the directory and the document.
function who(user: string, catalog: Catalog, proposal: Proposal) {
  const member = user.endsWith('#member');
  const [connection, rest] = id(member ? user.slice(0, -'#member'.length) : user).split('|');
  if (user.startsWith('group:')) {
    const group = decodeGroup(rest ?? '');
    const name = proposal.document.scopes.flatMap(s => s.person_consent?.groups ?? []).find(g => g.id === group)?.name;
    return `the group ${name ?? group}`;
  }
  return subjectName(catalog, connection, rest ?? '');
}

function describe(t: TupleChange, catalog: Catalog, proposal: Proposal) {
  switch (t.relation) {
    case 'delegator': return `Delegation of ${who(t.user, catalog, proposal)}`;
    case 'blocked': return `Block of ${who(t.user, catalog, proposal)}`;
    case 'consent_eligible': return `Harness login eligibility of ${who(t.user, catalog, proposal)}`;
    case 'granted': {
      if (t.object.startsWith('mcp_server:')) return `All tools of ${serverName(catalog, id(t.object))}`;
      const [server, ...tool] = id(t.object).split('/');
      const name = tool.join('/');
      return `Tool ${findTool(catalog, server, name)?.tool ?? name} on ${serverName(catalog, server)}`;
    }
    case 'can_act_on': {
      const [server, type, ...value] = id(t.object).split('/');
      return `Resource ${type} ${value.join('/')} on ${serverName(catalog, server)}`;
    }
    default: return 'Another permission of this agent';
  }
}

// planChanges lists each relation whose effect differs between the reviewed plan and the new one.
export function planChanges(reviewed: Proposal, current: Proposal, catalog: Catalog): PlanChange[] {
  const all = new Map<string, TupleChange>();
  for (const t of [...reviewed.writes, ...reviewed.deletes, ...current.writes, ...current.deletes]) all.set(key(t), t);
  const result: PlanChange[] = [];
  for (const [k, t] of all) {
    const before = effect(reviewed, k), after = effect(current, k);
    if (before !== after) result.push({ subject: describe(t, catalog, current), before, after });
  }
  return result;
}
