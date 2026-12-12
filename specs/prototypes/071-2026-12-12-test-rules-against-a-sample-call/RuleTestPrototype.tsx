import { useEffect, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { Navigate } from 'react-router';
import { Check, FlaskConical, Info, TriangleAlert, X } from 'lucide-react';
import { WaitingBackend } from '../../../src/features/access/delegation/WaitingBackend';
import { evaluate, initialSample, notCovered, schemaErrors, type RuleResult, type Sample } from './data';
import './rule-test.css';

// Admin 071 layout prototype (Backend 120). It draws no page of its own: opening /prototype/rule-test
// installs an overlay on the real Admin with the demo data and goes to Access. Open refunds-assistant,
// then the relation to refund_order: the tool panel gets the test area under Add rule. The overlay
// lasts until the next full page load. Nothing here writes data or calls the backend.

// The states and words of the decision inspector (Admin 071 Implementation Decision 2). A rule that cannot be
// evaluated blocks a real call, so it shows as Failed, with what was missing.
const stateText = { passed: 'Passed', failed: 'Failed', not_evaluated: 'Not evaluated', error: 'Failed' } as const;

function StateIcon({ state }: { state: RuleResult['state'] }) {
  if (state === 'passed') return <Check size={9} strokeWidth={3} aria-hidden="true" />;
  if (state === 'failed') return <X size={9} strokeWidth={3} aria-hidden="true" />;
  if (state === 'error') return <X size={9} strokeWidth={3} aria-hidden="true" />;
  return null;
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return <label className="cp-admin-field rule-test-field">{label}{children}{hint ? <small className="cp-admin-muted">{hint}</small> : null}</label>;
}

function RuleTest() {
  const [sample, setSample] = useState<Sample>(initialSample);
  const [ran, setRan] = useState<{ sample: Sample } | null>(null);
  const set = (key: keyof Sample) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setSample(s => ({ ...s, [key]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));
  const outdated = ran && JSON.stringify(ran.sample) !== JSON.stringify(sample);
  const errors = ran ? schemaErrors(ran.sample) : [];
  const result = ran && !errors.length ? evaluate(ran.sample) : null;

  return (
    <div className="relation-field rule-test" data-field="rule-test">
      <span className="relation-label"><FlaskConical size={14} aria-hidden="true" />Test rules</span>
      <p className="cp-admin-muted rule-test-intro">Try a sample call against the rules above, in order. The tool is not called and nothing is recorded.</p>

      <fieldset className="rule-test-group">
        <legend>Call arguments</legend>
        <div className="rule-test-grid">
          <Field label="amount · number"><input className="cp-admin-input" inputMode="decimal" value={sample.amount} onChange={set('amount')} /></Field>
          <Field label="customer_id · text"><input className="cp-admin-input" value={sample.customer_id} onChange={set('customer_id')} /></Field>
          <Field label="order_id · text"><input className="cp-admin-input" value={sample.order_id} onChange={set('order_id')} /></Field>
        </div>
      </fieldset>

      <fieldset className="rule-test-group">
        <legend>Trusted attributes</legend>
        <Field label="subject.refund_limit · number" hint="Acme Employee Directory / Employee profile">
          <input className="cp-admin-input" inputMode="decimal" value={sample.refund_limit} onChange={set('refund_limit')} />
        </Field>
      </fieldset>

      <fieldset className="rule-test-group">
        <legend>Earlier calls</legend>
        <Field label="Daily refunds per customer" hint="Amount already refunded to this customer in the last 24 hours">
          <input className="cp-admin-input" inputMode="decimal" value={sample.daily_earlier} onChange={set('daily_earlier')} />
        </Field>
        <Field label="Refunds per customer per hour" hint="Refunds already made to this customer in the last 1 hour">
          <input className="cp-admin-input" inputMode="numeric" value={sample.hour_earlier} onChange={set('hour_earlier')} />
        </Field>
        <label className="rule-test-check">
          <input type="checkbox" checked={sample.listed_before} onChange={set('listed_before')} />
          <span>Check refunds first<small className="cp-admin-muted">list_refunds was called with this order_id in the last 1 hour</small></span>
        </label>
      </fieldset>

      <div className="rule-test-run">
        <button type="button" className="cp-admin-button cp-admin-button--secondary cp-admin-button--small" onClick={() => setRan({ sample })}>Run test</button>
        <WaitingBackend spec="120" tip="Evaluates the rules of this link against the sample with the evaluation of a real call, and changes nothing." />
      </div>

      {ran ? (
        <div className={`rule-test-result${outdated ? ' rule-test-result--outdated' : ''}`} aria-live="polite">
          {outdated ? <p className="cp-admin-muted rule-test-outdated"><Info size={14} aria-hidden="true" />The sample changed. Run the test again.</p> : null}
          {errors.length ? (
            <div className="rule-test-outcome rule-test-outcome--error">
              <strong><TriangleAlert size={16} aria-hidden="true" />The sample does not match the tool schema</strong>
              <ul>{errors.map(e => <li key={e}>{e}</li>)}</ul>
              <small>A real call stops here, before the rules.</small>
            </div>
          ) : result ? (
            <>
              <ol className="rule-test-rules">
                {result.results.map(r => (
                  <li key={r.name} data-state={r.state}>
                    <span className="rule-test-dot"><StateIcon state={r.state} /></span>
                    <div>
                      <strong>{r.name}</strong>
                      <small>{stateText[r.state]}</small>
                      {r.state === 'failed' ? <p className="rule-test-clause">{r.reason === 'reach_limit' ? 'Limit reached' : 'Rule not met'}: <strong>{r.clause}</strong></p> : null}
                      {r.state === 'error' ? <p className="rule-test-clause">Could not evaluate: <strong>{r.error}</strong></p> : null}
                      {r.read && r.state !== 'not_evaluated' ? <p className="cp-admin-muted rule-test-read">Read {r.read}, this call included.</p> : null}
                    </div>
                  </li>
                ))}
              </ol>
              {/* The collapsed info of the rule editor ("How limits count", ConditionEditor.tsx). */}
              <details className="limit-notes">
                <summary><Info size={14} aria-hidden="true" />Only the rules are tested</summary>
                <ul>
                  <li>A pass here is not permission to call.</li>
                  {notCovered.map(t => <li key={t}>Not checked: {t}.</li>)}
                </ul>
              </details>
            </>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

let root: Root | null = null;
let host: HTMLElement | null = null;

function apply() {
  const panel = document.querySelector<HTMLElement>('aside.relation-panel.relation-sections');
  const tool = document.querySelector('.cp-admin-side-panel')?.textContent ?? '';
  if (!panel || !tool.includes('refund_order')) {
    if (host && !host.isConnected) { root?.unmount(); root = null; host = null; }
    return;
  }
  if (host?.isConnected && host.parentElement === panel) return;
  const add = [...panel.children].find(c => c.classList.contains('relation-add-button'));
  if (!add) return;
  root?.unmount();
  host = document.createElement('div');
  host.className = 'rule-test-host';
  add.after(host);
  root = createRoot(host);
  root.render(<RuleTest />);
}

let installed = false;
function install() {
  if (installed) return;
  installed = true;
  new MutationObserver(() => apply()).observe(document.body, { subtree: true, childList: true });
  apply();
}

export function RuleTestOverlayPrototype() {
  useEffect(() => { install(); }, []);
  install();
  return <Navigate to="/access?environment=production" replace />;
}
