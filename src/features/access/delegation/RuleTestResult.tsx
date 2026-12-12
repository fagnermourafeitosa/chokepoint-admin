import { Check, Info, TriangleAlert, X } from 'lucide-react';
import type { RuleTestResult as Result, RuleTestRule, RuleTestRules } from './api';
import type { CatalogBinding, Condition } from './model';
import { celSentence } from './RuleBuilder';

// Admin 071: the result of a rule test in the states and words of the decision inspector (Implementation
// Decision 2): Passed, Failed or Not evaluated with the path dot of the inspector, Rule not met or Limit
// reached with the failed clause as a sentence. A rule that can not be evaluated blocks a real call, so it
// shows as Failed with what was missing. With rules in effect that decide the sample differently, a chip names their result.

const stateText = { passed: 'Passed', failed: 'Failed', not_evaluated: 'Not evaluated', error: 'Failed' } as const;

// What the test does not evaluate (Backend 120 Implementation Decision 5), by code.
const notCoveredText: Record<string, string> = {
  delegation: 'who delegates to the agent',
  grant: 'the grant of the tool',
  allowed_values_parameter: 'the allowed values parameter',
  token_instance_limits: 'the instance limits of a token',
  context_source_freshness: 'whether the context source answers and how fresh its values are',
  limit_window: 'the window of a limit: the earlier totals count as inside it',
  barricade: 'a tool suspended by Barricade',
  lethal_trifecta: 'the lethal trifecta',
  enforcement_mode: 'Report-only',
};

const errorText = (e: NonNullable<RuleTestRule['error']>) => {
  switch (e.code) {
    case 'missing_argument': return `the argument ${e.name} is missing`;
    case 'missing_attribute': return `the trusted attribute ${e.name} has no value`;
    case 'invalid_usage': return `${e.name} is missing or is not a positive whole number, so the limit can not count this call`;
    default: return 'the expression could not be evaluated';
  }
};

const shown = (v: unknown) => (typeof v === 'number' ? v.toLocaleString('en-US') : String(v));

// The value that a limit line read, this call included.
function readText(value: unknown, usage: Condition['usage'][number] | undefined) {
  if (!usage) return shown(value);
  switch (usage.operator) {
    case 'sum': return `sum of ${usage.argument}: ${shown(value)}`;
    case 'count_calls': return `count of calls: ${shown(value)}`;
    case 'count_distinct': return `count_distinct of ${usage.argument}: ${shown(value)}`;
    case 'formerly_within': return value ? `${usage.tool} was called` : `${usage.tool} was not called`;
    case 'since_within': return value ? `${usage.tool} was called since ${usage.anchorTool}` : `${usage.tool} was not called since ${usage.anchorTool}`;
  }
}

// Only a count or a sum includes the call under test; formerly_within and since_within read earlier calls.
const counts = new Set(['sum', 'count_calls', 'count_distinct']);

type Context = { rules: Condition[]; bindings: CatalogBinding[]; tool: string };

function Dot({ state }: { state: RuleTestRule['state'] }) {
  return <span className="rule-test-dot">{state === 'passed' ? <Check size={9} strokeWidth={3} aria-hidden="true" /> : state === 'not_evaluated' ? null : <X size={9} strokeWidth={3} aria-hidden="true" />}</span>;
}

function Rule({ r, context, added }: { r: RuleTestRule; context: Context; added: boolean }) {
  const rule = context.rules.find(x => x.id === r.id);
  const clause = r.clause ? celSentence(r.clause, context.bindings, rule?.usage, context.tool) : undefined;
  return <li data-state={r.state}>
    <Dot state={r.state} />
    <div>
      <strong>{r.name}{added ? <span className="mcp-badge draft-badge">New</span> : null}</strong>
      <small>{stateText[r.state]}</small>
      {r.state === 'failed' ? <p className="rule-test-clause">{r.reason === 'reach_limit' ? 'Limit reached' : 'Rule not met'}{clause ? <>: <strong>{clause}</strong></> : r.clause ? <>: <code>{r.clause}</code></> : null}</p> : null}
      {r.state === 'failed' && r.error ? <p className="rule-test-clause">{errorText(r.error)}.</p> : null}
      {r.state === 'error' && r.error ? <p className="rule-test-clause">Could not evaluate: <strong>{errorText(r.error)}</strong>.</p> : null}
      {r.usage?.length && r.state !== 'not_evaluated' ? <p className="cp-admin-muted rule-test-read">Read {r.usage.map(u => readText(u.value, rule?.usage.find(x => x.id === u.id))).join('; ')}{r.usage.some(u => counts.has(u.operator)) ? ', this call included' : ''}.</p> : null}
    </div>
  </li>;
}

function Rules({ result, context, added }: { result: RuleTestRules; context: Context; added: Set<string> }) {
  if (!result.rules.length) return <p className="cp-admin-muted">No rules on this tool: the rules allow the call.</p>;
  return <ol className="rule-test-rules">{result.rules.map(r => <Rule key={r.id} r={r} context={context} added={added.has(r.id)} />)}</ol>;
}

const wasText = { allowed: 'Was allowed', denied: 'Was denied', error: 'Could not be evaluated' } as const;

export function RuleTestResult({ result, proposal, effective }: { result: Result; proposal: Context; effective: Context }) {
  if (!result.schema.valid) return <div className="rule-test-outcome">
    <strong><TriangleAlert size={16} aria-hidden="true" />The sample does not match the tool schema</strong>
    <ul>{result.schema.errors.map(e => <li key={e}>{e}</li>)}</ul>
    <small>A real call stops here, before the rules.</small>
  </div>;
  if (!result.proposal) return null;
  // One list, the proposal: its rule states already give the result. The rules in effect only show
  // when they decide the sample differently, as a chip with their result (decided 2026-12-12).
  const was = result.in_effect && result.in_effect.result !== result.proposal.result ? result.in_effect.result : undefined;
  const added = new Set(proposal.rules.filter(r => result.in_effect && !effective.rules.some(e => e.id === r.id)).map(r => r.id));
  return <>
    {was ? <p className="rule-test-verdict"><span className="mcp-badge draft-badge">{wasText[was]}</span></p> : null}
    <Rules result={result.proposal} context={proposal} added={added} />
    {/* The collapsed info of the rule editor ("How limits count", ConditionEditor.tsx). */}
    <details className="limit-notes">
      <summary><Info size={14} aria-hidden="true" />Only the rules are tested</summary>
      <ul>
        <li>A pass here is not permission to call.</li>
        {result.not_covered.map(code => <li key={code}>Not checked: {notCoveredText[code] ?? code}.</li>)}
      </ul>
    </details>
  </>;
}
