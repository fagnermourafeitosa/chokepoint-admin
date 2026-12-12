import { useState, type ReactNode } from 'react';
import { keyFromName } from './server-key';
import './key-field.css';

// usePrefilledKey keeps a key or a slug pre-filled from a name until the administrator types in it
// (Admin 072 Implementation Decisions 3 and 7). edited tells whether the value is the administrator's.
export function usePrefilledKey(name: string) {
  const [typed, setTyped] = useState<string>();
  const value = typed ?? keyFromName(name);
  return { value, edited: typed !== undefined, set: setTyped };
}

// KeyField is the Server key field of Connect MCP server and the Workspace slug field of Create
// workspace (Admin 072): the input, then the error when there is one, else the help.
export function KeyField({ label, name, value, error, help, disabled, onChange }: { label: string; name: string; value: string; error?: string; help: ReactNode; disabled?: boolean; onChange: (value: string) => void }) {
  return <div className="key-field">
    <label className="cp-admin-field">{label}<input className="cp-admin-input" name={name} required maxLength={32} spellCheck={false} autoComplete="off" value={value} disabled={disabled} aria-invalid={error ? true : undefined} onChange={e => onChange(e.target.value)} /></label>
    {error ? <small role="alert" className="key-field-error">{error}</small> : <small className="cp-admin-muted">{help}</small>}
  </div>;
}
