import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ACTIONS, EVENTS, Joyride, STATUS, type EventData, type Step, type TooltipRenderProps } from 'react-joyride';
import { Check, Copy, X } from 'lucide-react';
import '../../../src/features/onboarding/first-access.css';
import './first-access.css';
import { demoStops } from './data';

// Admin 069 prototype: the guided tour, animated, over the real screens of the local Admin. The dev stack
// has no Demo environment yet (Backend 117): the first stop adds a "Demo" option to the open environment
// selector in the page only, and the stops run over the seed data of the open Sandbox.

type Target = { path: string; target: string; placement?: Step['placement']; action?: () => Promise<void> };

async function waitFor(selector: string, match?: (element: Element) => boolean, attempts = 40) {
  for (let i = 0; i < attempts; i++) {
    const found = [...document.querySelectorAll(selector)].find(element => !match || match(element));
    if (found) return found as HTMLElement;
    await new Promise(resolve => setTimeout(resolve, 150));
  }
  return undefined;
}

function navigate(path: string) {
  if (`${window.location.pathname}${window.location.search}` === path) return;
  window.history.pushState({}, '', path);
  window.dispatchEvent(new PopStateEvent('popstate'));
}

function closeSidePanel() { document.querySelector<HTMLElement>('.cp-admin-side-panel-close')?.click(); }
async function agentView(label: string) { (await waitFor('.agent-views button', element => element.textContent === label))?.click(); }

// Opens the environment selector and shows Demo as the chosen environment, in the page only.
async function openEnvironments() {
  const trigger = await waitFor('summary.admin-environment');
  const details = trigger?.closest('details');
  if (!details) return;
  details.setAttribute('open', '');
  // The trigger reads Demo while the stop is open.
  const label = [...trigger!.childNodes].find(node => node.nodeType === Node.TEXT_NODE && node.textContent?.trim());
  if (label && label.textContent !== 'Demo') { trigger!.dataset.prototypeLabel = label.textContent ?? ''; label.textContent = 'Demo'; }
  const panel = details.querySelector('.admin-dropdown-panel');
  if (panel && !panel.querySelector('[data-prototype-demo]')) {
    const first = panel.querySelector<HTMLElement>('.admin-dropdown-option');
    if (first) {
      const demo = first.cloneNode(true) as HTMLElement;
      demo.dataset.prototypeDemo = '1';
      demo.classList.add('first-access-demo-option');
      demo.querySelector('span')!.textContent = 'Demo';
      demo.setAttribute('aria-pressed', 'true');
      panel.querySelectorAll('.admin-dropdown-option svg').forEach(svg => { if (!demo.contains(svg)) (svg as SVGElement).style.visibility = 'hidden'; });
      if (!demo.querySelector('svg')) {
        const check = panel.querySelector('.admin-dropdown-option svg');
        if (check) demo.append(check.cloneNode(true));
      }
      demo.querySelector('svg')?.setAttribute('style', '');
      // Demo is the third environment, below Sandbox and Production; a separator, then Manage environments…
      const options = panel.querySelectorAll('.admin-dropdown-option');
      options.forEach(option => { if (option.getAttribute('aria-pressed') === 'true') { option.setAttribute('aria-pressed', 'false'); (option as HTMLElement).dataset.prototypePressed = '1'; } });
      // Production, Sandbox, then Demo.
      options[options.length - 1].after(demo);
      const separator = document.createElement('div');
      separator.className = 'first-access-menu-separator';
      separator.setAttribute('role', 'separator');
      separator.dataset.prototypeDemo = '1';
      const manage = document.createElement('button');
      manage.type = 'button';
      manage.className = 'admin-dropdown-option';
      manage.textContent = 'Manage environments…';
      manage.dataset.prototypeDemo = '1';
      // Opens the detail of the open workspace, where its environments are listed (Account > Workspaces > workspace).
      manage.addEventListener('click', () => void openWorkspaceDetail());
      demo.after(separator, manage);
    }
  }
}

