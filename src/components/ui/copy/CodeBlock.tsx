import { useEffect, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import './code-block.css';

// A block of code to paste, with a copy icon in its corner (Admin 069: the quick setup of an MCP server and
// the first call). The code is shown: use CopyButton for a value that must not be shown.
export function CodeBlock({ code, label }: { code: string; label: string }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 1200);
    return () => window.clearTimeout(timer);
  }, [copied]);
  return <div className="code-block">
    <pre className="identity-code">{code}</pre>
    <button type="button" className="relation-icon-button" aria-label={copied ? 'Copied' : label} onClick={() => { void navigator.clipboard?.writeText(code).then(() => setCopied(true)); }}>
      {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
    </button>
  </div>;
}
