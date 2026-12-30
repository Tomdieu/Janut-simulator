'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  ArrowDown,
  ArrowRight,
  Check,
  Copy,
  ExternalLink,
  LockKeyhole,
  ShieldCheck,
  Terminal,
  Workflow,
} from 'lucide-react';
import { SiteHeader } from '../../components/SiteHeader';
import { SiteFooter } from '../../components/SiteFooter';

const MCP_ENDPOINT = 'https://janut.vercel.app/api/mcp';
const GENERIC_CONFIG = `{
  "mcpServers": {
    "janut-simulator": {
      "url": "${MCP_ENDPOINT}",
      "headers": {
        "Authorization": "Bearer YOUR_MCP_TOKEN"
      }
    }
  }
}`;
const CLAUDE_CODE_COMMAND = `claude mcp add --transport http janut-simulator ${MCP_ENDPOINT} \\
  --header "Authorization: Bearer YOUR_MCP_TOKEN"`;

interface McpPageProps {
  onOpenAuthModal: (mode?: 'signin' | 'signup') => void;
}

const CopyButton: React.FC<{ value: string; label?: string }> = ({
  value,
  label = 'Copy',
}) => {
  const [status, setStatus] = useState('');

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setStatus('Copied');
    } catch {
      setStatus('Clipboard unavailable. Select and copy the text instead.');
    }
  };

  return (
    <div className="flex items-center gap-2 shrink-0">
      <span className="text-[11px] text-[#cbd5e1]" role="status" aria-live="polite">
        {status}
      </span>
      <button
        type="button"
        onClick={copy}
        className="inline-flex items-center gap-1.5 rounded border border-white/15 px-2.5 py-1.5 text-[11px] font-medium text-white hover:bg-white/10 focus-visible:outline-white"
        aria-label={`${label} to clipboard`}
      >
        {status === 'Copied' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
        {status === 'Copied' ? 'Copied' : label}
      </button>
    </div>
  );
};

const CodeCard: React.FC<{
  title: string;
  value: string;
  language?: string;
}> = ({ title, value, language = 'json' }) => (
  <div className="overflow-hidden rounded-lg border border-[#344258] bg-[#111b2b] text-white">
    <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3">
      <div className="flex min-w-0 items-center gap-2">
        <span className="h-2 w-2 rounded-full bg-[#63a4ff]" aria-hidden="true" />
        <span className="truncate text-[12px] font-medium">{title}</span>
      </div>
      <CopyButton value={value} />
    </div>
    <pre className="overflow-x-auto px-4 py-4 text-[12px] leading-6 text-[#d5e0ef]">
      <code className="font-mono" data-language={language}>{value}</code>
    </pre>
  </div>
);

const EndpointCopyButton: React.FC = () => {
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState('');

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(MCP_ENDPOINT);
      setCopied(true);
      setCopyError('');
    } catch {
      setCopied(false);
      setCopyError('Clipboard unavailable. Select and copy the endpoint URL.');
    }
  };

  return (
    <div className="flex items-center gap-2">
      <button type="button" onClick={copy} className="ds-btn ds-btn-sm shrink-0">
        {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
        <span>{copied ? 'Copied' : 'Copy URL'}</span>
      </button>
      <span
        className={`text-[10px] ${copyError ? 'text-danger' : 'text-muted'}`}
        role="status"
        aria-live="polite"
      >
        {copied ? 'Copied' : copyError}
      </span>
    </div>
  );
};