async function openWorkspaceDetail() {
  const name = document.querySelector('summary.admin-workspace span:not(.admin-workspace-avatar)')?.textContent;
  const response = await fetch('/api/v1/workspaces', { credentials: 'include' });
  const items: { tenant_id: string; name: string }[] = response.ok ? (await response.json()).items : [];
  const workspace = items.find(item => item.name === name) ?? items[0];
  navigate(workspace ? `/account/workspaces/${workspace.tenant_id}` : '/account/workspaces');
}

function closeEnvironments() {
  const trigger = document.querySelector<HTMLElement>('summary.admin-environment');
  const label = trigger && [...trigger.childNodes].find(node => node.nodeType === Node.TEXT_NODE && node.textContent === 'Demo');
  if (trigger?.dataset.prototypeLabel && label) { label.textContent = trigger.dataset.prototypeLabel; delete trigger.dataset.prototypeLabel; }
  document.querySelectorAll('[data-prototype-demo]').forEach(node => node.remove());
  document.querySelectorAll<HTMLElement>('[data-prototype-pressed]').forEach(node => { node.setAttribute('aria-pressed', 'true'); delete node.dataset.prototypePressed; });
  document.querySelectorAll<SVGElement>('.admin-dropdown-panel .admin-dropdown-option svg').forEach(svg => { svg.style.visibility = ''; });
  document.querySelector('summary.admin-environment')?.closest('details')?.removeAttribute('open');
}

// The targets of Admin 052, in the order of the stops of data.ts.
const targets: Target[] = [
  { path: '/', target: '.admin-dropdown[open] .admin-dropdown-panel', placement: 'bottom', action: openEnvironments },
  { path: '/', target: 'body', placement: 'center' },
  { path: '/access/integrations?type=identity', target: '.identity-registry', placement: 'top' },
  { path: '/access/integrations?type=custom', target: '.mcp-registry [aria-label="MCP servers table"]', placement: 'top' },
  { path: '/access/context-sources', target: '.source-manager', placement: 'top' },
  { path: '/access', target: '.access-workbench', placement: 'top', action: async () => { closeSidePanel(); await agentView('Delegation and access'); } },
  { path: '/access', target: '.cp-admin-side-panel', placement: 'left', action: async () => {
    await agentView('Delegation and access');
    (await waitFor('.agent-graph-node', element => /\d+ rules?$/.test(element.textContent ?? ''), 20))?.click();
    await waitFor('.cp-admin-side-panel', undefined, 20);
  } },
  { path: '/access', target: '[aria-label="Harness login"]', placement: 'top', action: async () => { closeSidePanel(); await agentView('Identity'); } },
  { path: '/access', target: '[aria-label="Harness login"]', placement: 'top', action: async () => { closeSidePanel(); await agentView('Identity'); } },
  { path: '/access', target: '[aria-label="Harness sessions"]', placement: 'top', action: async () => { closeSidePanel(); await agentView('Harness sessions'); } },
  { path: '/investigate', target: '.trace-list-title', placement: 'bottom' },
  { path: '/', target: 'body', placement: 'center' },
];

const insidePanel = (i: number) => i === 6;
const steps: Step[] = demoStops.map((stop, i) => ({
  target: targets[i].target,
  skipBeacon: true,
  title: stop.title,
  content: stop.content,
  ...(targets[i].placement ? { placement: targets[i].placement } : {}),
  ...(insidePanel(i) ? { hideOverlay: true } : {}),
  data: { code: stop.code },
}));

