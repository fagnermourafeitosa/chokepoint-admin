import { useEffect, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router';
import { ACTIONS, EVENTS, Joyride, STATUS, type EventData, type Step, type TooltipRenderProps } from 'react-joyride';
import { Check, Copy, Route, X } from 'lucide-react';
import { Tooltip } from '../../components/ui/tooltip/Tooltip';
import { useAuth } from '../auth/AuthContext';
import { environmentParam } from '../auth/useAuthState';
import { isDemoSession } from '../demo/demo';
import { canEdit, canView } from '../auth/permissions';
import { guideSteps } from './guide-steps';
import { useFirstSteps } from './first-steps-api';
import { tourStops, type StopAction } from './tourStops';
import './first-access.css';

// Admin 052 and Admin 069: a guided tour (react-joyride 3) through the real screens of the Demo environment.
// It opens by itself once per browser (Admin 052, "Start once, in the browser") in a workspace with a Demo
// environment, and goes there first (Admin 069, decision 2); the public demo, which has none, runs it in
// its Sandbox (Admin 066). The last stop, Skip and Close go to the Sandbox. It knows no name of the
// sample: a stop whose target is not on the screen is skipped.
const seenKey = 'admin.first-access-tour.seen';

function seen() {
  try { return window.localStorage.getItem(seenKey) === '1'; } catch { return false; }
}

function markSeen() {
  try { window.localStorage.setItem(seenKey, '1'); } catch { /* the tour opens again next time */ }
}

async function waitFor(selector: string, match?: (element: Element) => boolean, attempts = 40) {
  for (let i = 0; i < attempts; i++) {
    const found = [...document.querySelectorAll(selector)].find(element => !match || match(element));
    if (found) return found as HTMLElement;
    await new Promise(resolve => setTimeout(resolve, 150));
  }
  return undefined;
}

function closeSidePanel() {
  document.querySelector<HTMLElement>('.cp-admin-side-panel-close')?.click();
}

async function agentView(label: string) {
  (await waitFor('.agent-views button', element => element.textContent === label))?.click();
}

const environmentMenu = () => document.querySelector('summary.admin-environment')?.closest('details');

// The tour opens the part of the screen that a stop shows: the environment selector, the views of the agent
// and the side panel of a tool.
const actions: Record<StopAction, () => Promise<void>> = {
  environments: async () => { await waitFor('summary.admin-environment'); environmentMenu()?.setAttribute('open', ''); },
  'agent-delegation': async () => { closeSidePanel(); await agentView('Delegation and access'); },
  'tool-rules': async () => {
    await agentView('Delegation and access');
    // The first tool that has a rule ("1 rule", "2 rules").
    (await waitFor('.agent-graph-node', element => /\d+ rules?$/.test(element.textContent ?? ''), 20))?.click();
    await waitFor('.cp-admin-side-panel', undefined, 20);
  },
  'agent-identity': async () => { closeSidePanel(); await agentView('Identity'); },
  'agent-sessions': async () => { closeSidePanel(); await agentView('Harness sessions'); },
};

// An explicit `placement: undefined` breaks react-joyride 3.2.0, so absent keys stay absent.
// The side panel is a modal dialog in the top layer, and the page outside it is inert: on that stop the
// tooltip renders inside the dialog, and the dialog backdrop replaces the tour overlay.
const insidePanel = (action?: StopAction) => action === 'tool-rules';
// The stops about the Demo environment show only in a workspace that has one; elsewhere, as in the public
// demo (Admin 066), the tour keeps its earlier stops, count and last button (Admin 069, decision 3).
// A person who cannot edit the workspace has no setup to start: the tour leaves out the setup stop and
// ends with Done (Admin 069, decision 11).
const stopsWithDemo = tourStops;
const stopsWithDemoToView = tourStops.filter(stop => !stop.setup);
const stopsWithoutDemo = tourStops.filter(stop => !stop.demo);
const stepsOf = (stops: typeof tourStops, last: string): Step[] => stops.map(({ path: _path, action, code, demo: _demo, setup: _setup, ...stop }) => ({
  ...stop,
  // react-joyride 3.2.0 shows a beacon before a targeted stop unless it is skipped.
  skipBeacon: true,
  ...(insidePanel(action) ? { hideOverlay: true } : {}),
  data: { code, last },
}));
const stepsWithDemo = stepsOf(stopsWithDemo, 'Start my setup');
const stepsWithDemoToView = stepsOf(stopsWithDemoToView, 'Done');
const stepsWithoutDemo = stepsOf(stopsWithoutDemo, 'Done');

// The command is ready to paste: <MCP URL> becomes the MCP URL that the Harness login card shows.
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
        <button {...primaryProps} className="cp-admin-button cp-admin-button--small">{isLastStep ? (step.data as { last: string }).last : 'Next'}</button>
      </div>
    </div>
  </div>;
}

