'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { SiteHeader } from '../../components/SiteHeader';
import { SiteFooter } from '../../components/SiteFooter';
import {
  ArrowRight,
  BookOpen,
  Check,
  ChevronRight,
  Copy,
  Layers,
  Play,
  Search,
  ShieldCheck,
} from 'lucide-react';

/* ------------------------------------------------------------------ */
/*  Reference data                                                    */
/* ------------------------------------------------------------------ */

interface NodeDoc {
  name: string;
  desc: string;
  fields: { name: string; desc: string }[];
  tip?: string;
}

const nodeDocs: NodeDoc[] = [
  {
    name: 'Start / End',
    desc: 'Opens or closes a run. A start node is where the token appears. An end node stops the run.',
    fields: [
      { name: 'subType', desc: 'Either start or end.' },
      { name: 'title', desc: 'The text on the box.' },
      {
        name: 'stateConstraint',
        desc: 'On a start node this is a pre-condition. It must be true before the run starts. On an end node it is a post-condition. It must be true when the run ends.',
      },
    ],
    tip: 'Use one start node per model. Use two or more end nodes when the flow can finish in different states.',
  },
  {
    name: 'Process',
    desc: 'Does one small piece of work. It can pass on an amount and change state.',
    fields: [
      { name: 'valueAmount', desc: 'A fixed amount to send with the token.' },
      {
        name: 'valueExpression',
        desc: 'A formula for the amount. It replaces valueAmount when you set it.',
      },
      { name: 'unit', desc: 'The unit label, for example $ or pts.' },
      { name: 'currency', desc: 'The currency sign used in the inspector.' },
      { name: 'targetEntityId', desc: 'The store that this step acts on.' },
      { name: 'assignments', desc: 'State updates. Each one sets a target field to an expression.' },
    ],
  },
  {
    name: 'Decision',
    desc: 'Sends the token down one branch. It can be a binary test, a percentage split, a threshold, or a multi-way choice.',
    fields: [
      {
        name: 'ruleType',
        desc: 'binary_branch, percentage_split, threshold, or multi_way.',
      },
      {
        name: 'conditionExpression',
        desc: 'The test for a binary branch, for example stock.balance < 50.',
      },
      {
        name: 'conditions',
        desc: 'A builder of clauses. Each clause has a left side, an operator, and a right side. You can join clauses with AND and OR, and add brackets.',
      },
      { name: 'trueBranchLabel / falseBranchLabel', desc: 'The text on the two outgoing edges.' },
      { name: 'splitPercentageA / splitPercentageB', desc: 'The two shares of a percentage split. They should add up to 100.' },
      { name: 'splitPercentageAExpression', desc: 'A formula for the branch A share. Use it when the share depends on data.' },
      { name: 'thresholdVariable / thresholdOperator / thresholdValue', desc: 'The three parts of a threshold test.' },
    ],
    tip: 'A multi-way decision sends the token to the first edge whose condition is true. The edge with the default flag is the fallback.',
  },
  {
    name: 'Loop',
    desc: 'Repeats a branch until the exit condition is true, or until the max iterations is reached.',
    fields: [
      { name: 'loopVariable', desc: 'The name that counts the rounds, for example attempts.' },
      { name: 'loopCondition', desc: 'The test that keeps the loop going, for example iteration < 3.' },
      { name: 'maxIterations', desc: 'The safety limit. The loop stops here even if the condition is still true.' },
      { name: 'maxIterationsExpression', desc: 'A formula for the limit, for example months.' },
      { name: 'continueBranchLabel / exitBranchLabel', desc: 'The text on the two outgoing edges.' },
    ],
    tip: 'Always set maxIterations. A loop with no limit and a condition that never turns false is a common model error.',
  },
  {
    name: 'Fork / Join',
    desc: 'A fork copies the token to two or more branches. The branches move together, one node per step. A join waits for them and brings them back into one token.',
    fields: [
      { name: 'subType', desc: 'Either fork or join.' },
      { name: 'threadsCount', desc: 'How many branches the fork opens. The matching join should wait for the same number.' },
    ],
    tip: 'Open the bank transfer example to see a fork debit and credit two accounts in the same step.',
  },
  {
    name: 'Input / Output',
    desc: 'Brings an amount into the flow, or records a result going out.',
    fields: [
      { name: 'ioType', desc: 'Either input or output.' },
      {
        name: 'resourceType',
        desc: 'Where the data comes from: user_entry, api_payload, document, receipt, or sensor_data.',
      },
      { name: 'valueExpression', desc: 'A formula for the amount that enters the flow.' },
      {
        name: 'declaredVariables',
        desc: 'Variables that the input creates, with a type and a start value. Later nodes can read them by name.',
      },
      { name: 'payloadSchema', desc: 'A note about the shape of the incoming data.' },
      {
        name: 'outputTemplate',
        desc: 'Text for an output node. Use {{name}} or {{expression}} to insert a value, for example Paid ${{amount}}.',
      },
    ],
  },
  {
    name: 'Data store',
    desc: 'Keeps a balance or a count across steps. It takes incoming amounts, or runs state updates on its fields.',
    fields: [
      {
        name: 'storageType',
        desc: 'relational_db, document_store, in_memory, escrow, campaign, bank_account, or platform_treasury.',
      },
      { name: 'state.balance', desc: 'The main number. An incoming token amount adds to it.' },
      { name: 'state.goal / state.capacity', desc: 'Extra numbers for checks and for the state panel.' },
      { name: 'state.items / state.recordsCount', desc: 'Counts that you can read in an expression.' },
      { name: 'state.status', desc: 'A short text label, for example open or settled.' },
      { name: 'state.currency / state.unit', desc: 'The label shown next to the number.' },
    ],
    tip: 'Give every store a short id, for example fee_vault. You then read its balance as fee_vault.balance.',
  },
  {
    name: 'Actor',
    desc: 'Shows who starts or owns a step. It is useful in swimlane and data-flow diagrams.',
    fields: [
      { name: 'role', desc: 'The role of the person or team, for example Finance.' },
      { name: 'avatarColor', desc: 'The color of the actor badge.' },
      { name: 'swimlaneId', desc: 'The lane that this node sits in.' },
    ],
  },
  {
    name: 'HTTP request',
    desc: 'Calls an API during a run. It can also run offline with a mock answer, so a demo needs no network.',
    fields: [
      { name: 'method', desc: 'GET, POST, PUT, PATCH, or DELETE.' },
      { name: 'url', desc: 'The address. It can hold {{expression}} placeholders.' },
      { name: 'headers / queryParams', desc: 'Name and value pairs. Values can hold placeholders.' },
      { name: 'bodyMode / body', desc: 'none, json, text, or form, plus the body text.' },
      {
        name: 'auth',
        desc: 'none, bearer, basic, or api_key. The secret itself is not stored in the model.',
      },
      { name: 'timeoutMs', desc: 'How long to wait before the step stops.' },
      { name: 'responseFormat', desc: 'auto, json, or text.' },
      { name: 'responseVariable', desc: 'The variable that receives the answer. The default name is response.' },
      { name: 'mock', desc: 'An offline answer with a status code, a body, and an optional delay.' },
      { name: 'failOnHttpError', desc: 'When on, any status of 400 or more fails the step.' },
    ],
    tip: 'Keep mock on while you build. Turn it off when you want a real call.',
  },
];

