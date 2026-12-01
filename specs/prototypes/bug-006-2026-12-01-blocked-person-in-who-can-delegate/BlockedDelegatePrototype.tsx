import { useEffect } from 'react';
import { Navigate } from 'react-router';
import './prototype.css';

// bug-006 layout prototype. Opening /prototype/blocked-delegate installs an overlay on the real
// Who can delegate list, with the demo data, and goes to Access. The overlay lasts until the next
// full page load: a blocked person shows disabled with a Blocked chip, the counts leave blocked
// people out, and Select all skips them. Its changes stay in the draft, as the real list's do.

const tip = 'Blocked on this agent. Unblock them in Harness login to let them delegate.';

// The blocked subjects of the open panel, from the Blocked list of its Harness login card.
function blockedIn(panel: Element) {
  return new Set([...panel.querySelectorAll('.harness-list li small')].map(s => (s.textContent ?? '').split(' · ')[0]));
}

// A count keeps the number React wrote last; the overlay writes it minus the blocked people.
// A node can hold a prefix, as "Select all 7".
const counts = new WeakMap<Text, { react: number; overlay: string }>();
function setCount(node: Text | null | undefined, minus: number, prefix = '') {
  if (!node) return;
  const current = node.nodeValue ?? '';
  const known = counts.get(node);
  const react = known && known.overlay === current ? known.react : Number(current.slice(prefix.length));
  if (Number.isNaN(react) || !current.startsWith(prefix)) return;
  const next = prefix + String(react - minus);
  if (current !== next) node.nodeValue = next;
  counts.set(node, { react, overlay: next });
}

function apply() {
  document.querySelectorAll('.relation-pick').forEach(pick => {
    const panel = pick.closest('dialog, .cp-admin-side-panel') ?? document;
    const blocked = blockedIn(panel);
    let total = 0;
    pick.querySelectorAll('.relation-pick-section').forEach(section => {
      let inSection = 0;
      section.querySelectorAll('li > label').forEach(label => {
        const subject = label.querySelector('small')?.textContent ?? '';
        const input = label.querySelector('input');
        const chip = label.querySelector('.bug006-chip');
        if (blocked.has(subject)) {
          inSection++;
          if (input && !input.disabled) input.disabled = true;
          label.classList.add('bug006-blocked');
          if (!chip) {
            const span = document.createElement('span');
            span.className = 'mcp-badge bug006-chip';
            span.dataset.tone = 'danger';
            span.title = tip;
            span.textContent = 'Blocked';
            label.append(span);
          }
        } else if (chip) {
          chip.remove();
          if (input) input.disabled = false;
          label.classList.remove('bug006-blocked');
        }
      });
      total += inSection;
      // "N of M" of the section, and "Select all M".
      const counter = section.querySelector('h5 > span');
      setCount(counter?.lastChild as Text | null, inSection);
      // With every person who can delegate checked, the button is Clear, as the real one is when all are.
      const all = [...section.querySelectorAll('h5 button')].find(b => b.textContent?.startsWith('Select all') || b.hasAttribute('data-bug006-clear'));
      const open = [...section.querySelectorAll<HTMLInputElement>('li > label input:not(:disabled)')];
      const text = all?.lastChild as Text | null;
      if (text && inSection && open.length && open.every(i => i.checked)) {
        if (!all!.hasAttribute('data-bug006-clear')) all!.setAttribute('data-bug006-clear', text.nodeValue ?? '');
        if (text.nodeValue !== 'Clear') text.nodeValue = 'Clear';
      } else {
        // React keeps the text it wrote last, so the overlay puts it back.
        if (all?.hasAttribute('data-bug006-clear')) { if (text && text.nodeValue === 'Clear') text.nodeValue = all.getAttribute('data-bug006-clear'); all.removeAttribute('data-bug006-clear'); }
        setCount(text, inSection, 'Select all ');
      }
    });
    // "Who can delegate · N of M" of the list.
    const head = pick.parentElement?.querySelector(':scope > span');
    setCount(head?.lastChild as Text | null, total);
  });
}

// Select all checks only the people who can delegate: the overlay clicks each of them.
function selectAll(event: MouseEvent) {
  const button = (event.target as Element | null)?.closest('.relation-pick-section h5 button');
  if (!button) return;
  const section = button.closest('.relation-pick-section')!;
  if (!section.querySelector('.bug006-chip')) return;
  const clear = button.hasAttribute('data-bug006-clear');
  if (!clear && !button.textContent?.startsWith('Select all')) return;
  event.stopPropagation();
  event.preventDefault();
  section.querySelectorAll<HTMLInputElement>('li > label input:not(:disabled)').forEach(input => { if (input.checked === clear) input.click(); });
}

let installed = false;
function install() {
  if (installed) return;
  installed = true;
  document.documentElement.dataset.bug006 = 'on';
  window.addEventListener('click', selectAll, true);
  let busy = false;
  new MutationObserver(() => {
    if (busy) return;
    busy = true;
    try { apply(); } finally { busy = false; }
  }).observe(document.body, { subtree: true, childList: true, characterData: true });
  apply();
}

export function BlockedDelegatePrototype() {
  useEffect(() => { install(); }, []);
  install();
  return <Navigate to="/access?environment=production" replace />;
}