const ConnectionDiagram: React.FC = () => (
  <aside
    aria-label="How the Janut MCP connection works"
    className="relative overflow-hidden rounded-xl border border-[#344258] bg-[#111b2b] p-5 text-white shadow-[0_24px_70px_-38px_rgba(15,23,42,0.65)] sm:p-7"
  >
    <div className="absolute -right-16 -top-20 h-56 w-56 rounded-full border border-[#4c6382]/35" />
    <div className="absolute -right-8 -top-12 h-40 w-40 rounded-full border border-[#4c6382]/25" />
    <div className="relative">
      <div className="flex items-center justify-between gap-3">
        <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#9eafc6]">
          Connection path
        </p>
        <span className="rounded border border-[#23573f] bg-[#143b2b] px-2 py-1 font-mono text-[10px] text-[#8ae0b2]">
OAuth · Bearer token
        </span>
      </div>

      <div className="mt-7 grid grid-cols-[28px_1fr] gap-x-3">
        <div className="flex flex-col items-center">
          <span className="flex h-7 w-7 items-center justify-center rounded-full border border-[#58708f] bg-[#1a2940]">
            <Terminal className="h-3.5 w-3.5 text-[#b8d5ff]" />
          </span>
          <span className="my-1 h-8 w-px bg-[#526985]" />
          <ArrowDown className="h-3 w-3 text-[#7ea9df]" />
          <span className="my-1 h-8 w-px bg-[#526985]" />
          <span className="flex h-7 w-7 items-center justify-center rounded-full border border-[#58708f] bg-[#1a2940]">
            <LockKeyhole className="h-3.5 w-3.5 text-[#b8d5ff]" />
          </span>
          <span className="my-1 h-8 w-px bg-[#526985]" />
          <ArrowDown className="h-3 w-3 text-[#7ea9df]" />
          <span className="my-1 h-8 w-px bg-[#526985]" />
          <span className="flex h-7 w-7 items-center justify-center rounded-full border border-[#58708f] bg-[#1a2940]">
            <Workflow className="h-3.5 w-3.5 text-[#b8d5ff]" />
          </span>
        </div>

        <div className="flex flex-col justify-between gap-3 py-0.5">
          <div>
            <p className="text-[13px] font-semibold">Your AI agent</p>
            <p className="mt-1 text-[11px] leading-relaxed text-[#aebbd0]">
              Connects using the MCP server URL
            </p>
          </div>
          <div>
            <p className="text-[13px] font-semibold">Janut MCP endpoint</p>
            <p className="mt-1 break-all font-mono text-[10.5px] text-[#9fc4fa]">
              janut.vercel.app/api/mcp
            </p>
          </div>
          <div>
            <p className="text-[13px] font-semibold">OAuth sign-in or token</p>
            <p className="mt-1 text-[11px] leading-relaxed text-[#aebbd0]">
              You approve access with your Janut account
            </p>
          </div>
          <div>
            <p className="text-[13px] font-semibold">Your flow tools</p>
            <p className="mt-1 text-[11px] leading-relaxed text-[#aebbd0]">
              Available to the signed-in account
            </p>
          </div>
        </div>
      </div>
    </div>
  </aside>
);

