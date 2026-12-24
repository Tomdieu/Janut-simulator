import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Check,
  ChevronRight,
  Copy,
  Home,
  Layers,
  Play,
  Search,
  ShieldCheck,
} from 'lucide-react';

/* ------------------------------------------------------------------ */
/*  Reference data                                                    */
/* ------------------------------------------------------------------ */

const nodeDocs: { name: string; desc: string; fields: string[] }[] = [
  {
    name: 'Start / End',
    desc: 'Opens or closes the run. A start node can hold a pre-condition. An end node can hold a post-condition.',
    fields: ['Kind', 'Label', 'State constraint'],
  },
  {
    name: 'Process',
    desc: 'Does one small piece of work. It can carry an amount and a unit, and it can update state.',
    fields: ['Value amount', 'Unit', 'Label', 'State updates'],
  },
  {
    name: 'Decision',
    desc: 'Sends the token down one branch. It can be a binary test, a percentage split, a threshold, or a multi-way choice.',
    fields: ['Condition', 'Rule type', 'Split %', 'Threshold', 'Label'],
  },
  {
    name: 'Loop',
    desc: 'Repeats a branch until the exit condition is true or the max iterations is reached.',
    fields: ['Loop variable', 'Loop condition', 'Max iterations', 'Label'],
  },
  {
    name: 'Fork / Join',
    desc: 'A fork copies the token to parallel branches. Both branches move one node per step, so the canvas shows both tokens at the same time. A join waits for them and sums them back.',
    fields: ['Kind (fork or join)', 'Threads', 'Label'],
  },
  {
    name: 'Input / Output',
    desc: 'Brings an amount into the flow, or records a result going out.',
    fields: ['Value amount', 'Unit', 'Resource type', 'Label'],
  },
  {
    name: 'Data store',
    desc: 'Keeps a balance across steps. It adds incoming amounts, or runs state updates on its fields.',
    fields: ['Balance', 'Label', 'State updates'],
  },
  {
    name: 'Actor',
    desc: 'Shows who starts or owns a step. Used in swimlanes and data-flow diagrams.',
    fields: ['Label', 'Role', 'Swimlane'],
  },
];

const edgeDocs: { name: string; desc: string }[] = [
  {
    name: 'Label',
    desc: 'Short text that shows on the arrow. Use it to name a branch or a step result.',
  },
  {
    name: 'Condition',
    desc: 'An expression. The token takes this edge only when the expression is true.',
  },
  {
    name: 'Default edge',
    desc: 'The fallback route for a multi-way decision. It runs when no other edge matches.',
  },
  {
    name: 'Loop-back edge',
    desc: 'Marks the edge that sends the token back to the loop node.',
  },
];

const functionDocs: { name: string; desc: string }[] = [
  { name: 'min(a, b)', desc: 'The smaller of two numbers.' },
  { name: 'max(a, b)', desc: 'The larger of two numbers.' },
  { name: 'abs(a)', desc: 'The value without a sign.' },
  { name: 'round(a)', desc: 'The nearest whole number.' },
  { name: 'floor(a)', desc: 'Round down to a whole number.' },
  { name: 'ceil(a)', desc: 'Round up to a whole number.' },
  { name: 'pow(a, b)', desc: 'a raised to the power of b.' },
];

/* ------------------------------------------------------------------ */
/*  Small pieces                                                      */
/* ------------------------------------------------------------------ */

function SectionHeading({
  index,
  title,
  sub,
}: {
  index: number;
  title: string;
  sub: string;
}) {
  return (
    <>
      <p className="ds-eyebrow mb-2">Section {String(index + 1).padStart(2, '0')}</p>
      <h2 className="text-[26px] sm:text-[28px] font-semibold tracking-[-0.025em] text-ink leading-tight">
        {title}
      </h2>
      <p className="mt-2 text-[14px] text-muted leading-relaxed max-w-[60ch]">{sub}</p>
    </>
  );
}

