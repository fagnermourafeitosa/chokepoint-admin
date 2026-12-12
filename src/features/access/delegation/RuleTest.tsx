import { useMemo, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { ChevronUp, FlaskConical, Info, TriangleAlert } from 'lucide-react';
import { HttpError } from '../../../api/http-client';
import type { AgentScope } from '../agent-api';
import { permissionApi, type RuleTestRequest, type RuleTestResult as Result } from './api';
import { useCatalog } from './catalog';
import { conditionRecord, type Condition } from './model';
import { buildSample, invalidTotals, sampleFieldKey, testInputs, type TestValues } from './ruleTestForm';
import { RuleTestResult } from './RuleTestResult';
import './rule-test.css';

// Admin 071: Test rules, a section of the tool panel under the rules (Open Question 2). It tests the
// rules of the link as the editor holds them, the rule open in the editor included, against a sample
// call with the evaluation of a real call (Backend 120). Nothing is recorded, so no other screen is
// refreshed after a run (Implementation Decision 3).

type Props = { scope: AgentScope; agentId: string; serverId: string; tool: string; rules: Condition[]; effective: Condition[] };

function Field({ label, hint, error, children }: { label: string; hint?: string; error?: string; children: React.ReactNode }) {
  return <label className="cp-admin-field rule-test-field">{label}{children}{error ? <small role="alert" className="rule-test-field-error">{error}</small> : hint ? <small className="cp-admin-muted">{hint}</small> : null}</label>;
}

const failureText = (error: unknown) => {
  if (error instanceof HttpError && error.code === 'invalid_sample') return 'A value of the sample is not valid. Check the marked field.';
  if (error instanceof HttpError && error.status === 400) return 'The rules can not be tested: one of them is not a boolean CEL condition, or reads a limit or a parameter it does not declare. Adding it to the proposal is refused too.';
  if (error instanceof HttpError && error.status === 404) return 'The agent or the tool is no longer available. Reload the page.';
  return 'The test could not run. Try again.';
};

export function RuleTest({ scope, agentId, serverId, tool, rules, effective }: Props) {
  const { catalog } = useCatalog();
  const inputs = useMemo(() => testInputs([...rules, ...effective], catalog, serverId, tool), [rules, effective, catalog, serverId, tool]);
  const bindings = useMemo(() => catalog.bindings(serverId, tool), [catalog, serverId, tool]);
  const [values, setValues] = useState<TestValues>({});
  // Collapsed, the block shows only Run test; it opens the sample form (decided 2026-12-12).
  const [open, setOpen] = useState(false);
  const request: RuleTestRequest = { server_id: serverId, tool, rules: rules.map(r => conditionRecord(r, serverId, tool)), sample: buildSample(inputs, values) };
  const key = JSON.stringify(request);
  const run = useMutation<{ key: string; result: Result }, unknown, RuleTestRequest>({ mutationFn: async body => ({ key: JSON.stringify(body), result: await permissionApi.ruleTest(scope, agentId, body, new AbortController().signal) }) });
  const ran = run.data;
  const invalid = invalidTotals(inputs, values);
  const refused = run.error instanceof HttpError ? sampleFieldKey(run.error.field) : undefined;
  const outdated = !!ran && ran.key !== key;
  const outdatedError = run.isError && JSON.stringify(run.variables) !== key;
  const fieldError = (k: string) => (invalid.has(k) ? 'Type a whole number of 0 or more.' : k === refused && !outdatedError ? 'The platform refused this value.' : undefined);
  const text = (k: string) => (typeof values[k] === 'string' ? (values[k] as string) : '');
  const set = (k: string, v: string | boolean) => setValues(x => ({ ...x, [k]: v }));
  const input = (k: string, type: string) => type === 'boolean' || type === 'bool'
    ? <input type="checkbox" checked={values[k] === true} onChange={e => set(k, e.target.checked)} />
    : <input className="cp-admin-input" inputMode={type === 'integer' ? 'numeric' : type === 'number' ? 'decimal' : undefined} value={text(k)} aria-invalid={fieldError(k) ? true : undefined} onChange={e => set(k, e.target.value)} />;

  if (!open) return <div className="rule-test rule-test--collapsed" data-field="rule-test">
    <button type="button" className="cp-admin-button cp-admin-button--secondary cp-admin-button--small" aria-expanded="false" onClick={() => setOpen(true)}><FlaskConical size={14} aria-hidden="true" />Run test</button>
  </div>;

  return <div className="relation-field rule-test" data-field="rule-test">
    <div className="rule-test-header">
      <span className="relation-label"><FlaskConical size={14} aria-hidden="true" />Test rules</span>
      <button type="button" className="cp-admin-icon-button rule-test-collapse" aria-expanded="true" aria-label="Collapse Test rules" onClick={() => setOpen(false)}><ChevronUp size={16} aria-hidden="true" /></button>
    </div>
    <p className="cp-admin-muted rule-test-intro">Try a sample call against the rules below, in order. The tool is not called and nothing is recorded.</p>

    {inputs.args.length ? <fieldset className="rule-test-group">
      <legend>Call arguments</legend>
      <div className="rule-test-grid">{inputs.args.map(a => <Field key={a.key} label={`${a.name} · ${a.type === 'integer' || a.type === 'number' ? 'number' : a.type === 'boolean' ? 'boolean' : 'text'}`}>{input(a.key, a.type)}</Field>)}</div>
    </fieldset> : null}

    {inputs.attributes.length || inputs.limits.length ? <fieldset className="rule-test-group">
      <legend>Trusted attributes</legend>
      {inputs.attributes.map(a => <Field key={a.key} label={`${a.entity}.${a.name} · ${a.type === 'bool' ? 'boolean' : a.type === 'number' ? 'number' : 'text'}`} hint={a.source}>{input(a.key, a.type)}</Field>)}
      {inputs.limits.map(l => <Field key={l.key} label={`limits.${l.name} · number`} hint="An instance limit of the agent token">{input(l.key, 'number')}</Field>)}
    </fieldset> : null}

    {inputs.earlier.length ? <fieldset className="rule-test-group">
      <legend>Earlier calls</legend>
      {inputs.earlier.map(e => e.usage.operator === 'formerly_within' || e.usage.operator === 'since_within'
        ? <label key={e.key} className="rule-test-check"><input type="checkbox" checked={values[e.key] === true} onChange={x => set(e.key, x.target.checked)} /><span>{e.rule}<small className="cp-admin-muted">{e.hint}</small></span></label>
        : <Field key={e.key} label={e.rule} hint={e.hint} error={fieldError(e.key)}>{input(e.key, e.usage.operator === 'count_distinct' ? 'string' : 'integer')}</Field>)}
    </fieldset> : null}

    <div className="rule-test-run">
      <button type="button" className="cp-admin-button cp-admin-button--secondary cp-admin-button--small" disabled={run.isPending || invalid.size > 0} onClick={() => run.mutate(request)}>{run.isPending ? 'Running…' : 'Run test'}</button>
    </div>

    {run.isError ? <div className="cp-admin-notice rule-test-failure" role="alert"><TriangleAlert size={16} aria-hidden="true" /><p>{failureText(run.error)}</p></div> : null}
    {ran && !run.isError ? <div className={`rule-test-result${outdated ? ' rule-test-result--outdated' : ''}`} aria-live="polite">
      {outdated ? <p className="cp-admin-muted rule-test-outdated"><Info size={14} aria-hidden="true" />The sample or the rules changed. Run the test again.</p> : null}
      <RuleTestResult result={ran.result} proposal={{ rules, bindings, tool }} effective={{ rules: effective, bindings, tool }} />
    </div> : null}
  </div>;
}
