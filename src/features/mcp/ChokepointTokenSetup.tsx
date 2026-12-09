import { useState } from 'react';
import { Check, CircleHelp, Copy } from 'lucide-react';
import { Tooltip } from '../../components/ui/tooltip/Tooltip';
import { CodeBlock } from '../../components/ui/copy/CodeBlock';
import { SelectMenu } from '../../components/ui/dropdown/SelectMenu';
import { frameworks, snippet, type Framework } from './quick-setup';

// The Xokepoint token auth type of a custom MCP server (Admin 029 section 4, Backend 035 and 040).
// The server trusts Xokepoint: it checks each token with the Xokepoint keys.

function Help({ text }: { text: string }) {
  return <Tooltip content={text}><CircleHelp size={14} aria-label="Help" /></Tooltip>;
}

function Value({ label, value, placeholder, help }: { label: string; value?: string; placeholder: string; help: string }) {
  const [copied, setCopied] = useState(false);
  return <div className="identity-value"><span className="identity-title">{label}<Help text={help} /></span><code>{value || placeholder}</code>
    <button type="button" className="relation-icon-button" aria-label={`Copy ${label}`} disabled={!value} onClick={() => { if (!value) return; void navigator.clipboard?.writeText(value); setCopied(true); setTimeout(() => setCopied(false), 1200); }}>{copied ? <Check size={14} /> : <Copy size={14} />}</button>
  </div>;
}

// The audience that the connection dialog shows before the server is saved: the typed endpoint with a
// lower-case scheme and host, no default port, no query and no fragment (Backend 035 Resolved Decision 8).
// The saved server returns the audience of the backend, which the details show.
export function typedAudience(endpoint: string) {
  try {
    const url = new URL(endpoint.trim());
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return undefined;
    // The parser gives "/" to an endpoint without a path; the backend keeps the path as stored.
    const path = /^[a-z][a-z0-9+.-]*:\/\/[^/?#]*(?:[?#]|$)/i.test(endpoint.trim()) ? '' : url.pathname;
    return `${url.protocol}//${url.host}${path}`;
  } catch { return undefined; }
}

export type TrustValues = { issuer?: string; jwksUri?: string; audience?: string };

// Admin 057: the connection dialog is the only place that shows these values. Admin 069, decision 9: under
// them, a quick setup per framework with the three values in place replaces the collapsed FastMCP example.
export function ChokepointTokenSetup({ issuer, jwksUri, audience, unavailable }: TrustValues & { unavailable?: boolean }) {
  const [framework, setFramework] = useState<Framework>('fastmcp');
  const missing = unavailable ? 'Unavailable. Retry later.' : 'Loading…';
  const code = snippet(framework, { issuer: issuer ?? '', jwksUri: jwksUri ?? '', audience: audience ?? '' });
  return <div className="chokepoint-token-setup">
    <div className="relation-field-head"><strong className="identity-title">Authentication: Xokepoint token<Help text="Your server accepts only calls that passed through Xokepoint. Each call brings a short token that says who the person is (sub) and which agent acts (act). Your server checks the token with the Xokepoint public keys. It is the only option: a shared token or no authentication would hide who calls." /></strong></div>
    <p className="cp-admin-muted">Add these three values to your server. You do not change your tools.</p>
    <Value label="Issuer" value={issuer} placeholder={missing} help="Who issues the tokens. Your server rejects a token from another issuer." />
    <Value label="JWKS" value={jwksUri} placeholder={missing} help="The Xokepoint public keys. Your server uses them to check that a token is real. Keys rotate; read this URL, do not copy the keys." />
    <Value label="Audience" value={audience} placeholder="Enter the MCP endpoint above" help="The URL of your server. Each token is issued for one server, so a token for another server is rejected here." />
    <section className="chokepoint-quick-setup" aria-labelledby="chokepoint-quick-setup-title">
      <strong id="chokepoint-quick-setup-title" className="identity-title">Quick setup</strong>
      <p className="cp-admin-muted">A server that checks the token, with the three values of this environment in place.</p>
      <label className="cp-admin-field">Framework<SelectMenu block label="Framework" value={framework} onChange={value => setFramework(value as Framework)} options={frameworks} /></label>
      <CodeBlock code={code} label="Copy example" />
    </section>
    <p className="cp-admin-muted relation-note">In each tool, the token gives you <code>sub</code> (the person or service) and <code>act.sub</code> (the agent). Use them for your own checks or logs.</p>
  </div>;
}
