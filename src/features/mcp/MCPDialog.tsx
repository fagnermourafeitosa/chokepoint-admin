import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { SelectMenu } from '../../components/ui/dropdown/SelectMenu';
import { Lock, X } from 'lucide-react';
import { useDialog } from '../../components/ui/dialog/useDialog';
import { usePendingChanges } from '../auth/pending/PendingChanges';
import type { EnvironmentScope } from '../access/environment-scope';
import { allServersKey, keyInUse, mcpApi, type Connection, type MCPServer } from './api';
import { KeyField, usePrefilledKey } from './KeyField';
import { keyFormatError, validKey } from './server-key';
import { ChokepointTokenSetup, typedAudience } from './ChokepointTokenSetup';
import { agentClientApi, authorizationServerKey } from '../access/agent-client-api';
import '../../components/ui/dialog/dialog.css';

// The connection of a Custom MCP: name, server key, endpoint and transport. The key is set only at
// creation (Admin 072 Implementation Decisions 3 and 4). Discover tools opens the review page
// (Admin 055), which runs the discovery and the review; the dialog no longer has a preview step.
export function MCPDialog({ scope, server, onClose, onReview }: { scope: EnvironmentScope; server?: MCPServer; onClose: () => void; onReview: (connection: Connection) => void }) {
 const { ref, titleId } = useDialog();
 const [fields, setFields] = useState<Connection>({ name: server?.name ?? '', endpoint: server?.endpoint ?? '', transport: 'streamable-http', auth_type: 'chokepoint_token' });
 const [initial] = useState(() => JSON.stringify(fields));
 usePendingChanges(JSON.stringify(fields) !== initial);
 const update = <K extends keyof Connection>(key: K, value: Connection[K]) => setFields(old => ({ ...old, [key]: value }));
 // The server must trust these values before its first discovery, which already sends a Xokepoint token (Backend 040).
 const trust = useQuery({ queryKey: authorizationServerKey(scope), queryFn: ({ signal }) => agentClientApi.authorizationServer(scope, signal), retry: false, staleTime: Infinity });
 const key = usePrefilledKey(fields.name);
 // The duplicate check uses the server list; a 409 of the discovery shows the same text.
 const servers = useQuery({ queryKey: allServersKey(scope), queryFn: ({ signal }) => mcpApi.all(scope, signal), retry: false, staleTime: 60_000, enabled: !server });
 const keyError = server || (!key.value && !key.edited) ? undefined : !validKey(key.value) ? keyFormatError
  : servers.data?.some(item => item.key === key.value) ? keyInUse : undefined;
 return <dialog ref={ref} className="cp-admin-dialog admin-dialog mcp-dialog" aria-labelledby={titleId} onCancel={event => { event.preventDefault(); onClose(); }}>
  <div className="admin-dialog-header"><div><h2 id={titleId}>{server ? 'Edit MCP server' : 'Connect MCP server'}</h2><p className="cp-admin-muted">Saved to the current workspace and environment.</p></div><button className="admin-dialog-close" aria-label="Close dialog" onClick={onClose}><X size={18} /></button></div>
  <form onSubmit={event => { event.preventDefault(); if (keyError || (!server && !key.value)) return; onReview({ ...fields, ...(server ? { revision: server.revision } : { key: key.value }) }); }}>
   <div className="admin-dialog-body">
    <label>Server name<input className="cp-admin-input" name="name" required maxLength={80} value={fields.name} onChange={e => update('name', e.target.value)} placeholder="e.g. Inventory MCP" /></label>
    {server ? <div className="key-field"><span className="key-field-label">Server key</span><span className="key-locked"><Lock size={14} aria-hidden="true" /><code>{server.key}</code></span>
     <small className="cp-admin-muted">Tools show to developers as <code>{server.key}_&lt;tool&gt;</code>. The key cannot change after the server is created.</small></div>
     : <KeyField label="Server key" name="key" value={key.value} error={keyError} onChange={key.set}
      help={<>Tools show to developers as <code>{key.value || '<key>'}_&lt;tool&gt;</code>. The key cannot change after the server is created.</>} />}
    <label>MCP endpoint<input className="cp-admin-input" name="endpoint" type="url" required maxLength={2048} value={fields.endpoint} onChange={e => update('endpoint', e.target.value)} placeholder="https://mcp.example.com/mcp" /></label>
    <label>Transport<SelectMenu block label="Transport" value={fields.transport} onChange={v => update('transport', v)} options={[{ value: 'streamable-http', label: 'Streamable HTTP' }, { value: 'stdio', label: 'stdio — unsupported', disabled: true }]} /></label>
    <p className="cp-admin-muted">stdio is not supported. Xokepoint connects to an HTTP endpoint.</p>
    <ChokepointTokenSetup issuer={trust.data?.issuer} jwksUri={trust.data?.jwks_uri} audience={typedAudience(fields.endpoint)} unavailable={trust.isError} />
   </div>
   <div className="admin-dialog-actions"><button type="button" className="cp-admin-button cp-admin-button--secondary" onClick={onClose}>Cancel</button><button className="cp-admin-button" type="submit" disabled={Boolean(keyError)}>Discover tools</button></div>
  </form>
 </dialog>;
}
