import { useEffect } from 'react';
import { Navigate } from 'react-router';
import { renderToStaticMarkup } from 'react-dom/server';
import { Lock } from 'lucide-react';
import { keyError, keyFromName } from './data';
import './one-url.css';

// Admin 072 layout prototype (Backend 119). The prototype draws no screen of its own: opening
// /prototype/one-mcp-url installs an overlay on the real Admin, with the real demo data, and goes to
// Access. Navigate as usual: Access > an agent > Identity (Harness login card), Access > Integrations >
// MCP servers (the list, Connect MCP server, Edit), the first steps (Make the first call) and
// Account > Workspaces > Create workspace. Each changed element has a dashed outline. The overlay
// lasts until the next full page load. Nothing here writes data.

const ON = 'one-url-new';
const HIDDEN = 'one-url-hidden';

// The keys the administrator chose for the Acme servers; any other server gets the pre-filled key.
const chosen: Record<string, string> = { 'Acme Billing': 'billing', 'Acme Helpdesk': 'helpdesk', 'Acme Issues': 'issues', 'Acme Analytics': 'analytics' };
const serverKey = (name: string) => chosen[name] ?? keyFromName(name);

function workspaceSlug() {
  const name = document.querySelector('[aria-label="Select workspace"]')?.textContent?.trim() ?? '';
  return keyFromName(name.replace(/^[A-Z]{1,2}(?=[A-Z][a-z])/, '')) || 'acme';
}
function environmentName() {
  return new URLSearchParams(window.location.search).get('environment') ?? 'production';
}
const mcpUrl = () => `${window.location.origin}/mcp/${workspaceSlug()}/${environmentName()}`;

function chip(tip: string) {
  const span = document.createElement('span');
  span.className = 'waiting-backend';
  span.title = `${tip} Backend 119.`;
  span.textContent = 'Waiting backend · 119';
  return span;
}