function TourCode({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  const url = document.querySelector('[aria-label="Harness login"] .identity-value code')?.textContent;
  const command = url ? code.replace('<MCP URL>', url) : code;
  return <div className="tour-tooltip-code">
    <pre><code>{command}</code></pre>
    <button type="button" className="relation-icon-button tour-tooltip-copy" aria-label="Copy command" onClick={() => { void navigator.clipboard?.writeText(command); setCopied(true); setTimeout(() => setCopied(false), 1200); }}>{copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}</button>
  </div>;
}

function TourTooltip({ index, size, step, isLastStep, backProps, closeProps, primaryProps, skipProps, tooltipProps }: TooltipRenderProps) {
  return <div {...tooltipProps} className="tour-tooltip">
    <div className="tour-tooltip-header">
      <span className="cp-admin-label">Step {index + 1} of {size}</span>
      <button {...closeProps} className="cp-admin-icon-button tour-tooltip-close"><X size={16} aria-hidden="true" /></button>
    </div>
    {step.title ? <h2 className="tour-tooltip-title">{step.title}</h2> : null}
    <p className="tour-tooltip-body">{step.content}</p>
    {step.data?.code ? <TourCode code={step.data.code} /> : null}
    <div className="tour-tooltip-actions">
      {isLastStep ? <span /> : <button {...skipProps} className="cp-admin-button cp-admin-button--ghost cp-admin-button--small">Skip tour</button>}
      <div className="tour-tooltip-nav">
        {index > 0 ? <button {...backProps} className="cp-admin-button cp-admin-button--secondary cp-admin-button--small">Back</button> : null}
        <button {...primaryProps} className="cp-admin-button cp-admin-button--small">{isLastStep ? 'Start my setup' : 'Next'}</button>
      </div>
    </div>
  </div>;
}

let start: (() => void) | undefined;

function Player() {
  const [run, setRun] = useState(false);
  const [index, setIndex] = useState(0);

  async function show(next: number) {
    const { path, action, target } = targets[next];
    if (next !== 0) closeEnvironments();
    navigate(path);
    if (action) await action();
    return target === 'body' || Boolean(await waitFor(target, undefined, 20));
  }

  async function go(from: number, step: 1 | -1) {
    for (let next = from; next >= 0 && next < targets.length; next += step) {
      if (await show(next)) { setIndex(next); setRun(true); return; }
    }
    end();
  }

  function end() { setRun(false); closeEnvironments(); closeSidePanel(); navigate('/'); }

  start = () => void go(0, 1);

  function onEvent(data: EventData) {
    if (data.status === STATUS.FINISHED || data.status === STATUS.SKIPPED || data.action === ACTIONS.CLOSE) { end(); return; }
    if (data.type === EVENTS.STEP_AFTER || data.type === EVENTS.TARGET_NOT_FOUND) {
      const step = data.action === ACTIONS.PREV ? -1 : 1;
      void go(data.index + step, step);
    }
  }

  return <Joyride
    steps={steps}
    run={run}
    stepIndex={index}
    {...(insidePanel(index) ? { portalElement: '.cp-admin-side-panel' } : {})}
    continuous
    onEvent={onEvent}
    tooltipComponent={TourTooltip}
    options={{ overlayColor: 'rgba(21, 22, 27, 0.55)', spotlightRadius: 4, zIndex: 120, targetWaitTimeout: 3000, scrollOffset: 100 }}
  />;
}

// Mounts the player once, outside the route tree, so it stays across the screens of the tour.
function mount() {
  if (document.getElementById('prototype-069-tour')) return;
  const host = document.createElement('div');
  host.id = 'prototype-069-tour';
  document.body.append(host);
  createRoot(host).render(<Player />);
}

export function TourPlayerPrototype() {
  return <main className="admin-page cp-admin-container" aria-label="Tour prototype">
    <p className="cp-admin-muted">The tour of Admin 069, animated over the screens of this Admin. The dev stack has no Demo environment yet: the first stop adds "Demo" to the open selector, and the stops run over the seed data of this Sandbox.</p>
    <button type="button" className="cp-admin-button" ref={node => { if (node) mount(); }} onClick={() => { mount(); setTimeout(() => start?.(), 50); }}>Start the tour</button>
  </main>;
}
