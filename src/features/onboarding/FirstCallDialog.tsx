import { useState } from 'react';
import { useNavigate } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { Dialog } from '../../components/ui/dialog/Dialog';
import { CodeBlock } from '../../components/ui/copy/CodeBlock';
import { SelectMenu } from '../../components/ui/dropdown/SelectMenu';
import type { EnvironmentScope } from '../access/environment-scope';
import { agentClientApi, authorizationServerKey } from '../access/agent-client-api';
import { agentApi, agentKey } from '../access/agent-api';
import { mcpServerUrl } from '../access/harness-api';
import { mcpApi, mcpKey } from '../mcp/api';
import { claudeCodeCommand, serviceSnippet, type CallWay } from './first-call-snippets';

// The name that `claude mcp add` gives the server in Claude Code: the server name, in lower case.
const commandName = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'server';

// Admin 069, decision 8: the dialog of step 5. The first call, from Claude Code or from a service, with the
// MCP URL of a server of the environment in place. The call shows in Investigate, and the step is done.
export function FirstCallDialog({ scope, onClose }: { scope: EnvironmentScope; onClose: () => void }) {
  const navigate = useNavigate();
  const [way, setWay] = useState<CallWay>('harness');
  const servers = useQuery({ queryKey: [...mcpKey(scope), 'first-call'], queryFn: ({ signal }) => mcpApi.list(scope, 0, signal) });
  const agents = useQuery({ queryKey: [...agentKey(scope), 'first-call'], queryFn: ({ signal }) => agentApi.list(scope, 0, signal) });
  const trust = useQuery({ queryKey: authorizationServerKey(scope), queryFn: ({ signal }) => agentClientApi.authorizationServer(scope, signal), retry: false, staleTime: Infinity });
  const serverItems = servers.data?.items ?? [];
  const agentItems = (agents.data?.items ?? []).filter(agent => agent.status === 'active');
  const [serverId, setServerId] = useState<string>();
  const [agentId, setAgentId] = useState<string>();
  const server = serverItems.find(item => item.id === serverId) ?? serverItems[0];
  const agent = agentItems.find(item => item.id === agentId) ?? agentItems[0];
  const mcpUrl = server && trust.data ? mcpServerUrl(trust.data.issuer, server.id) : '<MCP URL>';
  const loading = servers.isPending || agents.isPending || trust.isPending;
  const failed = servers.isError || agents.isError || trust.isError;
  return <Dialog title="Make the first call" onClose={onClose}>
    <div className="admin-dialog-body first-call">
      <p className="cp-admin-muted">The call shows in Investigate, and the step is done.</p>
      <div className="cp-admin-inner-tabs" role="group" aria-label="Who calls">
        {([['harness', 'Claude Code'], ['service', 'Service']] as const).map(([value, label]) => <button key={value} type="button" aria-pressed={way === value} onClick={() => setWay(value)}>{label}</button>)}
      </div>
      {loading ? <p role="status" className="cp-admin-muted">Loading the servers and agents of this environment…</p>
        : failed ? <p role="alert" className="cp-admin-notice cp-admin-notice--danger">The servers and agents of this environment could not be loaded. Close and try again.</p>
          : !server ? <p className="cp-admin-muted">Connect an MCP server first: the call goes to one of its tools.</p>
            : <>
              <label className="cp-admin-field">MCP server<SelectMenu block label="MCP server" value={server.id} onChange={setServerId} options={serverItems.map(item => ({ value: item.id, label: item.name }))} /></label>
              {way === 'harness' ? <ol className="first-call-steps">
                <li>Add the server in your terminal.<CodeBlock code={claudeCodeCommand(commandName(server.name), mcpUrl)} label="Copy command" /></li>
                <li><span>Open Claude Code, run <code>/mcp</code> and log in with your identity provider.</span></li>
                <li>Ask Claude Code to use a tool of the server.</li>
              </ol> : !agent ? <p className="cp-admin-muted">Create an agent first: the service calls through it.</p> : <>
                <label className="cp-admin-field">Agent<SelectMenu block label="Agent" value={agent.id} onChange={setAgentId} options={agentItems.map(item => ({ value: item.id, label: item.name }))} /></label>
                <p className="cp-admin-muted">Your service gets its token from your identity provider, exchanges it with the key file of the agent and calls a tool. The service must be allowed to delegate to the agent.</p>
                <CodeBlock code={serviceSnippet(agent.name, mcpUrl)} label="Copy example" />
              </>}
            </>}
    </div>
    <div className="admin-dialog-actions">
      <button type="button" className="cp-admin-button cp-admin-button--secondary" onClick={onClose}>Close</button>
      <button type="button" className="cp-admin-button" onClick={() => { onClose(); navigate('/investigate'); }}>Open Investigate</button>
    </div>
  </Dialog>;
}
