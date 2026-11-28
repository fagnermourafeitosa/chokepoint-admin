import { Settings2, User, Wrench } from 'lucide-react';
import { Tooltip } from '../../../components/ui/tooltip/Tooltip';
import { removedToolGrants, type Doc } from './model';
import { useCatalog } from './catalog';
import { sameSelection, type Adding, type Selection } from './layout';

// Admin 048: the section bar without Allowed values. The allowed values of a tool are set
// from the agent · tool edge, where the tool is already chosen.
// Who can delegate and Servers and tools show only the icon and the count; the label is the tooltip.
// Who can delegate: the icon counts the subjects that delegate; the button counts the identity providers.
// Admin bug-001: Servers and tools counts the tools that the graph shows, so a grant of a removed tool is
// not counted.
const sections: { what: Adding; label: string; compact?: boolean; add?: string; addCount?: (d: Doc) => number; Icon: typeof User; count: (d: Doc, removed: Set<string>) => number }[] = [
  { what: 'delegator', label: 'Subjects who delegate', compact: true, add: 'Manage identity providers', addCount: d => d.scopes.length, Icon: User, count: d => d.delegations.length },
  { what: 'tool', label: 'Servers and tools', compact: true, add: 'Manage tools', Icon: Wrench, count: (d, removed) => d.capabilities.filter(c => !removed.has(c.id)).length },
];

export function SectionBar({ doc, selected, onSelect, readOnly }: { doc: Doc; selected?: Selection; onSelect: (s: Selection) => void; readOnly: boolean }) {
  const { catalog, loading } = useCatalog();
  const removed = new Set(loading ? [] : removedToolGrants(doc, catalog).map(c => c.id));
  return <div className="delegation-sections" role="group" aria-label="Agent sections">
    {sections.map(({ what, label, compact, add, addCount, Icon, count }) => <div key={what} className="delegation-section">
      {compact ? <Tooltip content={label}><span className="section-count" aria-label={`${label}: ${count(doc, removed)}`}><Icon size={16} aria-hidden="true" /><strong>{count(doc, removed)}</strong></span></Tooltip>
        : <><Icon size={16} aria-hidden="true" /><span>{label}</span><strong>{count(doc, removed)}</strong></>}
      {readOnly || !add ? null : (() => {
        // Who can delegate opens the panel of the identity provider when the agent has one; Manage tools opens the tool list.
        const target: Selection = what === 'delegator' && doc.scopes.length === 1 ? { type: 'idp', issuer: doc.scopes[0].issuer } : { type: 'add', what };
        return <button type="button" className="cp-admin-button cp-admin-button--secondary cp-admin-button--small" aria-pressed={sameSelection(selected, target)} onClick={() => onSelect(target)}><Settings2 size={14} aria-hidden="true" />{add}{addCount ? <span className="button-count" aria-label={`${addCount(doc)} identity providers`}>{addCount(doc)}</span> : null}</button>;
      })()}
    </div>)}
  </div>;
}
