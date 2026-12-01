import { useEffect } from 'react';
import { Navigate } from 'react-router';
import './prototype.css';

// bug-005 layout prototype. The change is copy only, so the prototype draws no screen: opening
// /prototype/harness-copy installs a text overlay on the real Admin, with the real demo data, and
// goes to Overview. The overlay lasts until the next full page load; each new text gets a dashed
// outline. The navigation paths are in the specification. Nothing here writes data.

const issuerLink = '/access/integrations?type=identity&environment=production';

type Rule = { test: (text: string, node: Text) => boolean; to: (text: string, node: Text) => string };

const rules: Rule[] = [
  // Agent Harness login card, connection with a directory.
  {
    test: t => /^Removing someone from a group in .+ does not cut access at once\./.test(t),
    to: t => `${t.match(/^Removing someone from a group in (.+?) does not cut access at once\./)![1]} is read again at a harness refresh when the groups of the person were last read more than one hour ago. A person removed from every group above then loses the consent and their machines. To cut access now, block the person.`,
  },
  // The hint under the group picker.
  { test: t => t === ' directory. Membership is read at each login.', to: () => ' directory. Membership is read at each login, and again at a harness refresh after one hour.' },
  // Identity provider Harness login section.
  {
    test: t => t === 'At each login, Xokepoint reads the groups of the person from the directory, with the ',
    to: () => 'At each login, and at a harness refresh when the last read is older than one hour, the platform reads the groups of the person from the directory, with the ',
  },
  {
    test: t => t === ' Check connection tells you when it is missing.',
    to: () => ' If the directory does not answer at a refresh, the refresh is refused and the consent stays. Check connection tells you when the permission is missing.',
  },
  // Investigate and Inbox: group_directory_unavailable, short label in the list, full text elsewhere.
  {
    test: t => t.includes('The groups of the person could not be read from the directory at a harness refresh.') && !t.includes('The consent stays.'),
    to: (t, n) => n.parentElement?.closest('.trace-reason') ? 'Groups could not be read'
      : t.replace('The groups of the person could not be read from the directory at a harness refresh.', 'The groups of the person could not be read from the directory at a harness refresh. The consent stays.'),
  },
  {
    test: t => /(^|· )group_directory_unavailable$/.test(t) && !t.startsWith('group_directory_unavailable'),
    to: t => t.replace('group_directory_unavailable', 'The groups of the person could not be read from the directory at a harness refresh. The consent stays.'),
  },
  // no_group covers a login and a refresh.
  {
    test: t => t.includes('Harness login: the person is not in an eligible group of an agent of this harness.'),
    to: t => t.replace('Harness login: the person is not in an eligible group of an agent of this harness.', 'The person is not in an eligible group of an agent of this harness, at a harness login or at a refresh.'),
  },
  {
    test: (t, n) => t === 'A refused page with the reference code' && fact(n, 'Reason') === 'no_group',
    to: () => 'A refused page at a login, or invalid_grant at a refresh, with the reference code',
  },
  // group_directory_unavailable has no hint in the real code yet: the overlay writes it.
  {
    test: (t, n) => t === 'The agent proved its key, the token of the subject was valid and the subject delegated to the agent.' && fact(n, 'Reason') === 'group_directory_unavailable',
    to: () => 'Check that the directory of this identity provider answers and that Check connection passes. The person logs in again once it answers.',
  },
];

// fact reads a fact of the exchange panel that holds the node.
function fact(node: Node, name: string) {
  const panel = node.parentElement?.closest('.trace-inspector');
  const row = [...(panel?.querySelectorAll('.trace-facts > div') ?? [])].find(d => d.querySelector('dt')?.textContent === name);
  return row?.querySelector('dd')?.textContent ?? '';
}

// The fix link of group_directory_unavailable, as the real hints have; it navigates inside the app.
function fixLink(p: HTMLElement) {
  if (p.nextElementSibling?.classList.contains('bug005-fix')) return;
  const div = document.createElement('div');
  div.className = 'trace-actions bug005-fix bug005-new';
  const a = document.createElement('a');
  a.className = 'cp-admin-button';
  a.href = issuerLink;
  a.textContent = 'Open the identity provider →';
  a.addEventListener('click', e => { e.preventDefault(); window.history.pushState({}, '', issuerLink); window.dispatchEvent(new PopStateEvent('popstate')); });
  div.append(a);
  p.after(div);
}

// The Reason filter of Token exchanges lists the new reason, as the real change does.
function filterOption() {
  const menu = [...document.querySelectorAll<HTMLElement>('.admin-dropdown-option')];
  const anchor = menu.find(b => b.textContent === 'Person not in an allowed group');
  if (!anchor || menu.some(b => b.textContent === 'Groups could not be read')) return;
  const option = anchor.cloneNode(true) as HTMLElement;
  option.removeAttribute('aria-pressed');
  option.querySelector('svg')?.remove();
  option.querySelector('span')!.textContent = 'Groups could not be read';
  option.classList.add('bug005-new');
  option.addEventListener('click', () => {
    const url = new URL(window.location.href);
    url.searchParams.set('reason', 'group_directory_unavailable');
    url.searchParams.delete('page');
    window.history.pushState({}, '', url.pathname + url.search);
    window.dispatchEvent(new PopStateEvent('popstate'));
    option.closest('details')?.removeAttribute('open');
  });
  anchor.after(option);
}

function apply(root: Node) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode() as Text | null; n; n = walker.nextNode() as Text | null) {
    const text = n.nodeValue ?? '';
    const rule = rules.find(r => r.test(text, n!));
    if (!rule) continue;
    const next = rule.to(text, n);
    if (next !== text) n.nodeValue = next;
    n.parentElement?.classList.add('bug005-new');
    if (next.startsWith('Check that the directory of this identity provider answers') && n.parentElement) fixLink(n.parentElement);
  }
  // The list tooltip of a reason; group_directory_unavailable has none in the real code yet.
  document.querySelectorAll<HTMLElement>('.trace-reason').forEach(el => {
    if (!el.title && el.textContent === 'Groups could not be read') el.title = 'The groups of the person could not be read from the directory at a harness refresh. The consent stays.';
  });
  document.querySelectorAll<HTMLElement>('.trace-reason[title]').forEach(el => {
    const rule = rules.find(r => r.test(el.title, el.firstChild as Text));
    if (rule) el.title = rule.to(el.title, document.createTextNode(''));
  });
  // The current reason of the filter trigger, when the list is filtered on the new reason.
  document.querySelectorAll<HTMLElement>('.admin-select span').forEach(el => {
    if (el.textContent === 'group_directory_unavailable') { el.textContent = 'Groups could not be read'; el.classList.add('bug005-new'); }
  });
  filterOption();
}

let installed = false;
function install() {
  if (installed) return;
  installed = true;
  document.documentElement.dataset.bug005 = 'on';
  let busy = false;
  new MutationObserver(() => {
    if (busy) return;
    busy = true;
    try { apply(document.body); } finally { busy = false; }
  }).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['title'] });
  apply(document.body);
}

export function HarnessCopyPrototype() {
  useEffect(() => { install(); }, []);
  install();
  return <Navigate to="/?environment=production" replace />;
}
