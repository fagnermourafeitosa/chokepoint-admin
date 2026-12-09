import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { Check, ChevronLeft, Copy, X } from 'lucide-react';
import { SelectMenu } from '../../../src/components/ui/dropdown/SelectMenu';
import { ChokepointTokenSetup, typedAudience } from '../../../src/features/mcp/ChokepointTokenSetup';
import { WaitingBackend } from '../../../src/features/access/delegation/WaitingBackend';
import '../../../src/components/ui/dialog/dialog.css';
import '../../../src/features/mcp/mcp.css';
import '../../../src/features/onboarding/first-access.css';
import { demoStops, guideSteps, ownWorkspace, sandboxAgents, sandboxServers, sandboxTrust, typedEndpoint } from './data';
import { claudeCodeCommand, frameworks, serviceSnippet, snippet, type CallWay, type Framework } from './snippets';
import './first-access.css';

// Admin 069 prototype. Three pages:
//   /prototype/first-steps      the guide of the first steps, opened by Take the tour or by an empty environment (?done=0..5)
//   /prototype/demo-tour        the stops of the tour on the Demo environment, with the environment selector open
//   /prototype/first-server     the connection of the first MCP server with the quick setup per framework

function CopyButton({ text, label }: { text: string; label: string }) {
  const [copied, setCopied] = useState(false);
  return <button type="button" className="relation-icon-button" aria-label={label} onClick={() => { void navigator.clipboard?.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 1200); }}>{copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}</button>;
}

export function FirstStepsPrototype() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const done = Math.min(guideSteps.length, Math.max(0, Number(params.get('done') ?? 0)));
  return <main className="admin-page cp-admin-container cp-admin-container--home first-steps-page" aria-label="First steps">
    {done === guideSteps.length ? <p className="cp-admin-muted">All five steps are done: this page is no longer shown, and Take the tour opens the guided tour.</p>
      : <section className="cp-admin-panel first-steps" aria-labelledby="first-steps-title">
      <header className="first-steps-header">
        <div>
          <span className="cp-admin-label">FIRST STEPS</span>
          <h2 id="first-steps-title" className="first-steps-title">From your MCP server to the first call</h2>
          <p className="cp-admin-muted">Each step is marked when it exists in this environment. <WaitingBackend spec="117" tip="The state of the five steps, read from the environment in one request: a reviewed MCP server, an identity provider, an agent, an approved permission and an allowed call, from a harness or from a token exchange." /></p>
        </div>
        <div className="first-steps-header-actions">
          <span className="mcp-badge">{done} of {guideSteps.length} done</span>
          <button type="button" className="cp-admin-button cp-admin-button--ghost cp-admin-button--small"><ChevronLeft size={16} aria-hidden="true" /> Dashboard</button>
        </div>
      </header>
      <ol className="first-steps-list">
        {guideSteps.map((step, i) => {
          const state = i < done ? 'done' : i === done ? 'current' : 'next';
          return <li key={step.title} className="first-steps-item" data-state={state}>
            <span className="first-steps-number" aria-hidden="true">{state === 'done' ? <Check size={16} /> : i + 1}</span>
            <div className="first-steps-text">
              <strong>{step.title}</strong>
              <span className="cp-admin-muted">{step.detail}</span>
            </div>
            <div className="first-steps-action">
              {state === 'done' ? <span className="mcp-badge" data-tone="success">Done</span>
                : <button type="button" className={`cp-admin-button cp-admin-button--small${state === 'current' ? '' : ' cp-admin-button--ghost'}`} onClick={i === guideSteps.length - 1 ? () => navigate('/prototype/first-call') : undefined}>{step.action}</button>}
            </div>
          </li>;
        })}
      </ol>
    </section>}
    <nav className="first-steps-states cp-admin-muted" aria-label="Prototype states">
      Prototype states: {Array.from({ length: guideSteps.length + 1 }, (_, n) => <button key={n} type="button" className="cp-admin-button cp-admin-button--ghost cp-admin-button--small" onClick={() => setParams({ done: String(n) })}>{n} done</button>)}
    </nav>
  </main>;
}

function EnvironmentMenuOpen() {
  return <div className="first-access-menu" role="listbox" aria-label="Environment selector, open">
    {['Production', 'Sandbox', 'Demo'].map(name => <span key={name} className={`admin-dropdown-option${name === 'Demo' ? ' first-access-demo-option' : ''}`} aria-selected={name === 'Demo'}>{name}{name === 'Demo' ? <Check size={14} aria-hidden="true" /> : null}</span>)}
    <div className="first-access-menu-separator" role="separator" />
    <span className="admin-dropdown-option">Manage environments…</span>
  </div>;
}

function StopTooltip({ index, stop, last }: { index: number; stop: (typeof demoStops)[number]; last: boolean }) {
  return <div className="tour-tooltip">
    <div className="tour-tooltip-header"><span className="cp-admin-label">Step {index + 1} of {demoStops.length}</span><button type="button" className="cp-admin-icon-button tour-tooltip-close" aria-label="Close"><X size={16} aria-hidden="true" /></button></div>
    <h2 className="tour-tooltip-title">{stop.title}</h2>
    <p className="tour-tooltip-body">{stop.content}</p>
    {stop.code ? <div className="tour-tooltip-code"><pre><code>{stop.code}</code></pre><CopyButton text={stop.code} label="Copy command" /></div> : null}
    <div className="tour-tooltip-actions">
      {last ? <span /> : <button type="button" className="cp-admin-button cp-admin-button--ghost cp-admin-button--small">Skip tour</button>}
      <div className="tour-tooltip-nav">
        {index > 0 ? <button type="button" className="cp-admin-button cp-admin-button--secondary cp-admin-button--small">Back</button> : null}
        <button type="button" className="cp-admin-button cp-admin-button--small">{last ? 'Start my setup' : 'Next'}</button>
      </div>
    </div>
  </div>;
}