function el<K extends keyof HTMLElementTagNameMap>(tag: K, className = '', text = '') {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function copyLine(label: string, value: string) {
  const div = el('div', `identity-value ${ON} one-url-line`);
  const button = el('button', 'relation-icon-button', '⧉');
  button.type = 'button';
  button.setAttribute('aria-label', `Copy ${label}`);
  button.addEventListener('click', () => { void navigator.clipboard?.writeText(value); });
  div.append(el('span', '', label), el('code', '', value), button);
  return div;
}

// The tool names of the agent, from the permissions and the servers that the Admin already reads (GET only).
const toolNames = new Map<string, Promise<string[]>>();
function loadToolNames(issuer: string, agentId: string) {
  const m = issuer.match(/\/as\/([^/]+)\/([^/]+)$/);
  if (!m || !agentId) return Promise.resolve<string[]>([]);
  const cacheKey = `${m[1]}/${m[2]}/${agentId}`;
  if (!toolNames.has(cacheKey)) {
    const base = `/api/v1/workspaces/${m[1]}/environments/${m[2]}`;
    toolNames.set(cacheKey, Promise.all([
      fetch(`${base}/agents/${agentId}/permissions`, { credentials: 'include' }).then(r => r.json()),
      fetch(`${base}/mcp-servers?offset=0`, { credentials: 'include' }).then(r => r.json()),
    ]).then(([permissions, servers]) => {
      const names = new Map<string, string>((servers.items ?? []).map((s: { id: string; name: string }) => [s.id, s.name]));
      const caps: Record<string, string>[] = permissions.effective?.capabilities ?? [];
      return [...new Set(caps.map(c => `${serverKey(names.get(c.server_id) ?? '')}_${c.tool ?? c.tool_name ?? c.name ?? ''}`))].sort();
    }).catch(() => []));
  }
  return toolNames.get(cacheKey)!;
}

function agentIdOfPage() {
  const params = new URLSearchParams(window.location.search);
  return params.get('agent') ?? params.get('agentId') ?? window.location.pathname.match(/agents\/([0-9a-f-]{36})/)?.[1] ?? '';
}

function harnessCard() {
  document.querySelectorAll<HTMLElement>('section.harness-card').forEach(card => {
    const intro = card.querySelector<HTMLElement>(':scope > p.cp-admin-muted');
    if (intro && !intro.dataset.oneUrl && intro.textContent?.startsWith('Developers add the MCP URL below')) {
      intro.dataset.oneUrl = '1';
      intro.classList.add(HIDDEN);
      const p = el('p', `cp-admin-muted ${ON}`);
      p.append('Developers add this MCP URL to their harness once. They log in with your identity provider, consent, and get the tools of ', el('strong', '', intro.querySelector('strong')?.textContent ?? 'this agent'), ' from all its MCP servers.');
      intro.after(p);
    }
    const lines = [...card.querySelectorAll<HTMLElement>(':scope > .identity-value')].filter(l => !l.classList.contains('one-url-line') && l.querySelector('span')?.textContent?.startsWith('MCP URL'));
    const empty = [...card.querySelectorAll<HTMLElement>(':scope > p')].find(p => p.textContent?.startsWith('Approve tools for this agent first'));
    lines.forEach(l => l.classList.add(HIDDEN));
    empty?.classList.add(HIDDEN);
    const anchor = lines[0] ?? empty;
    const existing = card.querySelector('.one-url-line code');
    if (existing) { if (existing.textContent !== mcpUrl()) existing.textContent = mcpUrl(); return; }
    if (!anchor) return;
    const line = copyLine('MCP URL for developers', mcpUrl());
    anchor.before(line);
    const chipLine = el('p', `one-url-chip-line ${ON}`);
    chipLine.append(chip('One MCP URL for the environment, named with the workspace slug and the environment name. It serves every MCP server of the agent the person logs in to.'));
    line.after(chipLine);
    const details = el('details', `harness-custom one-url-tools ${ON}`);
    const summary = el('summary', '', 'Tool names in the harness');
    const list = el('ul', 'one-url-tool-list');
    details.append(summary, el('small', 'cp-admin-muted', 'Each tool keeps its name, after the key of its MCP server. Developers use these names in the permission rules of their harness.'), list);
    chipLine.after(details);
    const issuer = [...document.querySelectorAll('.identity-more code')].map(c => c.textContent ?? '').find(t => t.includes('/as/')) ?? '';
    void loadToolNames(issuer, agentIdOfPage()).then(names => {
      summary.textContent = `Tool names in the harness · ${names.length}`;
      list.replaceChildren(...names.map(n => { const li = el('li'); li.append(el('code', '', n)); return li; }));
    });
  });
}

// A key or slug field after the name field, pre-filled from the name until the administrator edits it.
function prefilled(nameInput: HTMLInputElement, label: string, name: string, check: (v: string) => string | undefined, help: (v: string) => (string | Node)[]) {
  const wrap = el('div', `cp-admin-field one-url-key ${ON}`);
  const field = el('label', '', label);
  const input = el('input', 'cp-admin-input');
  input.name = name; input.maxLength = 32;
  field.append(input);
  const small = el('small');
  wrap.append(field, small);
  let edited = false;
  const render = () => {
    if (!edited) input.value = keyFromName(nameInput.value);
    const error = input.value || edited ? check(input.value) : undefined;
    small.className = error ? 'one-url-error' : 'cp-admin-muted';
    small.replaceChildren(...(error ? [error] : help(input.value)));
  };
  input.addEventListener('input', () => { edited = true; render(); });
  nameInput.addEventListener('input', render);
  render();
  return wrap;
}

function keyField(dialog: HTMLElement) {
  const body = dialog.querySelector<HTMLElement>('.admin-dialog-body');
  const nameInput = body?.querySelector<HTMLInputElement>('input[name="name"]');
  const nameLabel = nameInput?.closest('label');
  if (!body || !nameInput || !nameLabel || body.querySelector('.one-url-key')) return;
  const edit = dialog.querySelector('h2')?.textContent === 'Edit MCP server';
  let wrap: HTMLElement;
  if (edit) {
    const key = serverKey(nameInput.value);
    wrap = el('div', `cp-admin-field one-url-key ${ON}`);
    const locked = el('div', 'one-url-key-locked');
    locked.innerHTML = renderToStaticMarkup(<Lock size={14} aria-hidden="true" />);
    locked.append(el('code', '', key));
    const small = el('small', 'cp-admin-muted');
    small.append('Tools show to developers as ', el('code', '', `${key}_<tool>`), '. The key cannot change after the server is created.');
    wrap.append(el('span', '', 'Server key'), locked, small);
  } else {
    const taken = [...document.querySelectorAll('.mcp-server-name strong')].map(s => serverKey(s.textContent ?? ''));
    wrap = prefilled(nameInput, 'Server key', 'key', v => keyError(v, taken), v => ['Tools show to developers as ', el('code', '', `${v}_<tool>`), '. The key cannot change after the server is created.']);
  }
  wrap.append(chip('The key of the MCP server: sent at creation, read with the server, never changed.'));
  nameLabel.after(wrap);
}

function serverList() {
  document.querySelectorAll<HTMLElement>('.mcp-server-name').forEach(cell => {
    const small = cell.querySelector('small');
    if (!small || small.querySelector('.one-url-key-tag')) return;
    const tag = el('span', `one-url-key-tag ${ON}`, ' · key ');
    tag.append(el('code', '', serverKey(cell.querySelector('strong')?.textContent ?? '')));
    small.append(tag);
  });
}

function firstCall() {
  const box = document.querySelector<HTMLElement>('.first-call');
  if (!box) return;
  box.querySelectorAll<HTMLElement>('label.cp-admin-field').forEach(l => { if (l.textContent?.startsWith('MCP server')) l.classList.add(HIDDEN); });
  const url = mcpUrl();
  const walker = document.createTreeWalker(box, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode() as Text | null; n; n = walker.nextNode() as Text | null) {
    const t = n.nodeValue ?? '';
    let next = t === 'Add the server in your terminal.' ? 'Add the MCP URL in your terminal.'
      : t === 'Ask Claude Code to use a tool of the server.' ? 'Ask Claude Code to use a tool, for example billing_get_order.' : t;
    next = next.replace(/https?:\/\/[^\s"']+\/api\/v1\/mcp\/[^\s"'/]+\/[^\s"'/]+\/[^\s"'/]+/g, url);
    next = next.replace(/(--client-id \S+ )\S+( https?:)/, `$1${workspaceSlug()}$2`);
    if (next !== t) { n.nodeValue = next; n.parentElement?.closest('li, pre, p')?.classList.add(ON); }
  }
  // The copy buttons copy the text that the code block shows.
  box.querySelectorAll<HTMLButtonElement>('button[aria-label^="Copy"]').forEach(b => {
    if (b.dataset.oneUrl) return;
    b.dataset.oneUrl = '1';
    b.addEventListener('click', e => {
      const code = b.parentElement?.querySelector('pre, code');
      if (!code) return;
      e.stopImmediatePropagation();
      void navigator.clipboard?.writeText(code.textContent ?? '');
    }, true);
  });
}

function workspaceSlugField() {
  document.querySelectorAll<HTMLElement>('dialog').forEach(dialog => {
    if (dialog.querySelector('h2')?.textContent !== 'Create workspace' || dialog.querySelector('.one-url-key')) return;
    const nameLabel = [...dialog.querySelectorAll<HTMLLabelElement>('label.cp-admin-field')].find(l => l.textContent?.startsWith('Workspace name'));
    const nameInput = nameLabel?.querySelector('input');
    if (!nameLabel || !nameInput) return;
    const wrap = prefilled(nameInput, 'Workspace slug', 'slug', v => (v === 'demo' ? 'This slug is reserved.' : keyError(v, [])),
      v => ['Developers connect to ', el('code', '', `${window.location.origin}/mcp/${v || '<slug>'}/<environment>`), '. The slug cannot change after the workspace is created.']);
    wrap.append(chip('The slug of the workspace: unique in the platform, sent at creation, never changed. It names the workspace in the MCP URL.'));
    const hint = nameLabel.nextElementSibling;
    (hint?.tagName === 'SMALL' ? hint : nameLabel).after(wrap);
  });
}

function apply() {
  harnessCard();
  document.querySelectorAll<HTMLElement>('dialog.mcp-dialog').forEach(keyField);
  serverList();
  firstCall();
  workspaceSlugField();
}

let installed = false;
function install() {
  if (installed) return;
  installed = true;
  document.documentElement.dataset.oneUrl = 'on';
  let busy = false;
  new MutationObserver(() => {
    if (busy) return;
    busy = true;
    try { apply(); } finally { busy = false; }
  }).observe(document.body, { subtree: true, childList: true, characterData: true });
  apply();
}

export function OneUrlOverlayPrototype() {
  useEffect(() => { install(); }, []);
  install();
  return <Navigate to={`/access?environment=${environmentName()}`} replace />;
}