function CodeBlock({ label, code }: { label?: string; code: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard can be blocked. The code is still visible to select.
    }
  };

  return (
    <div className="ds-card overflow-hidden bg-subtle">
      <div className="flex items-center justify-between px-3.5 h-9 border-b border-line">
        <span className="text-[11px] font-mono text-faint">{label || 'Example'}</span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1 text-[11px] text-muted hover:text-ink transition-colors"
          aria-label="Copy code"
        >
          {copied ? (
            <>
              <Check className="w-3 h-3 text-ok" />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Copy className="w-3 h-3" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>
      <pre className="px-3.5 py-3 overflow-x-auto font-mono text-[12px] leading-[1.7] text-ink">
        <code>{code}</code>
      </pre>
    </div>
  );
}

function Inline({ children }: { children: React.ReactNode }) {
  return (
    <code className="mx-0.5 rounded border border-line bg-subtle px-1.5 py-0.5 font-mono text-[11.5px] text-ink">
      {children}
    </code>
  );
}

function RowList({
  items,
}: {
  items: { term: string; title?: string; desc: string }[];
}) {
  return (
    <div className="ds-card divide-y divide-line overflow-hidden">
      {items.map((item) => (
        <div key={item.term} className="flex flex-col sm:flex-row gap-1 sm:gap-5 px-4 py-3.5">
          <div className="sm:w-[150px] shrink-0">
            <span className="font-mono text-[11.5px] text-faint">{item.term}</span>
          </div>
          <div className="min-w-0">
            {item.title && (
              <p className="text-[13.5px] font-medium text-ink mb-0.5">{item.title}</p>
            )}
            <p className="text-[13.5px] text-muted leading-relaxed">{item.desc}</p>
          </div>
        </div>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Sections                                                          */
/* ------------------------------------------------------------------ */

interface DocSection {
  id: string;
  title: string;
  sub: string;
  keywords: string[];
  body: React.ReactNode;
}

export function DocumentationPage({
  onNavigateHome,
  onOpenSimulator,
}: {
  onNavigateHome?: () => void;
  onOpenSimulator?: (templateId?: string) => void;
  onOpenAuthModal?: () => void;
  onOpenSimulationsManager?: () => void;
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeSection, setActiveSection] = useState('getting-started');

  const SECTIONS: DocSection[] = useMemo(
    () => [
      {
        id: 'getting-started',
        title: 'Getting started',
        sub: 'Open the docs, pick a scene, and run it in a few clicks.',
        keywords: ['canvas', 'model', 'run', 'share', 'blank', 'start', 'open', 'guide'],
        body: (
          <>
            <p className="text-[14px] leading-[1.7] text-muted mb-5">
              Janut is a small flowchart simulator. You describe a process as boxes and
              arrows, give each box a little behavior, and Janut runs the flow step by step.
              You can watch a token move, split, loop, and settle.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-5">
              {[
                {
                  n: '1',
                  title: 'Open the simulator',
                  desc: 'From the home screen choose an example, or start from a blank canvas. You can also open a shared model from its link.',
                },
                {
                  n: '2',
                  title: 'Read the canvas',
                  desc: 'Each box is a node. The arrows are edges. One token travels the graph at a time. Each node does one small job, then hands the token on.',
                },
                {
                  n: '3',
                  title: 'Run and watch',
                  desc: 'Press play. The token advances one node at a time. Open the invariants panel to see balances and checks update as it goes.',
                },
              ].map((step) => (
                <div key={step.n} className="ds-card p-4 bg-panel">
                  <span className="inline-flex w-6 h-6 items-center justify-center rounded-md bg-ink text-white text-[11px] font-mono mb-3">
                    {step.n}
                  </span>
                  <p className="text-[13.5px] font-medium text-ink mb-1">{step.title}</p>
                  <p className="text-[12.5px] text-muted leading-relaxed">{step.desc}</p>
                </div>
              ))}
            </div>

            <div className="ds-card p-5 bg-subtle flex flex-col sm:flex-row sm:items-center gap-4 justify-between">
              <div>
                <p className="text-[14px] font-medium text-ink">Want to try it now?</p>
                <p className="text-[13px] text-muted mt-1">
                  Open the payroll example. It shows a 25 / 75 split with two end states.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onOpenSimulator?.()}
                  className="ds-btn ds-btn-primary ds-btn-sm"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Launch simulator</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenSimulator?.('payroll-tax-dfd')}
                  className="ds-btn ds-btn-sm"
                >
                  <span>Payroll example</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </>
        ),
      },
      {
        id: 'components',
        title: 'Components',
        sub: 'Every box on the canvas is a node. Every arrow is an edge.',
        keywords: [
          'start', 'end', 'process', 'decision', 'loop', 'fork', 'join', 'input', 'output',
          'data store', 'actor', 'edge', 'palette', 'port', 'node', 'field',
        ],
        body: (
          <>
            <p className="text-[14px] leading-[1.7] text-muted mb-5">
              Use the palette on the left to add nodes. Drag from an output port to an input
              port to connect two nodes. Each node type has its own job and its own fields in
              the inspector on the right.
            </p>

            <h3 className="text-[15px] font-medium text-ink mb-3">Node types</h3>
            <div className="ds-card overflow-x-auto mb-7">
              <table className="w-full min-w-[620px] text-left border-collapse">
                <thead>
                  <tr className="bg-subtle">
                    <th className="px-4 py-2.5 font-mono text-[10.5px] font-medium uppercase tracking-[0.07em] text-faint">
                      Node
                    </th>
                    <th className="px-4 py-2.5 font-mono text-[10.5px] font-medium uppercase tracking-[0.07em] text-faint">
                      What it does
                    </th>
                    <th className="px-4 py-2.5 font-mono text-[10.5px] font-medium uppercase tracking-[0.07em] text-faint">
                      Fields
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {nodeDocs.map((node) => (
                    <tr key={node.name} className="border-t border-line align-top">
                      <td className="px-4 py-3 text-[13px] font-medium text-ink whitespace-nowrap">
                        {node.name}
                      </td>
                      <td className="px-4 py-3 text-[13px] text-muted leading-relaxed">
                        {node.desc}
                      </td>
                      <td className="px-4 py-3 font-mono text-[11.5px] text-muted leading-relaxed">
                        {node.fields.join(' · ')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <h3 className="text-[15px] font-medium text-ink mb-3">Edge fields</h3>
            <RowList items={edgeDocs.map((e) => ({ term: e.name, desc: e.desc }))} />
          </>
        ),
      },
      {
        id: 'expressions',
        title: 'Expressions',
        sub: 'A small, safe language for amounts, labels, and state updates.',
        keywords: [
          'expression', 'amount', 'label', 'iteration', 'balance', 'operator', 'function',
          'update', 'math', 'parser', 'condition',
        ],
        body: (
          <>
            <p className="text-[14px] leading-[1.7] text-muted mb-5">
              Several fields accept an expression instead of a fixed number. The expression
              language is a small, safe parser. It understands math, comparisons, logic, and
              a few built-in functions. It cannot run code.
            </p>

            <div className="space-y-6">
              <div>
                <h3 className="text-[15px] font-medium text-ink mb-1.5">Names</h3>
                <p className="text-[13.5px] text-muted leading-relaxed mb-3">
                  Use a field name to read its value. You can read the token, the loop
                  iteration, and any store field.
                </p>
                <CodeBlock
                  label="Reading values"
                  code={`amount            // current token amount
label             // current token label
iteration         // current loop iteration
stock.balance     // field balance of node "stock"
tax_reserve.balance`}
                />
                <p className="text-[13px] text-muted leading-relaxed mt-3">
                  Node ids can contain hyphens. Subtraction must have spaces on both sides:{' '}
                  <Inline>a - b</Inline>, not <Inline>a-b</Inline>.
                </p>
              </div>

              <div>
                <h3 className="text-[15px] font-medium text-ink mb-1.5">Operators</h3>
                <div className="ds-card p-4 bg-panel grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <p className="text-[12px] font-mono text-faint mb-1">Arithmetic</p>
                    <p className="font-mono text-[13px] text-ink">+ - * / %</p>
                  </div>
                  <div>
                    <p className="text-[12px] font-mono text-faint mb-1">Compare</p>
                    <p className="font-mono text-[13px] text-ink">== != &lt; &lt;= &gt; &gt;=</p>
                  </div>
                  <div>
                    <p className="text-[12px] font-mono text-faint mb-1">Logic</p>
                    <p className="font-mono text-[13px] text-ink">&amp;&amp; || !</p>
                  </div>
                  <div>
                    <p className="text-[12px] font-mono text-faint mb-1">Unary minus</p>
                    <p className="font-mono text-[13px] text-ink">-amount</p>
                  </div>
                </div>
                <p className="text-[13px] text-muted leading-relaxed mt-3">
                  Compare operators and logic operators need spaces around them.
                </p>
              </div>

              <div>
                <h3 className="text-[15px] font-medium text-ink mb-1.5">Functions</h3>
                <div className="ds-card overflow-hidden">
                  {functionDocs.map((fn, i) => (
                    <div
                      key={fn.name}
                      className={`flex items-baseline gap-4 px-4 py-2.5 ${
                        i > 0 ? 'border-t border-line' : ''
                      }`}
                    >
                      <span className="font-mono text-[12px] text-ink w-[100px] shrink-0">
                        {fn.name}
                      </span>
                      <span className="text-[13px] text-muted">{fn.desc}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="text-[15px] font-medium text-ink mb-1.5">Examples</h3>
                <CodeBlock
                  label="Decision condition and split"
                  code={`// Reorder check on the inventory example
stock.balance < 50

// 5% fee on a payment
amount * 0.05

// Never go below zero
max(0, balance - fee)`}
                />
              </div>

              <div>
                <h3 className="text-[15px] font-medium text-ink mb-1.5">State updates</h3>
                <p className="text-[13.5px] text-muted leading-relaxed mb-3">
                  A state update sets a target to the value of an expression. A target can be
                  a store balance or a field on another store. Janut evaluates the expression
                  in the current context when the node runs.
                </p>
                <CodeBlock
                  label="State update pair"
                  code={`target:     fee.balance
expression: amount * 0.05`}
                />
              </div>

              <div className="ds-card p-4 bg-subtle flex gap-3">
                <ShieldCheck className="w-4 h-4 text-muted shrink-0 mt-0.5" />
                <p className="text-[13px] text-muted leading-relaxed">
                  If an expression fails to parse or cannot be evaluated, Janut records a note
                  on the node. The run does not crash.
                </p>
              </div>
            </div>
          </>
        ),
      },
      {
        id: 'invariants-boundaries',
        title: 'Invariants and boundaries',
        sub: 'Checks that should stay true while the model runs.',
        keywords: [
          'invariant', 'post-condition', 'pre-condition', 'check', 'assert', 'warning',
          'model check', 'state boundary', 'balance',
        ],
        body: (
          <>
            <p className="text-[14px] leading-[1.7] text-muted mb-5">
              Invariants are statements you expect to stay true. Pre-conditions are checked
              before a step. Post-conditions are checked after. Boundaries describe the state
              you expect the model to stay inside.
            </p>

            <div className="space-y-6">
              <RowList
                items={[
                  {
                    term: 'Pre-condition',
                    title: 'Checked before the node acts',
                    desc: 'If the condition is false, the step does not run. Start nodes and node state constraints use this check.',
                  },
                  {
                    term: 'Post-condition',
                    title: 'Checked after the node acts',
                    desc: 'It describes what must be true once the step is done. End nodes use it to confirm the final state.',
                  },
                  {
                    term: 'Invariant',
                    title: 'Checked across the run',
                    desc: 'A statement that must stay true at each step. Janut marks it as passed or failed as the token moves.',
                  },
                  {
                    term: 'Model checks',
                    title: 'Warnings on the model itself',
                    desc: 'The model checks panel lists warnings found in the current scene. Each warning jumps to the node or edge it describes. Common checks: a node with no outgoing edge, a loop with no exit, an expression that cannot parse, and a store with no balance field.',
                  },
                ]}
              />

              <div>
                <h3 className="text-[15px] font-medium text-ink mb-1.5">Invariant examples</h3>
                <CodeBlock
                  label="From the preset examples"
                  code={`deposit_vault.balance >= 0 && balance_vault.balance >= 0
sales_ledger.balance <= 200
tax_reserve.balance <= 1000
net_pay.balance >= 0`}
                />
              </div>
            </div>
          </>
        ),
      },
      {
        id: 'tutorial',
        title: 'Build a flow from blank',
        sub: 'A short walk from an empty canvas to a small working model.',
        keywords: ['build', 'step', 'blank', 'canvas', 'split', 'fee', 'net', 'tutorial', 'walk'],
        body: (
          <>
            <p className="text-[14px] leading-[1.7] text-muted mb-5">
              Start from a blank canvas and build a small model. It takes a payment, splits
              it into a fee and a net amount, and stores each side.
            </p>

            <div className="ds-card overflow-hidden mb-6">
              {[
                {
                  n: 'Step 1',
                  title: 'Add the start node',
                  desc: 'Drag a Start / End node onto the canvas. The token begins here.',
                },
                {
                  n: 'Step 2',
                  title: 'Add an input node',
                  desc: 'Add an Input node and connect it from the start. Set the value amount to 200.',
                },
                {
                  n: 'Step 3',
                  title: 'Add a decision',
                  desc: 'Add a Decision node and connect it from the input. Set the rule type to percentage split. Set branch A to 10 and branch B to 90.',
                },
                {
                  n: 'Step 4',
                  title: 'Add the vaults and an end',
                  desc: 'Add two Data store nodes for the fee and the net amount. Then add an End node. Connect the decision branches to the stores, then connect both stores to the end.',
                },
              ].map((step, i) => (
                <div
                  key={step.n}
                  className={`flex flex-col sm:flex-row gap-1 sm:gap-5 px-4 py-3.5 ${
                    i > 0 ? 'border-t border-line' : ''
                  }`}
                >
                  <span className="sm:w-[70px] shrink-0 font-mono text-[11.5px] text-faint pt-0.5">
                    {step.n}
                  </span>
                  <div>
                    <p className="text-[13.5px] font-medium text-ink mb-0.5">{step.title}</p>
                    <p className="text-[13.5px] text-muted leading-relaxed">{step.desc}</p>
                  </div>
                </div>
              ))}
            </div>

            <p className="text-[13px] font-mono text-faint mb-2">The model in one line</p>
            <div className="ds-card p-4 bg-subtle font-mono text-[12px] leading-relaxed text-ink mb-5 overflow-x-auto">
              Start → Input 200 → Decision 10 / 90 → Fee vault → Net vault → End
            </div>

            <p className="text-[13.5px] text-muted leading-relaxed mb-4">
              When you press play, the token enters with 200. The decision sends 20 to the fee
              vault and 180 to the net vault. Open the invariants panel to see the balances.
            </p>

            <button
              type="button"
              onClick={() => onOpenSimulator?.()}
              className="ds-btn ds-btn-sm"
            >
              <span>Open a blank canvas</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </>
        ),
      },
      {
        id: 'workspace-guide',
        title: 'Workspace guide',
        sub: 'How the canvas, palette, inspector, and playback work together.',
        keywords: [
          'canvas', 'inspector', 'palette', 'playback', 'trace', 'speed', 'step', 'reset',
          'workspace',
        ],
        body: (
          <>
            <p className="text-[14px] leading-[1.7] text-muted mb-5">
              The workspace has five parts. The palette is on the left. The canvas is in the
              middle. The inspector is on the right. The playback deck is below the canvas.
              The panels show state, checks, and the trace.
            </p>
            <RowList
              items={[
                {
                  term: 'Palette',
                  title: 'Add nodes',
                  desc: 'Drag a node type onto the canvas, or click it to add it at the center.',
                },
                {
                  term: 'Canvas',
                  title: 'Place and connect nodes',
                  desc: 'Drag a node to move it. Drag from an output port to an input port to make an edge. Select a node or edge to show its fields in the inspector.',
                },
                {
                  term: 'Inspector',
                  title: 'Edit the selection',
                  desc: 'Change amounts, conditions, labels, split percentages, and state updates here.',
                },
                {
                  term: 'Playback deck',
                  title: 'Control the run',
                  desc: 'Play, pause, step forward, step back, reset, and change the speed.',
                },
                {
                  term: 'Panels',
                  title: 'See what happened',
                  desc: 'The invariants panel shows checks. The entity state panel shows store balances. The execution trace shows each step, the branch taken, and every state change.',
                },
              ]}
            />
          </>
        ),
      },
      {
        id: 'video-recording',
        title: 'Video recording',
        sub: 'Record a run as a short clip.',
        keywords: ['video', 'record', 'webm', '1080p', 'capture', 'clip'],
        body: (
          <>
            <p className="text-[13.5px] text-muted leading-[1.7] mb-4">
              The playback deck can record a run as a short video clip in 1080p. Start a
              recording before you press play, and stop it when the run is done.
            </p>
            <p className="text-[13.5px] text-muted leading-[1.7] mb-4">
              Janut saves the clip in the browser. Play it back to check the animation, or
              share the file with your model.
            </p>
            <div className="ds-card p-4 bg-subtle flex gap-3">
              <Play className="w-4 h-4 text-muted shrink-0 mt-0.5" />
              <p className="text-[13px] text-muted leading-relaxed">
                For a clear clip, set the speed to 1x before you press play.
              </p>
            </div>
          </>
        ),
      },
      {
        id: 'access-control',
        title: 'Access control',
        sub: 'Who can view and who can edit a model.',
        keywords: ['viewer', 'owner', 'fork', 'sign-in', 'write', 'edit', 'read-only', 'permission'],
        body: (
          <>
            <p className="text-[14px] leading-[1.7] text-muted mb-5">
              Every model has an owner. A shared model is read-only for other people until
              they fork it. Sign in to see your own models and the models shared with you.
            </p>
            <RowList
              items={[
                {
                  term: 'Viewer',
                  title: 'Open and run',
                  desc: 'A viewer can open the model, run it, and record it. A viewer cannot change it. The header shows a read-only badge.',
                },
                {
                  term: 'Owner',
                  title: 'Edit, share, and delete',
                  desc: 'The owner can change the model, share it, and delete it. The header shows an editing badge.',
                },
                {
                  term: 'Fork',
                  title: 'Make your own copy',
                  desc: 'Fork a shared model into your own library. The copy is yours to edit. The original is not changed.',
                },
              ]}
            />
          </>
        ),
      },
      {
        id: 'sharing-export',
        title: 'Sharing and export',
        sub: 'Share a model by link, or export it as JSON.',
        keywords: ['link', 'json', 'share', 'download', 'import', 'export', 'file'],
        body: (
          <>
            <p className="text-[14px] leading-[1.7] text-muted mb-5">
              You can share a model with a link, or export it as JSON. Import a JSON file to
              load a model back into the canvas.
            </p>
            <RowList
              items={[
                {
                  term: 'Share link',
                  title: 'Send a model to someone',
                  desc: 'Copy the model link and send it. The link opens the model in Janut with the same nodes and edges.',
                },
                {
                  term: 'Export JSON',
                  title: 'Save a copy',
                  desc: 'Download the model as a JSON file. Use it for backups, or to move a model between devices.',
                },
                {
                  term: 'Import JSON',
                  title: 'Load a saved file',
                  desc: 'Upload a JSON file to load a model. The canvas replaces its current content with the imported model.',
                },
              ]}
            />
          </>
        ),
      },
      {
        id: 'faq',
        title: 'FAQ',
        sub: 'A few common questions.',
        keywords: ['account', 'localstorage', 'delete', 'move', 'reset', 'save', 'question', 'help'],
        body: (
          <>
            <div className="space-y-3">
              {[
                {
                  q: 'Where are my models saved?',
                  a: 'When you are signed in, models are saved to your account in Supabase, so you can open them from any device. When you are signed out, models stay in your browser local storage only.',
                },
                {
                  q: 'How do I delete a model?',
                  a: 'Open your library from the simulator header. Use the delete action on the model. You can also reset the canvas to start over.',
                },
                {
                  q: 'Can I move a node?',
                  a: 'Yes. Drag a node to a new position on the canvas. Edges follow their connected ports.',
                },
                {
                  q: 'What if an expression fails?',
                  a: 'A failed expression is recorded as a note on the node. The run keeps going, and the note explains what went wrong.',
                },
                {
                  q: 'Why does a node not run?',
                  a: 'Check the pre-condition, and check that the token reaches the node. The execution trace shows the path that the token took.',
                },
              ].map((item) => (
                <div key={item.q} className="ds-card p-4">
                  <p className="text-[13.5px] font-medium text-ink mb-1">{item.q}</p>
                  <p className="text-[13.5px] text-muted leading-relaxed">{item.a}</p>
                </div>
              ))}
            </div>
          </>
        ),
      },
    ],
    [onOpenSimulator]
  );

  const filteredSections = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return SECTIONS;
    return SECTIONS.filter(
      (s) =>
        s.title.toLowerCase().includes(q) ||
        s.sub.toLowerCase().includes(q) ||
        s.keywords.some((k) => k.toLowerCase().includes(q))
    );
  }, [SECTIONS, searchQuery]);

  useEffect(() => {
    const ids = filteredSections.map((s) => s.id);
    if (ids.length === 0) return;
    setActiveSection((current) => (ids.includes(current) ? current : ids[0]));

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]?.target.id) {
          setActiveSection(visible[0].target.id);
        }
      },
      { rootMargin: '-80px 0px -68% 0px', threshold: 0 }
    );

    ids.forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, [filteredSections]);

  const handleJump = (id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    setActiveSection(id);
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="min-h-screen bg-panel text-ink flex flex-col font-sans">
      {/* Navbar */}
      <header className="sticky top-0 z-40 bg-panel/90 backdrop-blur-md border-b border-line">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 h-14 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2.5 text-left shrink-0">
            <span className="w-6 h-6 rounded-[6px] bg-ink text-white flex items-center justify-center">
              <svg width="14" height="14" viewBox="0 0 12 12" fill="none" aria-hidden="true">
                <rect x="1" y="1.5" width="4" height="4" rx="0.75" fill="currentColor" />
                <rect x="7" y="1.5" width="4" height="4" rx="0.75" stroke="currentColor" strokeWidth="1.1" />
                <rect x="4" y="7" width="4" height="3.5" rx="0.75" stroke="currentColor" strokeWidth="1.1" />
              </svg>
            </span>
            <span className="text-[15px] font-semibold tracking-tight">Janut</span>
            <span className="text-[10px] font-mono text-faint border border-line rounded px-1.5 py-0.5 leading-none">
              Docs
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-[13px] text-muted">
            <button onClick={() => handleJump('getting-started')} className="hover:text-ink transition-colors">
              Guide
            </button>
            <button onClick={() => handleJump('components')} className="hover:text-ink transition-colors">
              Components
            </button>
            <button onClick={() => handleJump('expressions')} className="hover:text-ink transition-colors">
              Expressions
            </button>
            <button onClick={() => handleJump('tutorial')} className="hover:text-ink transition-colors">
              Tutorial
            </button>
            <button onClick={() => handleJump('faq')} className="hover:text-ink transition-colors">
              FAQ
            </button>
          </nav>

          <div className="flex items-center gap-2">
            <div className="hidden sm:flex items-center relative w-48 lg:w-56">
              <Search className="w-3.5 h-3.5 text-faint absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                placeholder="Search the guide"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="ds-input h-8 pl-8 text-[12px]"
              />
            </div>
            <button onClick={onNavigateHome} className="ds-btn ds-btn-ghost ds-btn-sm">
              <Home className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Home</span>
            </button>
            <button
              onClick={() => onOpenSimulator?.()}
              className="ds-btn ds-btn-primary ds-btn-sm"
            >
              <span>Open simulator</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="border-b border-line">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 pt-12 pb-10 sm:pt-16 sm:pb-12">
          <p className="ds-eyebrow mb-4 flex items-center gap-2">
            <BookOpen className="w-3.5 h-3.5" />
            Documentation
          </p>
          <h1 className="text-[34px] sm:text-[44px] font-semibold tracking-[-0.035em] leading-[1.05] text-ink max-w-[18ch]">
            The Janut user guide.
          </h1>
          <p className="mt-4 text-[15px] sm:text-[16px] text-muted leading-relaxed max-w-[58ch]">
            Everything you need to build, run, check, and share a flowchart model. Start
            with the basics, then look up a node type or an expression when you need it.
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-2.5">
            <button
              onClick={() => handleJump('getting-started')}
              className="ds-btn ds-btn-primary"
            >
              <span>Read the guide</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => handleJump('tutorial')}
              className="ds-btn"
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Build a flow from blank</span>
            </button>
          </div>

          <dl className="mt-9 pt-6 border-t border-line grid grid-cols-3 gap-5 max-w-md">
            {[
              [String(SECTIONS.length), 'Sections'],
              [String(nodeDocs.length), 'Node types'],
              ['7', 'Built-in functions'],
            ].map(([value, label]) => (
              <div key={label}>
                <dd className="text-[22px] font-semibold tracking-tight leading-none">{value}</dd>
                <dd className="mt-1.5 text-[12px] text-muted">{label}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* Body */}
      <div className="flex-1">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 py-10 sm:py-12 grid grid-cols-1 lg:grid-cols-[220px_minmax(0,1fr)] gap-10 lg:gap-14">
          {/* Sidebar */}
          <aside className="hidden lg:block">
            <div className="sticky top-20">
              <p className="font-mono text-[10.5px] font-medium uppercase tracking-[0.08em] text-faint mb-3">
                On this page
              </p>
              <nav className="flex flex-col gap-0.5 border-l border-line">
                {SECTIONS.map((section, index) => {
                  const isVisible = filteredSections.some((s) => s.id === section.id);
                  const isActive = activeSection === section.id && isVisible;
                  return (
                    <button
                      key={section.id}
                      type="button"
                      onClick={() => handleJump(section.id)}
                      className={`-ml-px flex items-baseline gap-2.5 pl-3 pr-2 py-1.5 border-l text-left text-[13px] transition-colors ${
                        isActive
                          ? 'border-ink text-ink font-medium'
                          : 'border-transparent text-muted hover:text-ink'
                      } ${isVisible ? '' : 'opacity-35'}`}
                    >
                      <span className="font-mono text-[10.5px] text-faint w-4 shrink-0">
                        {String(index + 1).padStart(2, '0')}
                      </span>
                      <span>{section.title}</span>
                    </button>
                  );
                })}
              </nav>

              <div className="mt-6 pt-5 border-t border-line">
                <p className="text-[12px] text-muted leading-relaxed">
                  Missing something? Open the simulator and try the step. Each example is a
                  live model you can edit.
                </p>
              </div>
            </div>
          </aside>

          {/* Content */}
          <div className="min-w-0 max-w-[780px]">
            {/* Mobile search */}
            <div className="sm:hidden mb-6 flex items-center relative">
              <Search className="w-3.5 h-3.5 text-faint absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                placeholder="Search the guide"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="ds-input h-9 pl-8 text-[13px]"
              />
            </div>

            {searchQuery.trim() && (
              <p className="text-[12.5px] text-muted mb-6">
                {filteredSections.length === 0
                  ? 'No section matches your search.'
                  : `${filteredSections.length} ${
                      filteredSections.length === 1 ? 'section matches' : 'sections match'
                    } “${searchQuery.trim()}”.`}
              </p>
            )}

            {filteredSections.map((section) => {
              const index = SECTIONS.findIndex((s) => s.id === section.id);
              return (
                <section
                  key={section.id}
                  id={section.id}
                  className="scroll-mt-20 pb-12 mb-12 border-b border-line last:border-b-0 last:mb-0 last:pb-0"
                >
                  <SectionHeading index={index} title={section.title} sub={section.sub} />
                  <div className="mt-6">{section.body}</div>
                </section>
              );
            })}

            {filteredSections.length === 0 && (
              <div className="ds-card p-6 bg-subtle text-center">
                <p className="text-[14px] font-medium text-ink mb-1">No results</p>
                <p className="text-[13px] text-muted mb-4">
                  Try “decision”, “loop”, “invariant”, “JSON”, or “share”.
                </p>
                <button onClick={() => setSearchQuery('')} className="ds-btn ds-btn-sm">
                  Clear search
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="border-t border-line">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 py-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <p className="text-[12px] text-muted">Janut Simulator documentation.</p>
          <div className="flex items-center gap-4">
            <Link to="/" className="text-[12px] text-ink hover:underline">
              Back to home
            </Link>
            <span className="text-[11px] text-muted">|</span>
            <Link to="/simulator" className="text-[12px] text-ink hover:underline">
              Open simulator
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