export function DemoTourPrototype() {
  return <main className="admin-page cp-admin-container first-access-demo" aria-label="Tour on the Demo environment">
    <section aria-labelledby="demo-stops-title">
      <h2 id="demo-stops-title" className="first-access-section-title">The tour on the Demo environment of {ownWorkspace.name}</h2>
      <p className="cp-admin-muted">It opens by itself after the first workspace is created, on the real screens of the Demo environment. Skip or the last stop goes to the Sandbox.</p>
      <ol className="first-access-stops">
        {demoStops.map((stop, i) => <li key={stop.title}><span className="cp-admin-label">{stop.screen}</span>{stop.open === 'environments' ? <EnvironmentMenuOpen /> : null}<StopTooltip index={i} stop={stop} last={i === demoStops.length - 1} /></li>)}
      </ol>
    </section>
  </main>;
}

export function FirstServerPrototype() {
  const [framework, setFramework] = useState<Framework>('fastmcp');
  const audience = typedAudience(typedEndpoint) ?? '';
  const code = snippet(framework, { ...sandboxTrust, audience });
  return <main className="admin-page cp-admin-container first-server-page" aria-label="Connect MCP server">
    <dialog open className="cp-admin-dialog admin-dialog mcp-dialog first-server-dialog" aria-labelledby="first-server-title">
      <div className="admin-dialog-header"><div><h2 id="first-server-title">Connect MCP server</h2><p className="cp-admin-muted">Saved to the current workspace and environment.</p></div><button type="button" className="admin-dialog-close" aria-label="Close dialog"><X size={18} /></button></div>
      <form onSubmit={event => event.preventDefault()}>
        <div className="admin-dialog-body">
          <label>Server name<input className="cp-admin-input" defaultValue="Issues" /></label>
          <label>MCP endpoint<input className="cp-admin-input" type="url" defaultValue={typedEndpoint} /></label>
          <ChokepointTokenSetup issuer={sandboxTrust.issuer} jwksUri={sandboxTrust.jwksUri} audience={audience} />
          <section className="first-server-setup" aria-labelledby="first-server-setup-title">
            <div className="relation-field-head"><strong id="first-server-setup-title" className="identity-title">Quick setup</strong></div>
            <p className="cp-admin-muted">A server that checks the token, with the three values of this Sandbox in place.</p>
            <label>Framework<SelectMenu block label="Framework" value={framework} onChange={value => setFramework(value as Framework)} options={frameworks} /></label>
            <div className="first-server-code"><pre className="identity-code">{code}</pre><CopyButton text={code} label="Copy example" /></div>
          </section>
        </div>
        <div className="admin-dialog-actions"><button type="button" className="cp-admin-button cp-admin-button--secondary">Cancel</button><button className="cp-admin-button" type="submit">Discover tools</button></div>
      </form>
    </dialog>
  </main>;
}

// The dialog of step 5: the first call, from Claude Code or from a service, with the values of the environment.
export function FirstCallPrototype() {
  const [way, setWay] = useState<CallWay>('harness');
  const [server, setServer] = useState(sandboxServers[0].value);
  const [agent, setAgent] = useState(sandboxAgents[0].value);
  const mcpUrl = `${sandboxTrust.issuer.replace(/\/as\/([^/]+)\/([^/]+)$/, '/api/v1/mcp/$1/$2')}/${server}`;
  const serverName = sandboxServers.find(s => s.value === server)?.label.toLowerCase() ?? server;
  const command = claudeCodeCommand(serverName, mcpUrl);
  const code = serviceSnippet(agent, mcpUrl);
  return <main className="admin-page cp-admin-container first-server-page" aria-label="Make the first call">
    <dialog open className="cp-admin-dialog admin-dialog mcp-dialog first-server-dialog" aria-labelledby="first-call-title">
      <div className="admin-dialog-header"><div><h2 id="first-call-title">Make the first call</h2><p className="cp-admin-muted">The call shows in Investigate, and the step is done.</p></div><button type="button" className="admin-dialog-close" aria-label="Close dialog"><X size={18} /></button></div>
      <div className="admin-dialog-body">
        <div className="cp-admin-inner-tabs" role="group" aria-label="Who calls">
          {([['harness', 'Claude Code'], ['service', 'Service']] as const).map(([value, label]) => <button key={value} type="button" aria-pressed={way === value} onClick={() => setWay(value)}>{label}</button>)}
        </div>
        <label>MCP server<SelectMenu block label="MCP server" value={server} onChange={setServer} options={sandboxServers} /></label>
        {way === 'harness' ? <>
          <ol className="first-call-steps">
            <li>Add the server in your terminal.<div className="first-server-code"><pre className="identity-code">{command}</pre><CopyButton text={command} label="Copy command" /></div></li>
            <li>Open Claude Code, run <code>/mcp</code> and log in with your identity provider.</li>
            <li>Ask Claude Code to use a tool of the server.</li>
          </ol>
        </> : <>
          <label>Agent<SelectMenu block label="Agent" value={agent} onChange={setAgent} options={sandboxAgents} /></label>
          <p className="cp-admin-muted">Your service gets its token from your identity provider, exchanges it with the key file of the agent and calls a tool. The service must be allowed to delegate to the agent.</p>
          <div className="first-server-code"><pre className="identity-code">{code}</pre><CopyButton text={code} label="Copy example" /></div>
        </>}
      </div>
      <div className="admin-dialog-actions"><button type="button" className="cp-admin-button cp-admin-button--secondary">Close</button><button type="button" className="cp-admin-button">Open Investigate</button></div>
    </dialog>
  </main>;
}