export const McpPage: React.FC<McpPageProps> = ({ onOpenAuthModal }) => (
  <div className="min-h-screen bg-panel text-ink flex flex-col font-sans">
    <SiteHeader active="mcp" onOpenAuthModal={onOpenAuthModal} />

    <main className="flex-1">
      <section className="border-b border-line">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 py-12 sm:px-8 sm:py-16 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16 lg:py-20">
          <div>
            <p className="ds-eyebrow mb-5">Remote MCP · OAuth or bearer token</p>
            <h1 className="max-w-[17ch] text-[38px] font-semibold leading-[1.04] tracking-[-0.04em] sm:text-[52px]">
              Let your AI agent work with your Janut flows.
            </h1>
            <p className="mt-5 max-w-[53ch] text-[15px] leading-relaxed text-muted sm:text-[16px]">
              Connect Janut Simulator to an MCP-compatible AI client. ChatGPT, Claude, and other
              OAuth clients ask you to sign in and allow access. Your agent can inspect, validate,
              and run flow simulations while your Janut account stays in control.
            </p>

            <div className="mt-8 max-w-[580px] rounded-lg border border-line bg-subtle p-3.5 sm:p-4">
              <p className="ds-eyebrow mb-2">Janut MCP endpoint</p>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <code className="min-w-0 flex-1 break-all text-[12px] text-ink sm:text-[13px]">
                  {MCP_ENDPOINT}
                </code>
                <EndpointCopyButton />
              </div>
              <p className="mt-2 text-[11px] leading-relaxed text-muted" role="status" aria-live="polite">
                This is an API endpoint, not a webpage. Add it inside your AI client.
              </p>
            </div>
          </div>

          <ConnectionDiagram />
        </div>
      </section>

      <section id="connect" className="px-5 py-14 sm:px-8 sm:py-18">
        <div className="mx-auto grid max-w-6xl gap-10 lg:grid-cols-[0.72fr_1.28fr] lg:gap-16">
          <div className="max-w-[40ch]">
            <p className="ds-eyebrow mb-3">Connect once</p>
            <h2 className="text-[27px] font-semibold leading-tight tracking-[-0.03em] sm:text-[32px]">
              Add a remote HTTP server.
            </h2>
            <p className="mt-3 text-[14px] leading-relaxed text-muted">
              Janut uses Streamable HTTP. In your agent’s MCP settings, choose a remote HTTP
              server, paste the endpoint above, then save the connection.
            </p>
            <div className="mt-6 space-y-4">
              {[
                ['Choose remote', 'Select HTTP, Streamable HTTP, or Remote MCP—not a local stdio server.'],
                ['Paste the URL', 'Use the full https:// endpoint shown above.'],
                ['Sign in when asked', 'OAuth clients open a Janut sign-in page and ask you to allow access. Other clients use a bearer token from Dashboard → MCP access.'],
                ['Check the tools', 'Ask your agent to call get_flow_schema and list the available Janut tools.'],
              ].map(([title, detail], index) => (
                <div key={title} className="grid grid-cols-[24px_1fr] gap-3">
                  <span className="mt-0.5 flex h-6 w-6 items-center justify-center rounded-full border border-line bg-subtle font-mono text-[10px] text-muted">
                    {index + 1}
                  </span>
                  <div>
                    <h3 className="text-[13px] font-semibold">{title}</h3>
                    <p className="mt-1 text-[12px] leading-relaxed text-muted">{detail}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-4">
            <div className="rounded-lg border border-line bg-subtle p-4">
              <h3 className="text-[13px] font-semibold">ChatGPT and Claude connectors</h3>
              <p className="mt-1 text-[12px] leading-relaxed text-muted">
                Add a custom connector with the endpoint URL only. ChatGPT and Claude ask you to
                sign in to Janut with Google, GitHub, or email, then allow access. No token copy is
                needed. Remove access later in Dashboard → MCP access → Authorized AI apps.
              </p>
            </div>
            <CodeCard title="Cursor and clients using mcpServers JSON" value={GENERIC_CONFIG} />
            <CodeCard
              title="Claude Code · terminal"
              value={CLAUDE_CODE_COMMAND}
              language="bash"
            />
            <div className="rounded-lg border border-line p-4">
              <div className="flex items-start gap-3">
                <Terminal className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                <div>
                  <h3 className="text-[13px] font-semibold">VS Code with Copilot</h3>
                  <p className="mt-1 text-[12px] leading-relaxed text-muted">
                    Open <strong className="text-ink">Chat: Open Customizations</strong>, choose{' '}
                    <strong className="text-ink">MCP Servers → Add Server</strong>, select{' '}
                    <strong className="text-ink">HTTP</strong>, and paste the Janut endpoint.
                    Add the Authorization header with your MCP token.
                  </p>
                  <a
                    href="https://code.visualstudio.com/docs/agent-customization/mcp-servers"
                    target="_blank"
                    rel="noreferrer"
                    className="mt-2 inline-flex items-center gap-1 text-[11px] font-medium text-accent hover:underline"
                  >
                    VS Code MCP instructions <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="border-y border-line bg-subtle/70 px-5 py-12 sm:px-8 sm:py-16">
        <div className="mx-auto grid max-w-6xl gap-8 md:grid-cols-2 md:gap-14">
          <div>
            <div className="mb-3 flex items-center gap-2 text-accent">
              <ShieldCheck className="h-4 w-4" />
              <p className="ds-eyebrow text-accent">Token and access</p>
            </div>
            <h2 className="text-[23px] font-semibold tracking-[-0.025em]">
              Sign in with OAuth, or create a token.
            </h2>
            <p className="mt-3 text-[13px] leading-relaxed text-muted">
              OAuth clients ask you to sign in and allow access. The access token works only with
              your Janut account and can be revoked in Dashboard → MCP access. For other clients,
              create a bearer token in Dashboard → MCP access and send it as an{' '}
              <code>Authorization: Bearer</code> header.
            </p>
            <p className="mt-3 text-[12px] font-medium leading-relaxed text-ink">
              Never put your database connection string, auth secret, or OAuth client secrets in an
              AI client config. They are not needed to connect.
            </p>
          </div>

          <div>
            <div className="mb-3 flex items-center gap-2 text-accent">
              <Workflow className="h-4 w-4" />
              <p className="ds-eyebrow text-accent">Available tools</p>
            </div>
            <h2 className="text-[23px] font-semibold tracking-[-0.025em]">
              Build, inspect, and verify simulations.
            </h2>
            <p className="mt-3 text-[13px] leading-relaxed text-muted">
              The tools can list and load your flows, validate scenes, calculate layouts, create or
              update simulations, change a flow id, share a flow, and run a dry-run trace. A dry run never sends an
              HTTP request from Janut.
            </p>
            <div className="mt-4 flex flex-wrap gap-1.5">
              {['get_flow_schema', 'validate_flow', 'list_flows', 'create_flow', 'update_flow', 'change_flow_id', 'run_flow'].map(
                (tool) => (
                  <code key={tool} className="rounded border border-line bg-panel px-2 py-1 text-[10.5px] text-muted">
                    {tool}
                  </code>
                )
              )}
            </div>
            <p className="mt-4 text-[12px] leading-relaxed text-muted">
              New flows start empty. Have the agent validate a complete scene before saving, then
              reload it with <code>get_flow</code> to verify the nodes and edges persisted.
            </p>
          </div>
        </div>
      </section>

      <section className="px-5 py-14 sm:px-8 sm:py-16">
        <div className="mx-auto grid max-w-6xl gap-8 lg:grid-cols-[0.72fr_1.28fr] lg:gap-16">
          <div>
            <p className="ds-eyebrow mb-3">First check</p>
            <h2 className="text-[25px] font-semibold tracking-[-0.03em]">
              Verify with a read-only request.
            </h2>
            <p className="mt-3 text-[13px] leading-relaxed text-muted">
              Start with tool discovery before asking the agent to create or change a flow.
            </p>
          </div>
          <div className="rounded-lg border border-line bg-panel p-5">
            <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-faint">
              Try this in your agent
            </p>
            <blockquote className="mt-3 border-l-2 border-accent pl-4 text-[14px] leading-relaxed text-ink">
              Use the Janut MCP server to call <code>get_flow_schema</code> and summarize the
              available tools. Do not create, update, share, or delete a flow.
            </blockquote>
            <div className="mt-5 flex flex-wrap items-center gap-4">
              <a href="#connect" className="inline-flex items-center gap-1.5 text-[12px] font-medium text-accent hover:underline">
                Back to setup <ArrowRight className="h-3.5 w-3.5" />
              </a>
              <Link href="/docs" className="inline-flex items-center gap-1.5 text-[12px] font-medium text-muted hover:text-ink">
                Read the simulator guide <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="border-t border-line px-5 py-12 sm:px-8">
        <div className="mx-auto max-w-6xl">
          <h2 className="text-[21px] font-semibold tracking-[-0.02em]">If the connection doesn’t appear</h2>
          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            {[
              ['The endpoint opens as text or shows an error in a browser', 'That is expected: it is an MCP API, not a web page. Add it in your AI agent’s MCP settings.'],
              ['The token is rejected', 'For OAuth apps, remove the app in Dashboard → MCP access and connect again. For manual tokens, create a new token and make sure the header has the Bearer prefix.'],
              ['Tools appear, but a flow call fails', 'Confirm you signed in to the Janut account that owns the flow. Start with get_flow_schema or list_flows.'],
            ].map(([title, detail]) => (
              <article key={title} className="rounded-lg border border-line p-4">
                <h3 className="text-[12px] font-semibold leading-relaxed">{title}</h3>
                <p className="mt-2 text-[11.5px] leading-relaxed text-muted">{detail}</p>
              </article>
            ))}
          </div>
          <p className="mt-5 flex items-center gap-2 text-[11.5px] text-muted">
            <ArrowDown className="h-3.5 w-3.5 text-faint" />
            Each client’s menus vary by version. Use its remote HTTP MCP option and the exact endpoint above.
          </p>
        </div>
      </section>
    </main>

    <SiteFooter />
  </div>
);
