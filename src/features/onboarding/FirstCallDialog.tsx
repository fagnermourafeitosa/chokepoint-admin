import { useState } from 'react';
import { useNavigate } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { Dialog } from '../../components/ui/dialog/Dialog';
import { CodeBlock } from '../../components/ui/copy/CodeBlock';
import { SelectMenu } from '../../components/ui/dropdown/SelectMenu';
import type { EnvironmentScope } from '../access/environment-scope';
import { agentClientApi, authorizationServerKey } from '../access/agent-client-api';
import { agentApi, agentKey } from '../access/agent-api';
import { useAuth } from '../auth/AuthContext';
import { mcpUrl as environmentMcpUrl, prefixedTool } from '../access/harness-api';
import { mcpApi, mcpKey } from '../mcp/api';
import { claudeCodeCommand, serviceSnippet, type CallWay } from './first-call-snippets';

// Admin 069, decision 8: the dialog of step 5. The first call, from Claude Code or from a service, with the
// MCP URL in place. The call shows in Investigate, and the step is done. Admin 072, decision 6: one MCP URL
// for the environment, so the dialog has no MCP server choice; Claude Code names the entry after the
// workspace slug, and the example tool has the key of its server as a prefix.
export function FirstCallDialog({ scope, onClose }: { scope: EnvironmentScope; onClose: () => void }) {
  const navigate = useNavigate();
  const { workspace, environment } = useAuth();
  const [way, setWay] = useState<CallWay>('harness');
  const servers = useQuery({ queryKey: [...mcpKey(scope), 'first-call'], queryFn: ({ signal }) => mcpApi.list(scope, 0, signal) });
  const agents = useQuery({ queryKey: [...agentKey(scope), 'first-call'], queryFn: ({ signal }) => agentApi.list(scope, 0, signal) });
  const trust = useQuery({ queryKey: authorizationServerKey(scope), queryFn: ({ signal }) => agentClientApi.authorizationServer(scope, signal), retry: false, staleTime: Infinity });
  const serverItems = servers.data?.items ?? [];
  const agentItems = (agents.data?.items ?? []).filter(agent => agent.status === 'active');
  const [agentId, setAgentId] = useState<string>();
  const server = serverItems[0];
  const exampleTool = serverItems.flatMap(item => item.tools.filter(t => t.selected && t.change !== 'removed').map(t => prefixedTool(item.key, t.name)))[0];
  const agent = agentItems.find(item => item.id === agentId) ?? agentItems[0];
  const mcpUrl = trust.data && workspace && environment ? environmentMcpUrl(trust.data.issuer, workspace.slug, environment.name) : '<MCP URL>';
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
              {way === 'harness' ? <ol className="first-call-steps">
                <li>Add the MCP URL in your terminal.<CodeBlock code={claudeCodeCommand(workspace?.slug ?? 'xokepoint', mcpUrl)} label="Copy command" /></li>
                <li><span>Open Claude Code, run <code>/mcp</code> and log in with your identity provider.</span></li>
                <li><span>{exampleTool ? <>Ask Claude Code to use a tool, for example <code>{exampleTool}</code>.</> : 'Ask Claude Code to use a tool.'}</span></li>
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