export function FirstAccessTour() {
  const navigate = useNavigate();
  const auth = useAuth();
  const [run, setRun] = useState(false);
  const [index, setIndex] = useState(0);
  // Set when the tour waits for the switch to the Demo environment before its first stop.
  const [starting, setStarting] = useState(false);
  const demo = auth.environments.find(environment => environment.name === 'demo');
  const sandbox = auth.environments.find(environment => environment.name === 'sandbox');
  const inDemo = auth.environment?.name === 'demo';
  const publicDemo = isDemoSession(auth.session);
  // Admin 070: the stops and the guide are screens of Access and Investigate, which a member (no can_view)
  // does not open, so a member has no tour.
  const viewer = canView(auth.workspace);
  // The guide is for a person who can edit (Admin 069 with Admin 070); a viewer takes the tour.
  const editor = canEdit(auth.workspace);
  const scope = editor && auth.session && auth.workspace && auth.environment && !inDemo
    ? { userId: auth.session.user.id, tenantId: auth.workspace.tenant_id, environmentId: auth.environment.id } : undefined;
  const steps = useFirstSteps(scope);
  const stops = !demo ? stopsWithoutDemo : editor ? stopsWithDemo : stopsWithDemoToView;

  // Opens the screen of a stop and its part of the screen; returns false when the target is not there.
  async function show(next: number) {
    const { path, action, target } = stops[next];
    if (action !== 'environments') environmentMenu()?.removeAttribute('open');
    const url = new URL(path, window.location.origin);
    const params = new URLSearchParams(window.location.search);
    if (window.location.pathname !== url.pathname || [...url.searchParams].some(([key, value]) => params.get(key) !== value)) navigate(path);
    if (action) await actions[action]();
    return target === 'body' || Boolean(await waitFor(target, undefined, 20));
  }

  // Moves to the next stop in a direction, skipping each stop whose target is missing.
  async function go(from: number, step: 1 | -1) {
    for (let next = from; next >= 0 && next < stops.length; next += step) {
      if (await show(next)) {
        setIndex(next);
        setRun(true);
        return;
      }
    }
    end();
  }

  // Starts the tour on the Demo environment of the workspace, or in place when it has none.
  function start() {
    if (demo && !inDemo) {
      auth.chooseEnvironment(demo.id);
      setStarting(true);
      return;
    }
    void go(0, 1);
  }

  // The last stop, Skip and Close mark the tour seen and open the Sandbox (Admin 069, decision 2).
  function end() {
    setRun(false);
    markSeen();
    environmentMenu()?.removeAttribute('open');
    if (sandbox && auth.environment?.id !== sandbox.id) auth.chooseEnvironment(sandbox.id);
    if (demo) navigate('/');
  }

  useEffect(() => {
    if (starting && inDemo) {
      setStarting(false);
      void go(0, 1);
    }
    // go reads the current environment: it runs once the switch to Demo is done.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [starting, inDemo]);

  useEffect(() => {
    if (viewer && (demo || publicDemo) && !seen()) start();
    // The tour starts by itself once, when the workspace with a Demo environment opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [demo?.id, publicDemo, viewer]);

  // Admin 069, decision 6: in Sandbox and Production, Take the tour opens the guide of the first steps while a
  // step is open, and the tour once the five steps are done. In Demo it opens the tour.
  function takeTheTour() {
    const open = steps.data ? guideSteps.some(step => !steps.data![step.key]) : editor && !inDemo && !publicDemo;
    // The address keeps the environment of the screen (Admin bug-002), so the guide is the one of this environment.
    if (editor && !inDemo && !publicDemo && open) navigate(`/?view=first-steps${auth.environment ? `&${environmentParam}=${auth.environment.name}` : ''}`);
    else start();
  }

  function onEvent(data: EventData) {
    if (data.status === STATUS.FINISHED || data.status === STATUS.SKIPPED || data.action === ACTIONS.CLOSE) {
      end();
      return;
    }
    if (data.type === EVENTS.STEP_AFTER || data.type === EVENTS.TARGET_NOT_FOUND) {
      const step = data.action === ACTIONS.PREV ? -1 : 1;
      void go(data.index + step, step);
    }
  }

  return <>
    <Joyride
      steps={!demo ? stepsWithoutDemo : editor ? stepsWithDemo : stepsWithDemoToView}
      run={run}
      stepIndex={index}
      {...(insidePanel(stops[index]?.action) ? { portalElement: '.cp-admin-side-panel' } : {})}
      continuous
      onEvent={onEvent}
      tooltipComponent={TourTooltip}
      options={{ overlayColor: 'rgba(21, 22, 27, 0.55)', spotlightRadius: 4, zIndex: 120, targetWaitTimeout: 3000, scrollOffset: 100 /* the Admin header is fixed and 75px tall */ }}
    />
    {/* Admin 058: bottom left, the height of the footer buttons, with a tour icon. A page with a footer of
        actions (the tool review) gives it a slot, so it shares the line of its buttons. */}
    {run || !viewer ? null : <TourSlot><span className="first-access-restart"><Tooltip content="Take the tour"><button type="button" className="cp-admin-button cp-admin-button--secondary first-access-restart-button" aria-label="Take the tour" onClick={takeTheTour}><Route size={18} aria-hidden="true" /></button></Tooltip></span></TourSlot>}
  </>;
}

// TourSlot renders the button into the [data-tour-slot] of the page when there is one (Admin 058), and
// in place otherwise. It follows the slot as pages mount and unmount.
function TourSlot({ children }: { children: ReactNode }) {
  const [slot, setSlot] = useState<Element | null>(() => document.querySelector('[data-tour-slot]'));
  useEffect(() => {
    const find = () => setSlot(document.querySelector('[data-tour-slot]'));
    const observer = new MutationObserver(find);
    observer.observe(document.body, { childList: true, subtree: true });
    find();
    return () => observer.disconnect();
  }, []);
  return slot ? createPortal(children, slot) : <>{children}</>;
}
