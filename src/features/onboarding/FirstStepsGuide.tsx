import { useState } from 'react';
import { useNavigate } from 'react-router';
import { Check, ChevronLeft } from 'lucide-react';
import type { EnvironmentScope } from '../access/environment-scope';
import type { FirstSteps } from './first-steps-api';
import { doneCount, guideSteps } from './guide-steps';
import { FirstCallDialog } from './FirstCallDialog';
import './first-steps.css';

// Admin 069, decisions 5 to 7: the guide of the first steps, in place of the Overview of an environment
// without an allowed call. Each step is marked from the real state of the environment (Backend 117). The
// current step, the first one not done, has the primary button. "Dashboard" goes back to the Overview.
export function FirstStepsGuide({ scope, steps, onDashboard }: { scope: EnvironmentScope; steps: FirstSteps; onDashboard: () => void }) {
  const navigate = useNavigate();
  const [calling, setCalling] = useState(false);
  const current = guideSteps.find(step => !steps[step.key])?.key;
  return <section className="cp-admin-panel first-steps" aria-labelledby="first-steps-title">
    <header className="first-steps-header">
      <div>
        <span className="cp-admin-label">FIRST STEPS</span>
        <h2 id="first-steps-title" className="first-steps-title">From your MCP server to the first call</h2>
        <p className="cp-admin-muted">Each step is marked when it exists in this environment.</p>
      </div>
      <div className="first-steps-header-actions">
        <span className="mcp-badge">{doneCount(steps)} of {guideSteps.length} done</span>
        <button type="button" className="cp-admin-button cp-admin-button--ghost cp-admin-button--small" onClick={onDashboard}><ChevronLeft size={16} aria-hidden="true" /> Dashboard</button>
      </div>
    </header>
    <ol className="first-steps-list">
      {guideSteps.map((step, i) => {
        const state = steps[step.key] ? 'done' : step.key === current ? 'current' : 'next';
        return <li key={step.key} className="first-steps-item" data-state={state}>
          <span className="first-steps-number" aria-hidden="true">{state === 'done' ? <Check size={16} /> : i + 1}</span>
          <div className="first-steps-text">
            <strong>{step.title}</strong>
            <span className="cp-admin-muted">{step.detail}</span>
          </div>
          <div className="first-steps-action">
            {state === 'done' ? <span className="mcp-badge" data-tone="success">Done</span>
              : <button type="button" className={`cp-admin-button cp-admin-button--small${state === 'current' ? '' : ' cp-admin-button--ghost'}`} onClick={() => (step.path ? navigate(step.path) : setCalling(true))}>{step.action}</button>}
          </div>
        </li>;
      })}
    </ol>
    {calling ? <FirstCallDialog scope={scope} onClose={() => setCalling(false)} /> : null}
  </section>;
}