const edgeDocs: { name: string; desc: string }[] = [
  { name: 'Label', desc: 'Short text that shows on the arrow. Use it to name a branch, for example Approved.' },
  { name: 'Condition', desc: 'An expression. The token takes this edge only when the expression is true.' },
  { name: 'Default edge', desc: 'The fallback route for a multi-way decision. It runs when no other edge matches.' },
  { name: 'Loop-back edge', desc: 'Marks the edge that sends the token back to the loop node.' },
  { name: 'Ports', desc: 'A node has an in port and one or more out ports. A decision has out_true and out_false, or out_a and out_b. A loop has loop_continue and loop_exit.' },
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

const templateDocs: { id: string; title: string; shows: string }[] = [
  {
    id: 'bank-transfer-parallel',
    title: 'Bank transfer',
    shows: 'A fork and join. The debit and the credit post in the same step, then the join settles both.',
  },
  {
    id: 'order-fulfillment-parallel',
    title: 'Order fulfillment',
    shows: 'A payment check and a packing branch that run side by side, then meet again.',
  },
  {
    id: 'inventory-reorder-check',
    title: 'Inventory reorder',
    shows: 'A threshold test on a stock level, with a branch that raises an alert.',
  },
  {
    id: 'subscription-billing-loop',
    title: 'Subscription billing',
    shows: 'A loop over 3 months. The same step runs each month and adds to a revenue store.',
  },
  {
    id: 'refund-triage-swimlane',
    title: 'Refund triage',
    shows: 'A three-way route across teams, drawn as a swimlane with actors.',
  },
  {
    id: 'payroll-tax-dfd',
    title: 'Payroll run',
    shows: 'A 25 / 75 split of gross pay into tax and net, with one end state for each store.',
  },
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

function P({ children }: { children: React.ReactNode }) {
  return <p className="text-[14px] leading-[1.7] text-muted mb-4">{children}</p>;
}

function H3({ children }: { children: React.ReactNode }) {
  return <h3 className="text-[15px] font-medium text-ink mb-2.5 mt-7 first:mt-0">{children}</h3>;
}

function Bullets({ items }: { items: React.ReactNode[] }) {
  return (
    <ul className="mb-5 space-y-1.5">
      {items.map((item, i) => (
        <li key={i} className="flex gap-2.5 text-[13.5px] text-muted leading-relaxed">
          <span className="mt-[7px] w-1 h-1 rounded-full bg-faint shrink-0" />
          <span className="min-w-0">{item}</span>
        </li>
      ))}
    </ul>
  );
}

function Note({ children }: { children: React.ReactNode }) {
  return (
    <div className="ds-card p-4 bg-subtle flex gap-3">
      <ShieldCheck className="w-4 h-4 text-muted shrink-0 mt-0.5" />
      <p className="text-[13px] text-muted leading-relaxed">{children}</p>
    </div>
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

function NodeCard({ node }: { node: NodeDoc }) {
  return (
    <div className="ds-card overflow-hidden">
      <div className="px-4 py-3 border-b border-line bg-subtle">
        <p className="text-[13.5px] font-medium text-ink">{node.name}</p>
        <p className="text-[12.5px] text-muted leading-relaxed mt-1">{node.desc}</p>
      </div>
      <div className="divide-y divide-line">
        {node.fields.map((field) => (
          <div key={field.name} className="flex flex-col sm:flex-row gap-0.5 sm:gap-4 px-4 py-2.5">
            <span className="sm:w-[190px] shrink-0 font-mono text-[11.5px] text-ink">
              {field.name}
            </span>
            <span className="text-[12.5px] text-muted leading-relaxed">{field.desc}</span>
          </div>
        ))}
      </div>
      {node.tip && (
        <div className="px-4 py-3 border-t border-line bg-panel">
          <p className="text-[12.5px] text-muted leading-relaxed">
            <span className="font-medium text-ink">Tip. </span>
            {node.tip}
          </p>
        </div>
      )}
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
  onOpenSimulator,
  onOpenAuthModal,
}: {
  onNavigateHome?: () => void;
  onOpenSimulator?: (templateId?: string) => void;
  onOpenAuthModal?: (mode?: 'signin' | 'signup') => void;
  onOpenSimulationsManager?: () => void;
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeSection, setActiveSection] = useState('getting-started');

  const SECTIONS: DocSection[] = useMemo(
    () => [
      {
        id: 'getting-started',
        title: 'Getting started',
        sub: 'What Janut does, what a model is, and how to run one in a few clicks.',
        keywords: [
          'intro', 'what is', 'canvas', 'model', 'scene', 'run', 'start', 'guide', 'account',
          'library', 'template', 'example', 'sign in',
        ],
        body: (
          <>
            <P>
              Janut is a flowchart simulator. You draw a process as boxes and arrows, give
              each box a little behaviour, and Janut runs the flow step by step. A token
              starts at the first box and moves along the arrows. You can watch it stop at a
              test, split into two, loop back, or wait for a parallel branch.
            </P>
            <P>
              People use it to check a rule before they write code, to show a process to a
              team, and to teach how money, stock, or work moves through a system.
            </P>

            <H3>The words this guide uses</H3>
            <RowList
              items={[
                {
                  term: 'Scene',
                  title: 'One model',
                  desc: 'A scene is one finished model. It holds a title, a subtitle, a short description, a category, a list of nodes, and a list of edges. The JSON file is a scene.',
                },
                {
                  term: 'Node',
                  title: 'One box',
                  desc: 'A node is one step: a start, a process, a decision, a loop, a store, and so on. Each node type has its own fields.',
                },
                {
                  term: 'Edge',
                  title: 'One arrow',
                  desc: 'An edge joins two nodes. An edge can carry a label, a condition, or a default flag.',
                },
                {
                  term: 'Token',
                  title: 'The thing that moves',
                  desc: 'The token carries an amount and a label. Each step it moves one node, and that node can change the token or the state.',
                },
                {
                  term: 'State',
                  title: 'The numbers that stay',
                  desc: 'State lives in data stores. A store keeps a balance across steps, so you can add to it and read it later.',
                },
                {
                  term: 'Step',
                  title: 'One tick of the run',
                  desc: 'One step moves the token through one node. The execution trace lists every step, the branch taken, and each change.',
                },
              ]}
            />

            <H3>Your first run</H3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-5">
              {[
                {
                  n: '1',
                  title: 'Open the simulator',
                  desc: 'From the home screen choose an example, or start from a blank canvas. A shared model opens from its link.',
                },
                {
                  n: '2',
                  title: 'Read the canvas',
                  desc: 'Each box is a node. The arrows are edges. One token travels the graph at a time.',
                },
                {
                  n: '3',
                  title: 'Press play',
                  desc: 'The token advances one node at a time. The panels show balances, checks, and the trace as the run goes.',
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

            <H3>Ready-made examples</H3>
            <P>
              Each example is a real scene that you can open, run, and change. Open one to
              learn faster than you can from text.
            </P>
            <div className="ds-card divide-y divide-line overflow-hidden mb-5">
              {templateDocs.map((template) => (
                <button
                  key={template.id}
                  type="button"
                  onClick={() => onOpenSimulator?.(template.id)}
                  className="w-full text-left px-4 py-3 hover:bg-subtle transition-colors"
                >
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-[13.5px] font-medium text-ink">{template.title}</p>
                    <ArrowRight className="w-3.5 h-3.5 text-faint shrink-0" />
                  </div>
                  <p className="text-[12.5px] text-muted leading-relaxed mt-0.5">{template.shows}</p>
                </button>
              ))}
            </div>

            <H3>Where your work is saved</H3>
            <Bullets
              items={[
                'When you are signed in, each scene is saved to your account. You can open it from any device.',
                'When you are signed out, your scenes stay in this browser only. A new browser or a cleared cache loses them.',
                'Signed-in work also appears in your library. Open the library from the simulator header.',
                'Import a JSON file to bring a scene from another device or another person.',
              ]}
            />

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
        id: 'workspace',
        title: 'Workspace guide',
        sub: 'The palette, the canvas, the inspector, the playback deck, and the panels.',
        keywords: [
          'canvas', 'inspector', 'palette', 'playback', 'trace', 'speed', 'step', 'reset',
          'workspace', 'panel', 'zoom', 'drag', 'connect', 'shortcut', 'keyboard', 'undo',
        ],
        body: (
          <>
            <P>
              The workspace has five parts. The palette is on the left. The canvas is in the
              middle. The inspector is on the right. The playback deck sits under the canvas.
              The panels show state, checks, and the trace.
            </P>
            <RowList
              items={[
                {
                  term: 'Palette',
                  title: 'Add nodes',
                  desc: 'Drag a node type onto the canvas, or click it to add the node near the center.',
                },
                {
                  term: 'Canvas',
                  title: 'Place and connect nodes',
                  desc: 'Drag a node to move it. Drag from an out port to an in port to make an edge. Click a node or an edge to show its fields in the inspector. Press Escape to drop the current selection.',
                },
                {
                  term: 'Inspector',
                  title: 'Edit the selection',
                  desc: 'Change amounts, conditions, labels, split shares, declared variables, and state updates here. Fields accept an expression, not only a number.',
                },
                {
                  term: 'Playback deck',
                  title: 'Control the run',
                  desc: 'Play, pause, step forward, step back, reset, change the speed, and record. The deck also shows the current step and any error.',
                },
                {
                  term: 'Panels',
                  title: 'See what happened',
                  desc: 'The invariants panel shows checks. The state panel shows store balances. The trace shows each step, the branch taken, and every change.',
                },
              ]}
            />

            <H3>Keyboard shortcuts</H3>
            <div className="ds-card divide-y divide-line overflow-hidden mb-5">
              {[
                { keys: 'Space', desc: 'Play or pause the run.' },
                { keys: '→', desc: 'Step forward one node.' },
                { keys: '←', desc: 'Step back one node.' },
                { keys: 'Ctrl / Cmd + Z', desc: 'Undo the last change to the canvas.' },
                { keys: 'Ctrl / Cmd + Shift + Z', desc: 'Redo the change. Ctrl / Cmd + Y also works.' },
                { keys: 'Esc', desc: 'Clear the selection, or cancel a connection you are drawing.' },
                { keys: 'Enter / Esc', desc: 'In the title editor: Enter saves the new title, Esc cancels it.' },
              ].map((row, i) => (
                <div key={row.keys} className={`flex gap-4 px-4 py-2.5`}>
                  <span className="font-mono text-[11.5px] text-ink w-[190px] shrink-0">
                    {row.keys}
                  </span>
                  <span className="text-[12.5px] text-muted leading-relaxed">{row.desc}</span>
                </div>
              ))}
            </div>
            <Note>
              Shortcuts are off while your cursor is in a text field. Type in the field, then
              click the canvas to use the keys again.
            </Note>

            <H3>Run speed</H3>
            <P>
              The deck has four speeds: 0.5x, 1x, 2x, and 4x. A slow speed helps you explain a
              model to someone. A fast speed helps you reach a later step. The speed does not
              change the result, only how fast the token moves.
            </P>

            <H3>Header actions</H3>
            <RowList
              items={[
                {
                  term: 'Model list',
                  title: 'Switch scenes',
                  desc: 'The list in the header shows your scenes. Pick one to load it on the canvas.',
                },
                {
                  term: 'Pencil',
                  title: 'Rename this scene',
                  desc: 'Type a new title and press Enter, or use the check button. Esc or the X button cancels. The new title is saved at once.',
                },
                {
                  term: 'Reset',
                  title: 'Go back to step zero',
                  desc: 'Reset clears the run and the state, and keeps your nodes and edges.',
                },
                {
                  term: 'Share',
                  title: 'Get a link',
                  desc: 'Copy a link to the current scene. Other people open it and can run it but not change it.',
                },
                {
                  term: 'JSON',
                  title: 'Import or export',
                  desc: 'Download the scene as a file, or load a file in. See the JSON section.',
                },
                {
                  term: 'AI',
                  title: 'Draft a scene from text',
                  desc: 'Describe the process in words, copy the prompt, paste the JSON answer back. Janut loads the result on the canvas.',
                },
                {
                  term: 'Record',
                  title: 'Save the run as a video',
                  desc: 'Record the canvas until you stop, then save a 1080p clip. See the recording section.',
                },
              ]}
            />
          </>
        ),
      },
      {
        id: 'components',
        title: 'Components',
        sub: 'Every box is a node. Every arrow is an edge. Here is every field each one has.',
        keywords: [
          'start', 'end', 'process', 'decision', 'loop', 'fork', 'join', 'input', 'output',
          'data store', 'actor', 'edge', 'palette', 'port', 'node', 'field', 'http', 'api',
          'resourcetype', 'storagetype', 'ruletype',
        ],
        body: (
          <>
            <P>
              Add nodes from the palette. Drag from an out port to an in port to connect two
              nodes. Click a node to open its fields in the inspector. The cards below list
              the fields of each node and what they do.
            </P>
            <div className="space-y-3 mb-7">
              {nodeDocs.map((node) => (
                <NodeCard key={node.name} node={node} />
              ))}
            </div>

            <H3>Edges</H3>
            <RowList items={edgeDocs.map((e) => ({ term: e.name, desc: e.desc }))} />
          </>
        ),
      },
      {
        id: 'variables',
        title: 'Variables and units',
        sub: 'Name a value once, then read it in any later step.',
        keywords: [
          'variable', 'declared', 'declare', 'unit', 'currency', 'template', 'payload',
          'initial value', 'number', 'text', 'boolean', 'placeholder',
        ],
        body: (
          <>
            <P>
              An input node can declare variables. A declaration has a name, a type, and a
              start value. Later nodes read the variable by name, so you do not repeat a
              number on every box.
            </P>
            <CodeBlock
              label="A declared variable"
              code={`name:         paymentAmount
type:         number
initialValue: 200`}
            />
            <div className="mt-4">
              <P>
                Types are number, text, and boolean. A number works in math. Text works in
                labels and in templates. A boolean works in a condition.
              </P>
            </div>

            <H3>Amounts and units</H3>
            <Bullets
              items={[
                'A node can pass an amount with the token. Set a fixed amount, or a formula.',
                'Set a unit label such as $, pts, or kg so the screen shows what the number means.',
                'A data store adds the incoming amount to its balance.',
                'Janut does not convert units. A model that mixes dollars and cents must convert them in a formula.',
              ]}
            />

            <H3>Text templates</H3>
            <P>
              Output nodes can build a sentence from values. Put a name or an expression
              between double braces, and Janut fills it in when the node runs.
            </P>
            <CodeBlock
              label="Output template"
              code={`Transferred \${{transferAmount}} (Alice \${{alice_account.balance}}, Bob \${{bob_account.balance}})`}
            />

            <H3>Names to avoid</H3>
            <Bullets
              items={[
                'Do not use a name twice. The second declaration replaces the first value.',
                'Do not start a name with a number, and do not use a space in a name.',
                'Do not name a variable amount or label. Those names belong to the token.',
                'Read a store field as store_id.field, for example fee_vault.balance.',
              ]}
            />
          </>
        ),
      },
      {
        id: 'decisions',
        title: 'Decisions and splits',
        sub: 'Four ways to send the token down a branch.',
        keywords: [
          'decision', 'branch', 'split', 'percentage', 'threshold', 'multi way', 'condition',
          'true', 'false', 'binary', 'and', 'or', 'brackets', 'default edge',
        ],
        body: (
          <>
            <P>
              A decision node reads its rule type, tests the data, and picks one out edge.
              Only one edge at a time is taken. A fork is different: it sends the token down
              every out edge.
            </P>

            <H3>Binary branch</H3>
            <P>
              One test with two results. A true test takes the true edge. A false test takes
              the false edge.
            </P>
            <CodeBlock label="Binary condition" code={`stock.balance < 50`} />

            <H3>Percentage split</H3>
            <P>
              The token splits into two amounts, branch A and branch B. The two shares should
              add up to 100. A 10 / 90 split of 200 sends 20 one way and 180 the other way.
            </P>
            <CodeBlock
              label="Percentage split fields"
              code={`splitPercentageA: 10
splitPercentageB: 90
branchALabel:      Fee
branchBLabel:      Net`}
            />

            <H3>Threshold</H3>
            <P>
              Compare one variable, store field, or formula against one value. Use it when the
              rule is a simple limit.
            </P>
            <CodeBlock
              label="Threshold fields"
              code={`thresholdVariable: stock.balance
thresholdOperator: <=
thresholdValue:    50`}
            />

            <H3>Multi-way</H3>
            <P>
              More than two out edges. Janut tests each edge in order and takes the first one
              that is true. Mark one edge as the default so the token always has a route.
            </P>
            <Bullets
              items={[
                'A multi-way edge can have its own condition. An edge with no condition and no default flag is a straight route.',
                'If no edge matches and no edge is the default, the token stops at the decision. The trace says so.',
                'Keep the default edge last in the list so readers can follow the order.',
              ]}
            />

            <H3>Many clauses in one test</H3>
            <P>
              The clause builder joins several small tests with AND and OR. You can also add
              brackets to control the order. Janut reads brackets first, then AND, then OR.
            </P>
            <CodeBlock
              label="Two clauses with brackets"
              code={`( creditScore >= 680 && debtRatio <= 0.4 )
|| hasGuarantor`}
            />
            <Note>
              Write the whole test in one expression field when the rule is short. Use the
              clause builder when you want to read the rule on screen, clause by clause.
            </Note>
          </>
        ),
      },
      {
        id: 'loops-parallel',
        title: 'Loops and parallel branches',
        sub: 'Repeat a step, or run two branches at the same time.',
        keywords: [
          'loop', 'repeat', 'iteration', 'max iterations', 'fork', 'join', 'parallel',
          'threads', 'continue', 'exit', 'loop back', 'concurrency',
        ],
        body: (
          <>
            <H3>Loops</H3>
            <P>
              A loop sends the token back to an earlier node until the loop condition turns
              false, or until the max iterations is reached. The loop keeps a count in its loop
              variable.
            </P>
            <CodeBlock
              label="Loop fields"
              code={`loopVariable:    month
loopCondition:   iteration < 3
maxIterations:   3
continueBranchLabel: Next month
exitBranchLabel:     Done`}
            />
            <Bullets
              items={[
                'The run stops the loop at maxIterations, even when the condition is still true. This prevents an endless run.',
                'Mark the edge that goes back as a loop-back edge, so the canvas shows the return path as a loop.',
                'A loop variable can also be an expression. For example, a months value from an input node.',
              ]}
            />
            <Note>
              A loop with no exit, or with a condition that can never be false, is a model
              error. Janut reports it in the checks panel.
            </Note>

            <H3>Fork and join</H3>
            <P>
              A fork copies the token to two or more branches. Both branches move one node per
              step, so the canvas shows two tokens at the same time. A join waits for every
              branch, then brings them back into one token.
            </P>
            <Bullets
              items={[
                'Set threadsCount on the fork to the number of branches you want.',
                'A join waits for every incoming edge. Connect each branch to the join, or the join waits forever.',
                'Each branch gets its own copy of the token, with the same amount.',
                'A store on a branch receives that copy, so parallel branches do not block each other.',
                'The join adds the amounts of its branches back into one token, and keeps the variables of every branch.',
              ]}
            />
            <CodeBlock
              label="Bank transfer shape"
              code={`Start → Fork (2 threads)
          ├── Debit Alice -$250 → Alice account
          └── Credit Bob +$250  → Bob account
        → Join (2 threads) → End`}
            />
            <Note>
              The token moves on both branches in the same step. The step counter goes up once,
              not twice.
            </Note>
          </>
        ),
      },
      {
        id: 'expressions',
        title: 'Expressions',
        sub: 'A small, safe language for amounts, labels, and state updates.',
        keywords: [
          'expression', 'amount', 'label', 'iteration', 'balance', 'operator', 'function',
          'update', 'math', 'parser', 'condition', 'syntax', 'error',
        ],
        body: (
          <>
            <P>
              Several fields accept an expression instead of a fixed number: an amount, a
              condition, a split share, a threshold, a state update, or an invariant. The
              expression language is a small, safe parser. It understands math, comparisons,
              logic, and a few built-in functions. It cannot run code.
            </P>

            <H3>Names</H3>
            <P>
              Use a name to read its value. You can read the token, the loop iteration, a
              declared variable, and any store field.
            </P>
            <CodeBlock
              label="Reading values"
              code={`amount            // current token amount
label             // current token label
iteration         // current loop iteration
paymentAmount     // a declared variable
stock.balance     // field balance of node "stock"
tax_reserve.balance`}
            />
            <P>
              A node id can contain hyphens. Subtraction must have a space on both sides:{' '}
              <Inline>a - b</Inline>, not <Inline>a-b</Inline>. A hyphen inside a name, as in{' '}
              <Inline>fee-vault.balance</Inline>, is read as part of the name.
            </P>

            <H3>Operators</H3>
            <div className="ds-card p-4 bg-panel grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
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
                <p className="text-[12px] font-mono text-faint mb-1">Brackets and unary minus</p>
                <p className="font-mono text-[13px] text-ink">( ) -amount</p>
              </div>
            </div>
            <P>
              Compare operators and logic operators need spaces around them. Multiplication
              and division do not.
            </P>
            <P>
              Order of work: brackets first, then multiply and divide, then add and subtract,
              then comparisons, then AND, then OR.
            </P>

            <H3>Functions</H3>
            <div className="ds-card overflow-hidden mb-5">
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

            <H3>Examples</H3>
            <CodeBlock
              label="Conditions, amounts, and guards"
              code={`// Restock test on the inventory example
stock.balance < 50

// 5% fee on a payment
amount * 0.05

// Never go below zero
max(0, balance - fee)

// Round a tax share to whole cents
round(amount * 0.075 * 100) / 100`}
            />

            <H3>State updates</H3>
            <P>
              A state update sets a target to the value of an expression. A target is a store
              balance or a field on another store. Janut works out the expression when the node
              runs, using the state at that moment.
            </P>
            <CodeBlock
              label="State update pair"
              code={`target:     fee_vault.balance
expression: amount * 0.05`}
            />
            <Note>
              Two updates in one node run in the order they are listed. The second one already
              sees the result of the first.
            </Note>

            <H3>When an expression fails</H3>
            <P>
              If an expression does not parse, or cannot be worked out, Janut records a note on
              the node. The run does not crash. The common causes are a missing space around a
              compare operator, a name that does not exist, and a store field that is empty.
            </P>
          </>
        ),
      },
      {
        id: 'checks',
        title: 'Checks and invariants',
        sub: 'Rules that should stay true while the model runs.',
        keywords: [
          'invariant', 'post-condition', 'pre-condition', 'check', 'assert', 'warning',
          'model check', 'state boundary', 'balance', 'guard', 'note',
        ],
        body: (
          <>
            <P>
              Invariants are statements you expect to stay true. Pre-conditions are checked
              before a step. Post-conditions are checked after. Boundaries describe the state
              you expect the model to stay inside.
            </P>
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
                  title: 'Checked at every step',
                  desc: 'Add an invariant in the invariants panel. It is an expression. Janut marks it as passing or failing as the token moves. The panel shows how many pass.',
                },
                {
                  term: 'Model checks',
                  title: 'Warnings on the model itself',
                  desc: 'The checks panel lists problems in the current scene. Each warning jumps to the node or edge it describes. Common checks: a node with no out edge, a loop with no exit, an expression that cannot parse, and a store with no balance field.',
                },
              ]}
            />

            <H3>Invariant examples</H3>
            <CodeBlock
              label="From the preset examples"
              code={`deposit_vault.balance >= 0 && balance_vault.balance >= 0
sales_ledger.balance <= 200
tax_reserve.balance <= 1000
net_pay.balance >= 0`}
            />

            <H3>How to use them</H3>
            <Bullets
              items={[
                'Start with one rule that matters most, for example no balance goes below zero.',
                'Run the model and watch the checks panel. A failing rule points to the step that broke it.',
                'Add a post-condition on the end node to state the result you expect.',
                'A model with no invariants still runs. Checks are for you, not for the engine.',
              ]}
            />

            <H3>Colours on the canvas</H3>
            <Bullets
              items={[
                'A node with an error stays red at the end of a run, so you can find it again.',
                'The orange highlight marks the node that just ran. It clears on reset.',
                'A failing invariant shows in red in the invariants panel.',
              ]}
            />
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
            <P>
              Start from a blank canvas and build a small model. It takes a payment, splits it
              into a fee and a net amount, and stores each side.
            </P>

            <div className="ds-card overflow-hidden mb-6">
              {[
                {
                  n: 'Step 1',
                  title: 'Add the start node',
                  desc: 'Drag a Start / End node onto the canvas. Choose start. The token begins here.',
                },
                {
                  n: 'Step 2',
                  title: 'Add an input node',
                  desc: 'Add an Input node and connect it from the start. Set the value amount to 200. Give the input node a store to report to, and name it payment.',
                },
                {
                  n: 'Step 3',
                  title: 'Add a decision',
                  desc: 'Add a Decision node and connect it from the input. Set the rule type to percentage split. Set branch A to 10 and branch B to 90. Name the edges Fee and Net.',
                },
                {
                  n: 'Step 4',
                  title: 'Add two stores',
                  desc: 'Add two Data store nodes. Name one fee_vault and the other net_vault. Set both balances to 0. Connect branch A to fee_vault and branch B to net_vault.',
                },
                {
                  n: 'Step 5',
                  title: 'Add an end node',
                  desc: 'Add an End node. Connect both stores to it. Add a post-condition such as fee_vault.balance + net_vault.balance == 200.',
                },
                {
                  n: 'Step 6',
                  title: 'Add an invariant and run',
                  desc: 'Open the invariants panel and add fee_vault.balance >= 0. Press Space to play, or use the step button to move one node at a time.',
                },
                {
                  n: 'Step 7',
                  title: 'Rename and save',
                  desc: 'Use the pencil in the header to give the scene a clear title. The scene saves to your account when you are signed in.',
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
              vault and 180 to the net vault. Open the invariants panel to see the balances,
              and open the trace to see each step.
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
        id: 'json',
        title: 'JSON format',
        sub: 'Export a scene, import it back, and read or write the file by hand.',
        keywords: [
          'json', 'import', 'export', 'file', 'schema', 'format', 'validate', 'error',
          'backup', 'download', 'upload',
        ],
        body: (
          <>
            <P>
              A scene is a JSON object. Export it from the header to get a file. Import the
              file to load the scene on the canvas. The same file opens on any device.
            </P>

            <H3>What import does</H3>
            <Bullets
              items={[
                'Janut checks the file first. A broken file shows a clear error and does not load.',
                'A good file becomes a new copy that belongs to you. The title in the file becomes the scene title.',
                'The copy has a new id, so it never overwrites another scene, and it is saved to your library.',
                'You can then rename it, edit it, and share it like any other scene.',
              ]}
            />

            <H3>Required fields</H3>
            <RowList
              items={[
                { term: 'id', title: 'Text', desc: 'A name for the scene. Any text with no spaces is fine in a file you write by hand.' },
                { term: 'title', title: 'Text', desc: 'The name you see in the header and in the library.' },
                { term: 'subtitle', title: 'Text', desc: 'One short line under the title.' },
                { term: 'description', title: 'Text', desc: 'A sentence or two about what the scene shows.' },
                { term: 'category', title: 'Text', desc: 'A group name, for example Custom or Finance.' },
                { term: 'flowchartType', title: 'Text', desc: 'process, swimlane, dfd, or system.' },
                { term: 'nodes', title: 'List', desc: 'Every box in the scene.' },
                { term: 'edges', title: 'List', desc: 'Every arrow in the scene.' },
              ]}
            />

            <H3>Node fields</H3>
            <P>
              Each node needs an id that no other node uses, a type, a title, and a position
              with x and y numbers. A start or end node also needs a subType. A decision also
              needs a ruleType. The rest of the fields depend on the node type.
            </P>

            <H3>Edge fields</H3>
            <P>
              Each edge needs an id, a source node and port, and a target node and port. Label,
              condition, default flag, and loop-back flag are optional.
            </P>

            <H3>A small complete scene</H3>
            <CodeBlock
              label="payment-split.json"
              code={`{
  "id": "payment-split",
  "title": "Payment split",
  "subtitle": "10% fee, 90% net",
  "description": "A payment enters and splits into a fee and a net store.",
  "category": "Custom",
  "flowchartType": "process",
  "nodes": [
    {
      "id": "start",
      "type": "start_end",
      "subType": "start",
      "title": "Start: payment received",
      "position": { "x": 40, "y": 140 }
    },
    {
      "id": "split",
      "type": "decision",
      "ruleType": "percentage_split",
      "splitPercentageA": 10,
      "splitPercentageB": 90,
      "title": "Split 10% fee / 90% net",
      "position": { "x": 320, "y": 140 }
    },
    {
      "id": "fee_vault",
      "type": "data_store",
      "storageType": "in_memory",
      "title": "Fee vault",
      "state": { "balance": 0, "currency": "$" },
      "position": { "x": 620, "y": 40 }
    },
    {
      "id": "end",
      "type": "start_end",
      "subType": "end",
      "title": "End: settled",
      "position": { "x": 900, "y": 140 }
    }
  ],
  "edges": [
    {
      "id": "e1",
      "sourceNodeId": "start",
      "sourcePort": "out",
      "targetNodeId": "split",
      "targetPort": "in",
      "label": "flow"
    }
  ]
}`}
            />

            <H3>Common import errors</H3>
            <Bullets
              items={[
                '"title" must be a non-empty string. The file has no title, or the title is empty.',
                '"flowchartType" must be "process", "swimlane", "dfd", or "system". Fix the spelling.',
                'Duplicate node id. Two nodes have the same id. Give each one its own id.',
                'nodes[3].position must have numeric x and y. A position is missing, or holds text.',
                'The JSON must be an object. The file holds a list, or plain text, instead of an object.',
              ]}
            />
            <Note>
              Export a working scene, open the file in a text editor, and use it as a model.
              That is the fastest way to learn the format.
            </Note>
          </>
        ),
      },
      {
        id: 'sharing-export',
        title: 'Sharing and export',
        sub: 'Share a model by link, or export it as JSON.',
        keywords: ['link', 'json', 'share', 'download', 'import', 'export', 'file', 'clipboard'],
        body: (
          <>
            <P>
              You can share a model with a link, or export it as a JSON file. A link is best
              for people who want to run the model. A file is best for a backup or for another
              tool.
            </P>
            <RowList
              items={[
                {
                  term: 'Share link',
                  title: 'Send a model to someone',
                  desc: 'Copy the model link and send it. The link opens the model with the same nodes and edges. The person can run it and record it.',
                },
                {
                  term: 'Public flag',
                  title: 'Who the link works for',
                  desc: 'A link works for the scene it names. The person who opens it gets a read-only view.',
                },
                {
                  term: 'Export JSON',
                  title: 'Save a copy',
                  desc: 'Download the model as a JSON file. Use it for a backup, or to move a model between devices.',
                },
                {
                  term: 'Import JSON',
                  title: 'Load a saved file',
                  desc: 'Upload a JSON file to load a model as a new copy in your library. The canvas then shows the copy.',
                },
              ]}
            />
            <Note>
              A shared link shows the scene as it is now. If the owner changes the scene, the
              link shows the new version.
            </Note>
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
            <P>
              Every model has an owner. A shared model is read-only for other people until they
              fork it. Sign in to see your own models and the models shared with you.
            </P>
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
                  desc: 'The owner can change the model, rename it, share it, and delete it. The header shows an editing badge.',
                },
                {
                  term: 'Fork',
                  title: 'Make your own copy',
                  desc: 'Fork a shared model into your own library. The copy is yours to edit. The original does not change.',
                },
                {
                  term: 'Guest',
                  title: 'Try without an account',
                  desc: 'A guest can open an example and run it. A guest cannot save a scene to an account. Work stays in the browser.',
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
        keywords: ['video', 'record', 'webm', '1080p', 'capture', 'clip', 'save', 'mp4'],
        body: (
          <>
            <P>
              The playback deck can record a run as a short video clip in 1080p. Start a
              recording before you press play, and stop it when the run is done.
            </P>
            <P>
              Janut saves the clip in the browser. Play it back to check the animation, or
              share the file with your model.
            </P>
            <Bullets
              items={[
                'Set the speed to 1x before you press play, so the clip reads well.',
                'Reset the run first. The clip then starts at step zero with clean state.',
                'Record only the part you need. A short clip is easier to share and to watch.',
              ]}
            />
            <div className="ds-card p-4 bg-subtle flex gap-3">
              <Play className="w-4 h-4 text-muted shrink-0 mt-0.5" />
              <p className="text-[13px] text-muted leading-relaxed">
                Keep the browser tab in front while you record. A hidden tab can drop frames.
              </p>
            </div>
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
                  a: 'When you are signed in, models are saved to your account in our database, so you can open them from any device. When you are signed out, models stay in this browser local storage only.',
                },
                {
                  q: 'How do I rename a model?',
                  a: 'Use the pencil button in the simulator header. Type the new title and press Enter. You can also rename from your library.',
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
                {
                  q: 'Can I undo a change?',
                  a: 'Yes. Press Ctrl or Cmd + Z to undo, and Ctrl or Cmd + Shift + Z to redo. Undo covers changes to nodes and edges.',
                },
                {
                  q: 'Why do two branches show at the same time?',
                  a: 'A fork opened two branches. Both branches move one node per step. A join brings them back into one token.',
                },
                {
                  q: 'Does a run cost anything?',
                  a: 'No. A run works in your browser. An HTTP request node sends a real call only when you turn its mock answer off.',
                },
                {
                  q: 'Can I use my own process?',
                  a: 'Yes. Write it from a blank canvas, import a JSON file, or describe it to the AI tool and paste the JSON answer back.',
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
      {/* Shared site header */}
      <SiteHeader active="docs" onOpenAuthModal={onOpenAuthModal} />

      {/* Docs section nav and search */}
      <div className="border-b border-line bg-subtle">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 py-2.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <nav className="flex flex-wrap items-center gap-x-5 gap-y-1 text-[13px] text-muted">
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
            <button onClick={() => handleJump('json')} className="hover:text-ink transition-colors">
              JSON
            </button>
            <button onClick={() => handleJump('faq')} className="hover:text-ink transition-colors">
              FAQ
            </button>
          </nav>

          <div className="flex items-center gap-2">
            <div className="flex items-center relative flex-1 sm:flex-initial sm:w-56">
              <Search className="w-3.5 h-3.5 text-faint absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                placeholder="Search the guide"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="ds-input h-8 pl-8 text-[12px]"
              />
            </div>
            <button
              onClick={() => onOpenSimulator?.()}
              className="ds-btn ds-btn-primary ds-btn-sm shrink-0"
            >
              <span>Open simulator</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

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
            Everything you need to build, run, check, and share a flowchart model. Start with
            the basics, then look up a node type, an expression, or the JSON format when you
            need it.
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
                <Link
                  href="/contact"
                  className="mt-2 inline-flex items-center gap-1 text-[12px] text-ink hover:underline"
                >
                  <span>Ask a question</span>
                  <ArrowRight className="w-3 h-3" />
                </Link>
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
                  Try “decision”, “loop”, “invariant”, “JSON”, “variable”, or “share”.
                </p>
                <button onClick={() => setSearchQuery('')} className="ds-btn ds-btn-sm">
                  Clear search
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      <SiteFooter />
    </div>
  );
}
