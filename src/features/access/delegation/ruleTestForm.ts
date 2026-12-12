import type { RuleSample } from './api';
import { findTool, type Catalog, type Condition } from './model';
import type { Usage } from './usage';

// Admin 071: the inputs of the rule test, built from what the rules of the link read (Implementation
// Decision 1). Every scalar argument of the reviewed schema is an input, because a sample without a
// required argument stops at the schema, as a real call does; the trusted attributes, limit lines and
// instance limits are those the rules read. Values stay in the panel: never stored or put in the URL.

export type ArgumentInput = { key: string; name: string; type: string };
export type AttributeInput = { key: string; entity: 'subject' | 'resource'; binding: string; name: string; type: string; source?: string };
export type EarlierInput = { key: string; usage: Usage; rule: string; hint: string };
export type LimitInput = { key: string; name: string };
export type TestInputs = { args: ArgumentInput[]; attributes: AttributeInput[]; earlier: EarlierInput[]; limits: LimitInput[] };
export type TestValues = Record<string, string | boolean>;

const attributeRead = /(subject|resource)\.properties\.chokepoint\["([^"\\]+)"\]\.values\["([^"\\]+)"\]/g;
const limitRead = /context\.chokepoint\.limits\["([^"\\]+)"\]/g;
const argumentRead = /context\.chokepoint\.arguments\["([^"\\]+)"\]/g;

const windowText = (u: Usage) => `in the last ${u.windowValue} ${u.windowValue === 1 ? u.windowUnit.slice(0, -1) : u.windowUnit}`;

// What each limit line counted before this call, in the words of the editor (Admin 054).
function earlierHint(u: Usage, tool: string) {
  const per = u.key ? ` for this ${u.key}` : '';
  switch (u.operator) {
    case 'sum': return `Sum of ${u.argument} already reached${per} ${windowText(u)}`;
    case 'count_calls': return `Calls of ${tool} already allowed${per} ${windowText(u)}`;
    case 'count_distinct': return `Values of ${u.argument} already seen ${windowText(u)}, separated by commas`;
    case 'formerly_within': return `${u.tool} was called with this ${u.match?.argument} ${windowText(u)}`;
    case 'since_within': return `${u.tool} was called after the latest ${u.anchorTool} with this ${u.match?.argument} ${windowText(u)}`;
  }
}

export function testInputs(rules: Condition[], catalog: Catalog, serverId: string, tool: string): TestInputs {
  const schema = findTool(catalog, serverId, tool)?.schema ?? {};
  const read = new Set(rules.flatMap(r => [...r.expression.matchAll(argumentRead)].map(m => m[1])));
  // The arguments that the rules read come first.
  const args = Object.entries(schema).map(([name, type]) => ({ key: `arg:${name}`, name, type })).sort((a, b) => Number(read.has(b.name)) - Number(read.has(a.name)));
  const bindings = catalog.bindings(serverId, tool);
  const attributes = new Map<string, AttributeInput>();
  for (const r of rules) for (const m of r.expression.matchAll(attributeRead)) {
    const [, entity, binding, name] = m as unknown as [string, 'subject' | 'resource', string, string];
    const b = bindings.find(x => x.id === binding);
    const key = `attr:${entity}:${binding}:${name}`;
    if (!attributes.has(key)) attributes.set(key, { key, entity, binding, name, type: b?.attributes.find(a => a.name === name)?.type ?? 'string', source: b?.source });
  }
  // A limit line kept by the proposal is in both sets of rules: one input.
  const earlier = [...new Map(rules.flatMap(r => r.usage.map(u => [u.id, { key: `earlier:${u.id}`, usage: u, rule: r.name, hint: earlierHint(u, tool) }] as const))).values()];
  const limits = [...new Set(rules.flatMap(r => [...r.limits, ...[...r.expression.matchAll(limitRead)].map(m => m[1])]))].map(name => ({ key: `limit:${name}`, name }));
  return { args, attributes: [...attributes.values()], earlier, limits };
}

// A number field sends a number when it reads as one, and its text otherwise, so that the schema
// check names it. An empty field is not sent.
function typed(type: string, value: string | boolean | undefined): unknown {
  if (typeof value === 'boolean') return value;
  if (value === undefined || value.trim() === '') return undefined;
  if (type === 'integer' || type === 'number') return Number.isFinite(Number(value)) ? Number(value) : value;
  return value;
}

// The fields of the sample that hold a whole number: an earlier sum or count. A value that is not a
// whole number of zero or more is refused in the field, before any request (review of Backend 120,
// 2026-12-12). An empty field means no earlier calls.
export function invalidTotals(inputs: TestInputs, values: TestValues): Set<string> {
  const counted = inputs.earlier.filter(e => e.usage.operator === 'sum' || e.usage.operator === 'count_calls');
  return new Set(counted.filter(e => { const v = values[e.key]; return typeof v === 'string' && v.trim() !== '' && !/^\d+$/.test(v.trim()); }).map(e => e.key));
}

// The input key of a field that the backend names in a refused sample (sample.earlier.<id>.total,
// sample.limits…), to mark it.
export function sampleFieldKey(field: string | undefined): string | undefined {
  const earlier = field?.match(/^sample\.earlier\.([^.]+)/);
  return earlier ? `earlier:${earlier[1]}` : undefined;
}

export function buildSample(inputs: TestInputs, values: TestValues): RuleSample {
  const sample: RuleSample = { arguments: {} };
  for (const a of inputs.args) {
    const v = typed(a.type, values[a.key]);
    if (v !== undefined) sample.arguments[a.name] = v;
  }
  for (const a of inputs.attributes) {
    const v = typed(a.type === 'bool' ? 'boolean' : a.type, values[a.key]);
    if (v === undefined) continue;
    const entity = (sample.attributes ??= {})[a.entity] ??= {};
    (entity[a.binding] ??= {})[a.name] = v;
  }
  for (const e of inputs.earlier) {
    const v = values[e.key];
    const earlier = (sample.earlier ??= {});
    if (e.usage.operator === 'formerly_within' || e.usage.operator === 'since_within') earlier[e.usage.id] = { seen: v === true };
    else if (e.usage.operator === 'count_distinct') earlier[e.usage.id] = { values: typeof v === 'string' ? v.split(',').map(x => x.trim()).filter(Boolean) : [] };
    else if (typeof v === 'string' && /^\d+$/.test(v.trim())) earlier[e.usage.id] = { total: Number(v.trim()) };
  }
  for (const l of inputs.limits) {
    const v = typed('number', values[l.key]);
    if (v !== undefined) (sample.limits ??= {})[l.name] = v;
  }
  return sample;
}
