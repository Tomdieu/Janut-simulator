// Long-form SEO landing pages, use-case pages, and guides.
// Each page is distinct content mapped to a specific search intent, rendered by
// SeoContentPage.tsx and registered in seoPages.ts for metadata, JSON-LD, and sitemap.

export type ContentNavSection = 'workflow' | 'process' | 'logic' | 'learn' | 'use-cases';

export interface ContentCard {
  title: string;
  href: string;
  description: string;
  eyebrow?: string;
}

export interface ContentStep {
  title: string;
  detail: string;
}

export interface ContentSection {
  heading: string;
  paragraphs?: string[];
  bullets?: string[];
  steps?: ContentStep[];
  exampleTitle?: string;
  example?: string[];
  note?: string;
}

export interface ContentFaq {
  question: string;
  answer: string;
}

export interface ContentPage {
  path: string;
  kind: 'landing' | 'article' | 'hub';
  nav: ContentNavSection;
  eyebrow: string;
  h1: string;
  intro: string;
  quickAnswer: string;
  templateId?: string;
  templateLabel?: string;
  sections: ContentSection[];
  cardsHeading?: string;
  cards?: ContentCard[];
  faq?: ContentFaq[];
  relatedHeading?: string;
  related?: ContentCard[];
  ctaTitle: string;
  ctaBody: string;
  ctaNote?: string;
}

const PILLAR_LINKS: ContentCard[] = [
  {
    eyebrow: 'Workflow simulation',
    title: 'Workflow simulation tool',
    href: '/workflow-simulation',
    description:
      'How to model, run, and test workflows with a visual canvas and step-by-step execution.',
  },
  {
    eyebrow: 'Process simulation',
    title: 'Process simulation software',
    href: '/process-simulation',
    description:
      'Business process modeling, process flow simulation, and visualization for analysts and teams.',
  },
  {
    eyebrow: 'System logic',
    title: 'System logic modeling',
    href: '/system-logic-modeling',
    description:
      'Model system behavior, test process logic, and validate rules before implementation.',
  },
];

const LEARN_LINKS: ContentCard[] = [
  {
    eyebrow: 'Guide',
    title: 'What is workflow simulation?',
    href: '/learn/what-is-workflow-simulation',
    description:
      'A clear definition, the core building blocks, and how simulation differs from a diagram.',
  },
  {
    eyebrow: 'Guide',
    title: 'Workflow modeling vs. static flowcharts',
    href: '/learn/workflow-modeling-vs-flowcharts',
    description:
      'What changes when a diagram can execute rules, hold state, and check invariants.',
  },
  {
    eyebrow: 'Guide',
    title: 'Simulate a business process step by step',
    href: '/learn/simulate-business-process-step-by-step',
    description:
      'A seven-step method for turning a process map into a runnable, testable model.',
  },
];

export const CONTENT_PAGES: Record<string, ContentPage> = {
  // ---------------------------------------------------------------------------
  // Pillar: workflow simulation
  // ---------------------------------------------------------------------------
  '/workflow-simulation': {
    path: '/workflow-simulation',
    kind: 'landing',
    nav: 'workflow',
    eyebrow: 'Workflow simulation',
    h1: 'Workflow simulation for processes you need to understand',
    intro:
      'A workflow simulation tool lets you test how work moves through a process before you automate it, document it, or ship it. Janut Simulator combines a visual workflow canvas with a step-by-step execution engine, so every token, branch, variable, and invariant is visible.',
    quickAnswer:
      'Janut Simulator is a visual workflow simulation tool. You model a workflow as a flowchart, run it step by step, and watch tokens, variables, branches, loops, and invariants change at every step.',
    templateId: 'bank-transfer-parallel',
    templateLabel: 'Try the bank transfer workflow',
    sections: [
      {
        heading: 'What is workflow simulation?',
        paragraphs: [
          'Workflow simulation means running a model of a process and observing how work, data, and state move through it. Instead of reading a diagram and guessing what happens at each handoff, you execute the model and inspect the result of each step.',
          'Janut Simulator is built for this kind of visual, deterministic workflow simulation. You place actors, processes, decisions, loops, parallel paths, and data stores on a canvas, then press play. A token travels from node to node, and the state panels show what changed.',
        ],
        bullets: [
          'Visual workflow modeling with a drag-and-drop canvas',
          'Step-by-step execution with play, pause, and step controls',
          'Conditional branching, loops, and parallel fork/join paths',
          'Variables, data stores, and expression-based state updates',
          'Live invariants and start/end state checks on every step',
        ],
      },
      {
        heading: 'How a workflow model runs in Janut Simulator',
        steps: [
          {
            title: 'Model the workflow',
            detail:
              'Add nodes for actors, process steps, decisions, inputs, outputs, loops, parallel branches, and data stores. Connect them with edges that describe the path.',
          },
          {
            title: 'Define state and rules',
            detail:
              'Declare variables, give each process node assignments or value expressions, and set conditions on decision nodes. State changes are recorded at every step.',
          },
          {
            title: 'Run the workflow step by step',
            detail:
              'Press play or step forward one node at a time. Tokens move along edges while balances, variables, and branch decisions update in the panels.',
          },
          {
            title: 'Check behavior and share the run',
            detail:
              'Write invariants that must stay true, inspect the execution trace when a check fails, then share a link, fork the model, or record a 1080p video.',
          },
        ],
      },
      {
        heading: 'What makes it different from a static flowchart?',
        paragraphs: [
          'A static flowchart shows the intended path. A workflow simulation tool shows what the path actually does with real values. When a decision splits on a balance threshold, you see which branch ran. When a loop repeats, you see the iteration count and the state after each pass. When two parallel branches join, you see both results arrive.',
          'Janut is not a general-purpose discrete-event simulation engine: it does not model a time-ordered event queue, stochastic service times, or statistical output analysis. It is a deterministic workflow and system logic simulator for visualizing rules, state, and branching behavior step by step.',
        ],
      },
      {
        heading: 'Who uses a visual workflow simulator?',
        bullets: [
          'Software developers testing process logic before implementation',
          'System architects and analysts mapping state changes and edge cases',
          'Business analysts explaining a process and its decision rules',
          'Students and educators demonstrating how a workflow behaves',
          'Technical trainers creating runnable examples instead of static slides',
        ],
      },
      {
        heading: 'Workflow simulation examples you can open',
        paragraphs: [
          'Every example below is a real Janut model that you can open, edit, and run in the browser. No account is required to explore examples in guest mode.',
        ],
        bullets: [
          'Bank transfer workflow with a funds check and parallel debit and credit',
          'E-commerce order fulfillment with split payment tracks and a join',
          'Inventory reorder workflow with a stock threshold and purchase order branch',
          'Subscription billing loop with a repeated monthly charge',
          'Refund triage swimlane with a multi-way decision',
        ],
      },
      {
        heading: 'How to get started',
        steps: [
          {
            title: 'Open an example or a blank canvas',
            detail:
              'Start from a ready-to-run workflow or open the static workspace and place your first node.',
          },
          {
            title: 'Rename the steps to match your process',
            detail:
              'Use plain language on each node so the model is readable to engineers, analysts, and stakeholders.',
          },
          {
            title: 'Add one decision and one invariant',
            detail:
              'A single branch plus a rule such as "balance >= 0" makes the simulation useful immediately.',
          },
          {
            title: 'Share the model or record the run',
            detail:
              'Copy a share link with an optional step bookmark, or export the run as a WebM video.',
          },
        ],
      },
    ],
    cardsHeading: 'Go deeper',
    cards: PILLAR_LINKS,
    faq: [
      {
        question: 'What is a workflow simulation tool?',
        answer:
          'A workflow simulation tool lets you model a process as a workflow and run it to observe behavior. Janut Simulator combines visual workflow modeling with step-by-step execution, state tracking, and live invariant checks.',
      },
      {
        question: 'Is Janut Simulator free to use?',
        answer:
          'Yes. Janut Simulator is free to use in the browser and needs no credit card. An account is optional for saving models and creating share links; guest work stays in browser storage.',
      },
      {
        question: 'Can I simulate conditional branches and loops?',
        answer:
          'Yes. Janut supports binary decisions, multi-way and threshold decisions, percentage splits, loops with iteration limits, and parallel fork/join paths.',
      },
      {
        question: 'Is Janut Simulator a discrete-event simulation engine?',
        answer:
          'No. Janut is a deterministic workflow and system logic simulator. It steps tokens through a model and updates state, but it does not include an event queue, stochastic timing, or statistical output analysis.',
      },
    ],
    related: LEARN_LINKS,
    ctaTitle: 'Open the workflow simulator',
    ctaBody:
      'Start with a ready-to-run workflow or open a blank canvas and model your own process step by step.',
    ctaNote: 'Free in the browser. No account needed to explore examples.',
  },

  // ---------------------------------------------------------------------------
  // Pillar: process simulation
  // ---------------------------------------------------------------------------
  '/process-simulation': {
    path: '/process-simulation',
    kind: 'landing',
    nav: 'process',
    eyebrow: 'Process simulation',
    h1: 'Process simulation software for visual, step-by-step analysis',
    intro:
      'Janut Simulator is process simulation software for teams that need to see how a business process behaves, not just how it looks on a slide. Map a process flow, add state and decision rules, run it step by step, and check the result at each stage.',
    quickAnswer:
      'Process simulation software runs a model of a business process so you can inspect how steps, decisions, and state changes interact. Janut Simulator is a free browser-based process flow simulator focused on visual process modeling and step-by-step execution with live invariants.',
    templateId: 'order-fulfillment-parallel',
    templateLabel: 'Open the order fulfillment process',
    sections: [
      {
        heading: 'What is process simulation?',
        paragraphs: [
          'Process simulation is the practice of building a model of a process and executing it to understand behavior. A process flow simulator turns a map of activities, decisions, and handoffs into something you can run and inspect.',
          'Janut focuses on the logic layer of process simulation. You can see which branch a decision takes, how a balance or stock level changes, where a loop ends, and whether an invariant still holds after each step. That makes it useful for process design, training, and early validation before automation.',
        ],
      },
      {
        heading: 'From process map to runnable process model',
        steps: [
          {
            title: 'Map the process flow',
            detail:
              'Place start and end nodes, process steps, inputs and outputs, and data stores on the canvas. Use swimlanes when different roles own different steps.',
          },
          {
            title: 'Add decision logic',
            detail:
              'Model approval thresholds, percentage splits, multi-way routing, and exception paths with decision nodes.',
          },
          {
            title: 'Track process state',
            detail:
              'Use variables and data stores for counts, balances, stock levels, SLA timers, or any value that changes as the process runs.',
          },
          {
            title: 'Run and inspect each step',
            detail:
              'Step through the process, read the execution trace, watch check results, and annotate the exact step where behavior diverges from expectations.',
          },
        ],
      },
      {
        heading: 'Business process modeling and visualization',
        paragraphs: [
          'Business process visualization is more useful when the diagram can answer questions. Janut gives each step a behavior and shows the live state beside the model. Analysts, operations teams, and engineers can look at the same canvas and discuss what actually happens.',
        ],
        bullets: [
          'Swimlane models for cross-functional processes and handoffs',
          'Data flow diagrams for inputs, outputs, and stores',
          'System flowcharts for technical process logic',
          'Standard process maps with branches, loops, and parallel paths',
          'Step bookmarks in share links so a reviewer can open the exact moment in question',
        ],
      },
      {
        heading: 'Process logic testing with invariants',
        paragraphs: [
          'A process can look correct and still break a rule. Janut lets you write invariants such as "stock never goes below zero" or "total money stays constant" and evaluates them at every step. If a branch violates a rule, the run shows where it happened.',
          'This makes process logic testing concrete. You can try a low stock value, an approval just below the threshold, or a failed payment and see the path the process takes.',
        ],
      },
      {
        heading: 'Business process simulation use cases',
        bullets: [
          'Approval workflows with thresholds and escalation paths',
          'Order fulfillment with parallel payment and packing tracks',
          'Inventory management with reorder points and stock checks',
          'Payment processing with balance checks and ledger posting',
          'Customer support triage with multi-way routing',
          'Subscription billing with monthly loops',
        ],
      },
      {
        heading: 'How to simulate a business process step by step',
        paragraphs: [
          'Start with one clear question, such as "Does the approval path reach the right reviewer?" Build only the steps needed to answer it, add one or two invariants, and expand the model after the first run. Our guide walks through the full method with an approval workflow example.',
        ],
      },
    ],
    cardsHeading: 'Related pages',
    cards: [
      {
        eyebrow: 'Guide',
        title: 'Simulate a business process step by step',
        href: '/learn/simulate-business-process-step-by-step',
        description:
          'A practical seven-step workflow for mapping, running, and validating a business process.',
      },
      {
        eyebrow: 'Use case',
        title: 'Order fulfillment simulation',
        href: '/use-cases/order-fulfillment-simulation',
        description:
          'Model split payments, parallel branches, joins, and fulfillment checks.',
      },
      {
        eyebrow: 'Use case',
        title: 'Inventory management simulation',
        href: '/use-cases/inventory-management-simulation',
        description:
          'Test stock levels, reorder points, purchase orders, and capacity checks.',
      },
      {
        eyebrow: 'Pillar',
        title: 'Workflow simulation tool',
        href: '/workflow-simulation',
        description:
          'The broader guide to visual workflow modeling and step-by-step simulation.',
      },
    ],
    faq: [
      {
        question: 'What is a process flow simulator?',
        answer:
          'A process flow simulator runs a model of a process and shows how work and state move through it. Janut Simulator is a browser-based process flow simulator with a visual canvas, step controls, and live checks.',
      },
      {
        question: 'Is Janut Simulator a business process simulation tool?',
        answer:
          'Yes, for logic-focused business process modeling and visualization. It lets analysts and teams run a process step by step and inspect branches, state, and invariants. It is not an enterprise BPM or ERP execution engine.',
      },
      {
        question: 'Does Janut replace BPMN tools?',
        answer:
          'No. Janut is a modeling and simulation aid for understanding and testing process logic. It does not generate BPMN diagrams, execute production workflows, or replace a business process management suite.',
      },
      {
        question: 'Can I model approval workflows?',
        answer:
          'Yes. Approval workflows can be modeled with decision nodes, threshold checks, multi-way routing, and swimlanes for different roles. The refund triage and retail replenishment examples show approval-style routing.',
      },
    ],
    related: PILLAR_LINKS.slice(1),
    ctaTitle: 'Simulate a business process in your browser',
    ctaBody:
      'Open the order fulfillment example, trace each step, and edit the rules to match your own process.',
    ctaNote: 'Free to use. Examples open without an account.',
  },

  // ---------------------------------------------------------------------------
  // Pillar: system logic modeling
  // ---------------------------------------------------------------------------
  '/system-logic-modeling': {
    path: '/system-logic-modeling',
    kind: 'landing',
    nav: 'logic',
    eyebrow: 'System logic modeling',
    h1: 'System logic modeling and simulation for developers',
    intro:
      'Janut Simulator is a simulation tool for developers who want to see system behavior before writing code. Model rules, state, branches, loops, and external calls as a flow, then run the model step by step and test invariants against it.',
    quickAnswer:
      'System logic modeling means representing a system as explicit states, rules, and transitions so the behavior can be inspected. Janut Simulator makes that model visual and executable: you run the logic flow, check state changes, and test process logic with live invariants.',
    templateId: 'customer-api-request-processing',
    templateLabel: 'Open the API request example',
    sections: [
      {
        heading: 'What is system logic modeling?',
        paragraphs: [
          'System logic modeling is the practice of describing how a system behaves: what state it holds, what rules transform that state, which conditions select a path, and what must remain true after each operation.',
          'In Janut, the model is a flow diagram with executable rules. Nodes update variables and data stores, decisions evaluate expressions, loops repeat until a condition is met, and fork/join nodes handle parallel paths. You can then run the model and inspect every step.',
        ],
      },
      {
        heading: 'Logic flow simulation using real state',
        bullets: [
          'Variables with number, string, boolean, object, and list values',
          'Data stores with balances, capacities, counters, and custom fields',
          'Expressions and assignments on process nodes',
          'Binary, threshold, multi-way, and percentage-split decisions',
          'Loops with iteration limits and continue/exit branches',
          'Parallel fork/join branches with synchronized arrival',
          'HTTP request nodes with offline mock responses',
        ],
      },
      {
        heading: 'Testing process logic before implementation',
        steps: [
          {
            title: 'Write down the state',
            detail:
              'List the values that change during the operation, such as balance, attempt count, order status, or request totals.',
          },
          {
            title: 'Model the happy path',
            detail:
              'Connect the minimum nodes needed to move from the start state to the expected end state.',
          },
          {
            title: 'Add failure and edge paths',
            detail:
              'Model validation failures, limits, retries, expired states, and partial results as branches from the main path.',
          },
          {
            title: 'Encode invariants',
            detail:
              'Write rules that must hold at every step, such as "total requests equals successes plus failures" or "no account goes below zero".',
          },
          {
            title: 'Run the model and read the trace',
            detail:
              'Step through the execution, inspect variable changes, and use the trace to find the first step where a rule fails.',
          },
        ],
      },
      {
        heading: 'A simulation tool for developers',
        paragraphs: [
          'The goal is not to replace unit tests or integration tests. The goal is to make the logic visible before implementation, when changing a rule is still cheap. A runnable model is also a precise conversation tool for code review, architecture discussions, and onboarding.',
        ],
        bullets: [
          'Check a payment or ledger rule before writing the transaction code',
          'Walk through an API flow with authentication and error branches',
          'Explain a retry loop and its exit condition to a teammate',
          'Demonstrate a state machine to a product owner without a whiteboard sketch',
        ],
      },
      {
        heading: 'Model and test flows with AI and MCP',
        paragraphs: [
          'Janut exposes a remote MCP server at /api/mcp. AI agents can read the flow schema, validate a complete scene, create or update a flow, lay out nodes, and run a dry-run of the model. Running a flow through MCP never sends HTTP requests, so it is safe to use for logic checks.',
          'The agent still has to validate the scene before saving. You stay in control of your own flows, and approved AI apps can be revoked from the dashboard.',
        ],
        note: 'MCP access uses OAuth sign-in or a personal bearer token. See the MCP setup guide for client configuration.',
      },
      {
        heading: 'Is this a discrete-event simulation tool?',
        paragraphs: [
          'Not in the strict sense. A general-purpose discrete-event simulation tool usually models an event queue, time advancement, stochastic distributions, and statistical output analysis. Janut executes a deterministic flow model one step at a time and visualizes state, branching, and invariants.',
          'If you need queueing theory, arrival distributions, or Monte Carlo analysis, use a dedicated discrete-event simulation package. If you need to model and test workflow or system logic visually, Janut is designed for that job.',
        ],
      },
    ],
    cardsHeading: 'Developer guides',
    cards: [
      {
        eyebrow: 'Guide',
        title: 'Test system logic before implementation',
        href: '/learn/test-system-logic-before-implementation',
        description:
          'How developers can model state, rules, and edge cases before writing code.',
      },
      {
        eyebrow: 'Guide',
        title: 'Visualize complex conditional workflows',
        href: '/learn/visualize-conditional-workflows',
        description:
          'Make nested decisions, thresholds, multi-way branches, and swimlanes readable.',
      },
      {
        eyebrow: 'Technical',
        title: 'MCP setup guide',
        href: '/mcp',
        description:
          'Connect Claude, ChatGPT, Cursor, or VS Code to the Janut MCP server.',
      },
      {
        eyebrow: 'Documentation',
        title: 'Expressions and invariants',
        href: '/docs',
        description:
          'Read the full user guide for node types, expressions, checks, and JSON scenes.',
      },
    ],
    faq: [
      {
        question: 'Is Janut Simulator a discrete-event simulation tool?',
        answer:
          'No, not a general-purpose discrete-event simulation engine. Janut is a deterministic workflow and system logic simulator with no event queue, stochastic timing, or statistical output analysis. It is intended for visual modeling and step-by-step logic testing.',
      },
      {
        question: 'Can I test HTTP request nodes?',
        answer:
          'Yes. HTTP request nodes can use an offline mock response for repeatable tests, or send a real request from the browser when you are not using MCP. The MCP run_flow tool is always a dry run and never sends HTTP requests.',
      },
      {
        question: 'Does Janut generate application code?',
        answer:
          'No. Janut models and tests system logic; it does not generate production code. You can export or import scene JSON and ask an AI assistant to help draft the model, then validate it in Janut.',
      },
      {
        question: 'Is there an API for AI agents?',
        answer:
          'Yes. The remote MCP server at /api/mcp exposes tools for schema discovery, validation, flow creation, updates, layout, sharing, and dry-run execution. It supports OAuth clients and bearer tokens.',
      },
    ],
    related: PILLAR_LINKS.slice(0, 2),
    ctaTitle: 'Model your system logic in the browser',
    ctaBody:
      'Open the API request example or start from a blank canvas and run your own logic flow step by step.',
    ctaNote: 'Free to use. No account needed to explore examples.',
  },

  // ---------------------------------------------------------------------------
  // Use case: bank transfer
  // ---------------------------------------------------------------------------
  '/use-cases/bank-transfer-simulation': {
    path: '/use-cases/bank-transfer-simulation',
    kind: 'landing',
    nav: 'use-cases',
    eyebrow: 'Use case · Finance',
    h1: 'Bank transfer simulation: model and test payment logic',
    intro:
      'A bank transfer looks simple until you model the failure paths. Janut Simulator includes a ready-to-run bank transfer workflow that checks the sender balance, posts the debit and credit in parallel, updates an account ledger, and checks that the total money never changes.',
    quickAnswer:
      'Bank transfer workflow simulation models the accounts, amount input, funds check, debit and credit postings, ledger update, and failure branch as an executable flow. Janut lets you run that flow step by step and verify invariants such as total balance conservation.',
    templateId: 'bank-transfer-parallel',
    templateLabel: 'Open the bank transfer example',
    sections: [
      {
        heading: 'What the bank transfer model contains',
        bullets: [
          'Two bank account stores: Alice with $500 and Bob with $100',
          'A transfer amount input of $250',
          'A funds check decision that compares the balance with the amount',
          'A fork that starts the debit and credit in the same step',
          'A join that waits for both postings before booking the transfer',
          'A transfer ledger store and a receipt output',
          'A declined branch and end state for insufficient funds',
        ],
      },
      {
        heading: 'How the transfer runs step by step',
        steps: [
          {
            title: 'Start and read the input',
            detail:
              'The flow begins at a transfer request, reads the amount variable, and loads the sender and receiver stores.',
          },
          {
            title: 'Check the sender balance',
            detail:
              'The decision compares the available balance with the transfer amount. The true branch continues to posting; the false branch routes to the decline notice.',
          },
          {
            title: 'Post debit and credit in parallel',
            detail:
              'A fork starts two branches in the same step: debit Alice and credit Bob. The join waits until both have arrived.',
          },
          {
            title: 'Book the ledger and issue a receipt',
            detail:
              'After the join, the model records the transfer amount in the ledger, emits a receipt, and reaches the completed end state.',
          },
        ],
      },
      {
        heading: 'Invariants that catch accounting errors',
        paragraphs: [
          'The ready-to-run example includes three live invariants that are checked as the model runs:',
        ],
        bullets: [
          'Total money stays $600 across both accounts: alice_account.balance + bob_account.balance == 600',
          'No account goes below zero: alice_account.balance >= 0 && bob_account.balance >= 0',
          'The transfer ledger books the amount at most once: transfer_ledger.balance <= transferAmount',
        ],
        note:
          'Edit the input amount or starting balances and rerun. The invariant panel shows the exact step where a rule stops holding.',
      },
      {
        heading: 'Payment processing workflow simulation',
        paragraphs: [
          'The same pattern extends to payment processing workflows: add a fee split with a percentage decision, add a retry loop for a failed authorization, or add an escrow store that holds funds until a second confirmation arrives.',
          'You can use this model to explain how a transfer works, test a ledger rule, or demonstrate where a double-posting bug would appear. It is a logic model, not a live banking system.',
        ],
      },
      {
        heading: 'Build your own variation',
        steps: [
          {
            title: 'Add a fee branch',
            detail:
              'Insert a percentage split or an expression node that deducts a fee before the ledger posting, then update the total conserved invariant.',
          },
          {
            title: 'Add a retry loop',
            detail:
              'Wrap the authorization step in a loop with a maximum attempt count and a failure exit path.',
          },
          {
            title: 'Add a second currency or account',
            detail:
              'Add another data store and a decision that chooses the routing path based on the account type.',
          },
        ],
      },
    ],
    cardsHeading: 'Related guides',
    cards: [
      {
        eyebrow: 'Guide',
        title: 'How to simulate a bank transfer process',
        href: '/learn/simulate-bank-transfer-process',
        description:
          'The full walkthrough with nodes, expressions, invariants, and failure paths.',
      },
      {
        eyebrow: 'Use case',
        title: 'Order fulfillment simulation',
        href: '/use-cases/order-fulfillment-simulation',
        description:
          'Apply split postings and joins to an e-commerce order process.',
      },
      {
        eyebrow: 'Pillar',
        title: 'Process simulation software',
        href: '/process-simulation',
        description:
          'See how bank transfer logic fits into broader business process modeling.',
      },
    ],
    faq: [
      {
        question: 'What is a bank transfer simulation?',
        answer:
          'A bank transfer simulation models the steps of moving money between accounts: reading the amount, checking available funds, posting a debit and credit, updating a ledger, and handling failure. Janut runs the model step by step so you can inspect each state change.',
      },
      {
        question: 'Can I model failed or declined transfers?',
        answer:
          'Yes. The example includes a funds check decision and a decline branch. You can add more failure paths such as invalid account status, transfer limits, or authorization timeouts.',
      },
      {
        question: 'Is the bank transfer example connected to a real bank?',
        answer:
          'No. It is a self-contained logic model for learning, testing rules, and explaining the process. It does not connect to banking APIs or move real money.',
      },
    ],
    related: LEARN_LINKS.slice(0, 1),
    ctaTitle: 'Run the bank transfer model',
    ctaBody:
      'Open the example, step through the funds check and parallel postings, and watch the invariants update live.',
    ctaNote: 'Ready-to-run example. No account needed to open it.',
  },

  // ---------------------------------------------------------------------------
  // Use case: inventory management
  // ---------------------------------------------------------------------------
  '/use-cases/inventory-management-simulation': {
    path: '/use-cases/inventory-management-simulation',
    kind: 'landing',
    nav: 'use-cases',
    eyebrow: 'Use case · Operations',
    h1: 'Inventory management simulation for stock and reorder logic',
    intro:
      'Inventory rules are easy to describe and easy to get wrong at the boundary. Janut Simulator lets you model stock levels, reorder points, purchase orders, and capacity checks as a runnable workflow, then test what happens when demand or lead time changes.',
    quickAnswer:
      'Inventory management simulation models stock on hand, a reorder threshold, the decision to raise a purchase order, incoming stock, and capacity checks as an executable flow. Janut runs the model step by step and verifies stock invariants at every step.',
    templateId: 'inventory-reorder-check',
    templateLabel: 'Open the inventory reorder example',
    sections: [
      {
        heading: 'What the inventory reorder model contains',
        bullets: [
          'A warehouse stock store starting at 40 units',
          'A reorder point variable set to 50 units',
          'A decision that compares stock with the reorder point',
          'A purchase order branch that raises 60 units',
          'A healthy stock branch that logs a report',
          'An incoming stock store and an end state for each path',
        ],
      },
      {
        heading: 'How the reorder workflow runs',
        steps: [
          {
            title: 'Start the daily stock check',
            detail:
              'The flow begins with the current warehouse balance loaded from the stock store.',
          },
          {
            title: 'Compare stock with the reorder point',
            detail:
              'A decision evaluates whether the balance is below 50. The branch labels show which path was taken.',
          },
          {
            title: 'Raise a purchase order or log healthy stock',
            detail:
              'On the low-stock branch, the model creates a purchase order for 60 units and adds them to incoming stock. On the healthy branch, it logs a report.',
          },
          {
            title: 'Verify stock invariants',
            detail:
              'The model checks that warehouse stock stays within capacity and incoming stock never goes negative.',
          },
        ],
        note:
          'The example also includes a second inventory template, retail-inventory-replenishment-approval, which adds an approval step for replenishment.',
      },
      {
        heading: 'Inventory management simulation patterns',
        bullets: [
          'Reorder point checks with a binary or threshold decision',
          'Multi-SKU routing with a multi-way decision',
          'Capacity limits enforced with invariants',
          'Lead-time loops that wait through several cycles',
          'Approval workflows for large purchase orders',
          'Stock allocation across parallel locations with fork and join',
        ],
      },
      {
        heading: 'What you can test with an inventory model',
        paragraphs: [
          'Change the starting stock to 50, 49, or 0 and rerun. Change the reorder point or order quantity. Add an invariant that stock never exceeds warehouse capacity. The execution trace shows the exact step where a rule passes or fails, which makes boundary behavior obvious.',
        ],
        note:
          'This is a logic and process model, not an ERP integration or a forecasting engine. It is designed to test rules and explain behavior.',
      },
      {
        heading: 'Extend the model',
        steps: [
          {
            title: 'Add an approval step',
            detail:
              'Route purchase orders above a cost threshold to a manager review branch before they reach incoming stock.',
          },
          {
            title: 'Add a replenishment loop',
            detail:
              'Loop the daily stock check for several cycles and watch the balance change after each purchase order arrives.',
          },
          {
            title: 'Add multiple locations',
            detail:
              'Use swimlanes or separate stores for each warehouse, then fork transfers between them.',
          },
        ],
      },
    ],
    cardsHeading: 'Related guides',
    cards: [
      {
        eyebrow: 'Pillar',
        title: 'Process simulation software',
        href: '/process-simulation',
        description:
          'How inventory workflows fit into business process modeling and visualization.',
      },
      {
        eyebrow: 'Guide',
        title: 'Visualize complex conditional workflows',
        href: '/learn/visualize-conditional-workflows',
        description:
          'Techniques for thresholds, multi-way routing, swimlanes, and branch labels.',
      },
      {
        eyebrow: 'Guide',
        title: 'Simulate a business process step by step',
        href: '/learn/simulate-business-process-step-by-step',
        description:
          'A reusable method for turning operational rules into a runnable model.',
      },
    ],
    faq: [
      {
        question: 'What is inventory management simulation?',
        answer:
          'Inventory management simulation models stock levels and the rules that act on them, such as reorder points, purchase orders, approvals, and capacity limits. Janut runs the model step by step so you can inspect each decision and state change.',
      },
      {
        question: 'Can I test a reorder point boundary?',
        answer:
          'Yes. Set the starting stock equal to the reorder point and run the model, then change it by one unit. The decision branch and invariant panel show exactly how the boundary behaves.',
      },
      {
        question: 'Does Janut forecast demand?',
        answer:
          'No. Janut is a workflow and logic simulator. It does not include demand forecasting, stochastic lead times, or optimization. It is intended for testing rules and explaining process behavior.',
      },
    ],
    related: PILLAR_LINKS.slice(1),
    ctaTitle: 'Run the inventory reorder model',
    ctaBody:
      'Open the example, change the stock level, and trace how the reorder decision and capacity checks respond.',
    ctaNote: 'Ready-to-run example. No account needed to open it.',
  },

  // ---------------------------------------------------------------------------
  // Use case: order fulfillment
  // ---------------------------------------------------------------------------
  '/use-cases/order-fulfillment-simulation': {
    path: '/use-cases/order-fulfillment-simulation',
    kind: 'landing',
    nav: 'use-cases',
    eyebrow: 'Use case · E-commerce',
    h1: 'E-commerce order fulfillment simulation',
    intro:
      'Order fulfillment crosses payments, inventory, and warehouse steps that often run in parallel. Janut Simulator lets you model the whole flow as a visual process, split work across parallel branches, join the results, and check that the numbers still reconcile.',
    quickAnswer:
      'E-commerce order fulfillment simulation models order intake, payment splitting, parallel payment or packing tracks, a join, inventory updates, and fulfillment checks as an executable workflow. Janut runs the model step by step and verifies ledger and inventory invariants.',
    templateId: 'order-fulfillment-parallel',
    templateLabel: 'Open the order fulfillment example',
    sections: [
      {
        heading: 'What the order fulfillment model contains',
        bullets: [
          'Order intake with an order total of $100',
          'A fork into two payment tracks: a 40% deposit and a 60% balance',
          'Deposit and balance stores that receive each posting',
          'A join that waits for both payment tracks',
          'A sales ledger and an order receipt output',
          'Invariants that keep both vaults non-negative and the ledger within the order total',
        ],
      },
      {
        heading: 'How the fulfillment flow runs',
        steps: [
          {
            title: 'Receive the order',
            detail:
              'The flow starts with the order total and creates the payment and ledger stores.',
          },
          {
            title: 'Split payment into parallel tracks',
            detail:
              'A fork starts the deposit and balance charges in the same step. Each branch updates its own store.',
          },
          {
            title: 'Join and post to the ledger',
            detail:
              'The join waits until both payment branches arrive, then the flow records the sale and issues a receipt.',
          },
          {
            title: 'Check invariants at every step',
            detail:
              'The run verifies that payment vaults never go below zero and the sales ledger never exceeds the order total.',
          },
        ],
      },
      {
        heading: 'Add warehouse and inventory steps',
        paragraphs: [
          'The library also includes ecommerce-order-fulfilment-system, a broader model that covers order intake, stock checks, and fulfillment routing. You can also add a separate warehouse branch in parallel with payment.',
        ],
        bullets: [
          'Check stock availability before accepting the order',
          'Route backorders to a wait or cancellation branch',
          'Add a packing branch parallel to payment, then join both before shipping',
          'Model refunds or partial fulfillment as exception paths',
        ],
      },
      {
        heading: 'Why model fulfillment as a flow?',
        paragraphs: [
          'Fulfillment bugs often live at the joins: a payment captured twice, an order marked shipped before stock was reserved, or a ledger that does not match the order total. A runnable model makes those states visible.',
          'Use the model to align product, operations, and engineering on the order state machine before implementation, or to train new team members on how the process works.',
        ],
      },
      {
        heading: 'Extend the example',
        steps: [
          {
            title: 'Add an inventory check',
            detail:
              'Insert a decision after order intake that compares requested quantity with available stock.',
          },
          {
            title: 'Add a shipping branch',
            detail:
              'Fork a warehouse packing branch alongside payment and join both before the order is marked fulfilled.',
          },
          {
            title: 'Add a refund path',
            detail:
              'Model a cancellation decision that reverses the ledger posting and returns the payment.',
          },
        ],
      },
    ],
    cardsHeading: 'Related guides',
    cards: [
      {
        eyebrow: 'Guide',
        title: 'Simulate an order fulfillment process',
        href: '/learn/simulate-order-fulfillment-process',
        description:
          'A step-by-step walkthrough of order intake, split payments, joins, and checks.',
      },
      {
        eyebrow: 'Pillar',
        title: 'Workflow simulation tool',
        href: '/workflow-simulation',
        description:
          'The complete guide to visual workflow modeling and step-by-step simulation.',
      },
      {
        eyebrow: 'Use case',
        title: 'Inventory management simulation',
        href: '/use-cases/inventory-management-simulation',
        description:
          'Model stock checks and reorder logic alongside the fulfillment flow.',
      },
    ],
    faq: [
      {
        question: 'What is order fulfillment simulation?',
        answer:
          'Order fulfillment simulation models the steps from order intake to payment, stock allocation, packing, and shipping as a process you can run. Janut visualizes each step and checks that state remains valid.',
      },
      {
        question: 'Can I model parallel payment and warehouse steps?',
        answer:
          'Yes. Fork and join nodes let you run branches in the same step and synchronize them before the next stage, then inspect the arrival tokens at the join.',
      },
      {
        question: 'Can I add inventory rules to the order flow?',
        answer:
          'Yes. Add data stores for stock, decision nodes for availability checks, and invariants for capacity or ledger limits. The inventory and order examples are separate starting points you can combine.',
      },
    ],
    related: LEARN_LINKS.slice(1, 2),
    ctaTitle: 'Run the order fulfillment model',
    ctaBody:
      'Open the ready-to-run example, step through the split payment tracks, and watch the join and invariants update.',
    ctaNote: 'Ready-to-run example. No account needed to open it.',
  },

  // ---------------------------------------------------------------------------
  // Learn hub
  // ---------------------------------------------------------------------------
  '/learn': {
    path: '/learn',
    kind: 'hub',
    nav: 'learn',
    eyebrow: 'Learn',
    h1: 'Workflow and process simulation guides',
    intro:
      'Practical guides for modeling workflows, simulating business processes, and testing system logic before implementation. Each guide includes concrete examples you can open and run in Janut Simulator.',
    quickAnswer:
      'Start with "What is workflow simulation?" for the fundamentals, then move to the step-by-step guides for business processes, bank transfers, order fulfillment, conditional workflows, and developer logic testing.',
    sections: [
      {
        heading: 'How to use these guides',
        paragraphs: [
          'If you are new to simulation, read the definition and the comparison with static flowcharts first. If you already have a process in mind, open the matching step-by-step guide and build alongside it in the simulator.',
          'Every guide links to a real Janut example or a blank canvas, so you can move from reading to testing without setup.',
        ],
      },
    ],
    cardsHeading: 'Guides',
    cards: [
      {
        eyebrow: 'Fundamentals',
        title: 'What is workflow simulation?',
        href: '/learn/what-is-workflow-simulation',
        description:
          'Definition, building blocks, examples, and how workflow simulation differs from a static diagram.',
      },
      {
        eyebrow: 'Fundamentals',
        title: 'Workflow modeling vs. static flowcharts',
        href: '/learn/workflow-modeling-vs-flowcharts',
        description:
          'What changes when a diagram can execute rules, hold state, and validate behavior.',
      },
      {
        eyebrow: 'Business process',
        title: 'How to simulate a business process step by step',
        href: '/learn/simulate-business-process-step-by-step',
        description:
          'Turn a process map into a runnable model in seven practical steps.',
      },
      {
        eyebrow: 'Finance',
        title: 'How to simulate a bank transfer process',
        href: '/learn/simulate-bank-transfer-process',
        description:
          'Model a funds check, parallel debit and credit, ledger posting, and balance invariants.',
      },
      {
        eyebrow: 'E-commerce',
        title: 'How to simulate order fulfillment',
        href: '/learn/simulate-order-fulfillment-process',
        description:
          'Split payments, join parallel branches, add inventory checks, and verify fulfillment rules.',
      },
      {
        eyebrow: 'Developers',
        title: 'Test system logic before implementation',
        href: '/learn/test-system-logic-before-implementation',
        description:
          'Model state and edge cases, encode invariants, and use AI and MCP to draft and validate flows.',
      },
      {
        eyebrow: 'Modeling',
        title: 'How to visualize complex conditional workflows',
        href: '/learn/visualize-conditional-workflows',
        description:
          'Make nested conditions, thresholds, multi-way routing, and swimlanes readable.',
      },
    ],
    relatedHeading: 'Topic pages',
    related: [
      ...PILLAR_LINKS,
      {
        eyebrow: 'Use case',
        title: 'Bank transfer simulation',
        href: '/use-cases/bank-transfer-simulation',
        description: 'Open the ready-to-run bank transfer workflow example.',
      },
      {
        eyebrow: 'Use case',
        title: 'Inventory management simulation',
        href: '/use-cases/inventory-management-simulation',
        description: 'Open the stock and reorder workflow example.',
      },
      {
        eyebrow: 'Use case',
        title: 'Order fulfillment simulation',
        href: '/use-cases/order-fulfillment-simulation',
        description: 'Open the e-commerce order fulfillment example.',
      },
    ],
    ctaTitle: 'Learn by running a model',
    ctaBody:
      'Open the simulator and step through a ready-to-run example, or start from a blank canvas with your own process.',
    ctaNote: 'Free in the browser. No account needed to explore examples.',
  },

  // ---------------------------------------------------------------------------
  // Article: what is workflow simulation
  // ---------------------------------------------------------------------------
  '/learn/what-is-workflow-simulation': {
    path: '/learn/what-is-workflow-simulation',
    kind: 'article',
    nav: 'learn',
    eyebrow: 'Guide · Fundamentals',
    h1: 'What is workflow simulation?',
    intro:
      'Workflow simulation is the practice of running a model of a process to observe how work, data, and decisions move through it. Instead of only drawing the process, you execute it and inspect each step.',
    quickAnswer:
      'Workflow simulation means executing a model of a workflow so you can see how tokens, state, rules, and branches behave. In Janut Simulator, a workflow is modeled on a visual canvas and run step by step with live invariants.',
    templateId: 'bank-transfer-parallel',
    templateLabel: 'Try a workflow simulation example',
    sections: [
      {
        heading: 'A plain definition',
        paragraphs: [
          'A workflow is a sequence of steps that moves work from a starting point to an outcome. A simulation turns that sequence into something runnable. Each step has a rule, each decision evaluates a condition, and each state change is recorded.',
          'The result is more than a description. You can ask which branch ran, what the balance was after the debit, how many loop iterations occurred, or which step broke an invariant.',
        ],
      },
      {
        heading: 'The building blocks of a workflow model',
        bullets: [
          'Nodes for start and end states, process steps, inputs and outputs, decisions, loops, parallel fork/join, actors, and data stores',
          'Edges that define the path, including branch labels and conditions',
          'Tokens that represent the unit of work moving through the flow',
          'Variables and data stores that hold state between steps',
          'Invariants that must remain true at every step',
          'An execution trace that records what happened and why',
        ],
      },
      {
        heading: 'How workflow simulation differs from a static flowchart',
        paragraphs: [
          'A static flowchart communicates structure. It is useful for documentation and discussion, but it cannot tell you what happens with a specific input. A workflow model adds behavior: expressions, assignments, thresholds, state, and checks.',
          'When a static diagram says "check funds", a simulated workflow says whether the check passed for a $250 transfer from a $500 account, which branch was selected, and whether the total balance stayed unchanged afterward.',
        ],
      },
      {
        heading: 'A simple example: bank transfer',
        paragraphs: [
          'Imagine a transfer from Alice to Bob. The model reads the amount, checks Alice has enough money, forks into a debit and a credit posted in the same step, joins both postings, books the transfer in a ledger, and issues a receipt. An invariant checks that Alice plus Bob still equals $600.',
          'That single model demonstrates most of what workflow simulation is good for: state, branching, parallelism, and validation. You can open the bank transfer example in Janut and step through it.',
        ],
      },
      {
        heading: 'What workflow simulation is not',
        paragraphs: [
          'Janut is not a general-purpose discrete-event simulation engine. It does not advance a clock through an event queue, sample stochastic arrival times, or produce statistical output analysis. It is a deterministic workflow simulator for modeling and testing logic visually.',
          'It is also not a replacement for production monitoring or automated tests. It is an early, understandable model that helps people agree on behavior before code or operations are built.',
        ],
      },
      {
        heading: 'Where to go next',
        paragraphs: [
          'If you want the practical method, read the business process guide. If you want to compare tools and formats, read workflow modeling vs. static flowcharts. Or open the simulator and run the bank transfer model now.',
        ],
      },
    ],
    cardsHeading: 'Related pages',
    cards: [
      {
        eyebrow: 'Pillar',
        title: 'Workflow simulation tool',
        href: '/workflow-simulation',
        description:
          'Features, examples, and how Janut runs a workflow step by step.',
      },
      {
        eyebrow: 'Guide',
        title: 'Workflow modeling vs. static flowcharts',
        href: '/learn/workflow-modeling-vs-flowcharts',
        description:
          'What changes when your diagram can execute rules and hold state.',
      },
      {
        eyebrow: 'Guide',
        title: 'Simulate a business process step by step',
        href: '/learn/simulate-business-process-step-by-step',
        description:
          'A practical method for modeling a real process and validating it.',
      },
    ],
    faq: [
      {
        question: 'What is the difference between workflow modeling and workflow simulation?',
        answer:
          'Workflow modeling is the act of describing the process as a diagram of steps and paths. Workflow simulation is running that model with rules and state to observe behavior step by step.',
      },
      {
        question: 'Do I need to know programming to simulate a workflow?',
        answer:
          'No. Janut uses visual nodes and simple expressions. Developers can use more advanced expressions and JSON scenes, while analysts and students can start with the visual canvas.',
      },
      {
        question: 'Is workflow simulation only for software?',
        answer:
          'No. It works for business processes such as approvals, inventory, payments, and order fulfillment, as well as software workflows such as API request handling.',
      },
    ],
    relatedHeading: 'Continue learning',
    related: LEARN_LINKS.slice(1),
    ctaTitle: 'Try workflow simulation in your browser',
    ctaBody:
      'Open the bank transfer model and step through each branch, state change, and invariant.',
    ctaNote: 'Free to use. No account needed to open examples.',
  },

  // ---------------------------------------------------------------------------
  // Article: workflow modeling vs flowcharts
  // ---------------------------------------------------------------------------
  '/learn/workflow-modeling-vs-flowcharts': {
    path: '/learn/workflow-modeling-vs-flowcharts',
    kind: 'article',
    nav: 'learn',
    eyebrow: 'Guide · Fundamentals',
    h1: 'Workflow modeling vs. static flowcharts',
    intro:
      'A flowchart shows what a process is supposed to do. A workflow model lets you run it and see what it actually does. The difference matters when rules, state, and edge cases are involved.',
    quickAnswer:
      'A static flowchart describes steps and paths. Workflow modeling adds executable rules, state, inputs, and checks, so the same diagram can be simulated and validated step by step.',
    templateId: 'inventory-reorder-check',
    templateLabel: 'See a runnable decision flow',
    sections: [
      {
        heading: 'What a static flowchart is good for',
        paragraphs: [
          'Static flowcharts are excellent for communication. They show the main steps, who owns them, and where the decision points are. They are fast to draw, easy to share, and understood by almost everyone.',
          'But a static diagram cannot answer questions about specific values. It shows a diamond labeled "stock below reorder point?" without telling you which branch runs at 49 units, or what happened to incoming stock afterward.',
        ],
      },
      {
        heading: 'What workflow modeling adds',
        bullets: [
          'Inputs and variables with concrete values',
          'Rules and expressions on process nodes',
          'Condition logic on decision nodes',
          'Persistent state in data stores',
          'Loop limits and iteration tracking',
          'Parallel fork and join synchronization',
          'Invariants and start/end state checks',
          'An execution trace with step-by-step state changes',
        ],
      },
      {
        heading: 'Side-by-side example',
        paragraphs: [
          'Consider an inventory reorder rule. A static flowchart says: check stock, and if it is below the reorder point, raise a purchase order.',
        ],
        exampleTitle: 'The same flow as a runnable model',
        example: [
          'Input: warehouse stock = 40 units, reorder point = 50 units',
          'Decision: stock < reorder point -> true',
          'Process: raise purchase order for 60 units',
          'Store: incoming stock = 60 units',
          'Invariant: warehouse stock <= capacity -> pass',
          'Invariant: incoming stock >= 0 -> pass',
        ],
      },
      {
        heading: 'When to use each',
        paragraphs: [
          'Use a static flowchart when the goal is a quick overview, a slide, or a documented policy that does not need to be executed. Use a workflow model when you need to test a rule, compare scenarios, explain a bug, or validate behavior before implementation.',
          'In practice, teams often start with a static sketch and move it into a simulator once the questions become specific.',
        ],
      },
      {
        heading: 'How Janut bridges the two',
        paragraphs: [
          'Janut keeps the visual simplicity of a flowchart and adds executable behavior underneath. Each node has a rule, each edge carries the path, and the state panels update live as the token moves. You can still share the diagram, but you can also share the exact step where something went wrong.',
        ],
      },
    ],
    cardsHeading: 'Related pages',
    cards: [
      {
        eyebrow: 'Guide',
        title: 'What is workflow simulation?',
        href: '/learn/what-is-workflow-simulation',
        description: 'The definition and core building blocks of workflow simulation.',
      },
      {
        eyebrow: 'Pillar',
        title: 'Workflow simulation tool',
        href: '/workflow-simulation',
        description: 'How Janut models and runs workflows step by step.',
      },
      {
        eyebrow: 'Guide',
        title: 'How to visualize complex conditional workflows',
        href: '/learn/visualize-conditional-workflows',
        description: 'Techniques for making decision logic readable.',
      },
    ],
    faq: [
      {
        question: 'Is a workflow diagram the same as a flowchart?',
        answer:
          'They overlap, but a workflow model usually adds rules, state, and behavior. A flowchart is often static documentation; a workflow model can be executed and tested.',
      },
      {
        question: 'Can I import a static flowchart into Janut?',
        answer:
          'Janut uses its own scene format. You can rebuild a small diagram quickly on the canvas, or import a scene JSON file written by hand or with an AI assistant.',
      },
    ],
    relatedHeading: 'Continue learning',
    related: LEARN_LINKS.filter((link) => link.href !== '/learn/workflow-modeling-vs-flowcharts'),
    ctaTitle: 'Turn your next flowchart into a runnable model',
    ctaBody:
      'Open the inventory reorder example and compare the diagram with the actual step-by-step run.',
    ctaNote: 'Free to use. No account needed to open examples.',
  },

  // ---------------------------------------------------------------------------
  // Article: business process step by step
  // ---------------------------------------------------------------------------
  '/learn/simulate-business-process-step-by-step': {
    path: '/learn/simulate-business-process-step-by-step',
    kind: 'article',
    nav: 'learn',
    eyebrow: 'Guide · Business process',
    h1: 'How to simulate a business process step by step',
    intro:
      'You do not need a large model to learn something useful. A focused process simulation with one decision and one invariant can reveal more than a detailed diagram that never runs. This guide shows a practical seven-step method.',
    quickAnswer:
      'To simulate a business process, map the steps, define the state that changes, add decision rules, write invariants, run the flow step by step, inspect failures, and share the run. Start with one question and expand only when needed.',
    templateId: 'refund-triage-swimlane',
    templateLabel: 'Open a business process example',
    sections: [
      {
        heading: '1. Choose one question',
        paragraphs: [
          'Good simulations start with a specific question: "Does a refund over $500 reach a manager?", "Does the low-stock branch fire at the right threshold?", or "Does the ledger stay balanced after a split payment?" A clear question keeps the model small and the result meaningful.',
        ],
      },
      {
        heading: '2. Map the process steps',
        paragraphs: [
          'Place a start node, the main process steps, and an end node. Use swimlanes when different roles own different steps, such as a support agent, a finance team, and a manager.',
        ],
      },
      {
        heading: '3. Define the state',
        paragraphs: [
          'List the values that change during the process: refund amount, approval level, stock count, order total, or balance. Declare them as variables or data stores so the model can read and update them.',
        ],
      },
      {
        heading: '4. Add decision rules',
        paragraphs: [
          'Model the branch conditions. Use a binary decision for a simple threshold, a multi-way decision for routing across several outcomes, or a percentage split when work divides by share.',
        ],
        exampleTitle: 'Refund triage example',
        example: [
          'Refund <= $100 -> auto refund',
          '$100 < refund <= $500 -> standard review',
          'refund > $500 -> manager review',
          'Invariant: refund amount is never negative',
          'Invariant: every request reaches exactly one end state',
        ],
      },
      {
        heading: '5. Write invariants',
        paragraphs: [
          'An invariant is a rule that must stay true during the run. It can express a policy, an accounting identity, or a safety boundary. Good first invariants are short and absolute: no balance below zero, total money conserved, stock within capacity, or request count matching the sum of outcomes.',
        ],
      },
      {
        heading: '6. Run, inspect, and adjust',
        paragraphs: [
          'Press play or step through one node at a time. Read the trace when a branch is taken, check the state after each process node, and look at the invariant panel. If a rule fails, adjust the model or the input and rerun.',
          'Try edge cases directly: an amount exactly at the threshold, a zero quantity, a missing input, or a repeated loop iteration.',
        ],
      },
      {
        heading: '7. Share the run and record the outcome',
        paragraphs: [
          'Copy a share link with an optional step bookmark so a reviewer opens the exact step you want to discuss. If you need to present the behavior, record the run as a video or take a screenshot of the trace.',
        ],
      },
      {
        heading: 'Common mistakes to avoid',
        bullets: [
          'Modeling every detail before testing the main question',
          'Using decision labels that do not say which branch is true or false',
          'Forgetting to declare state before a node tries to read it',
          'Treating a simulation as proof of production behavior instead of a logic check',
        ],
      },
    ],
    cardsHeading: 'Related pages',
    cards: [
      {
        eyebrow: 'Pillar',
        title: 'Process simulation software',
        href: '/process-simulation',
        description:
          'Business process modeling, visualization, and process flow simulation in Janut.',
      },
      {
        eyebrow: 'Guide',
        title: 'How to visualize complex conditional workflows',
        href: '/learn/visualize-conditional-workflows',
        description:
          'Make multi-way routing and nested conditions easier to read.',
      },
      {
        eyebrow: 'Use case',
        title: 'Order fulfillment simulation',
        href: '/use-cases/order-fulfillment-simulation',
        description: 'A concrete business process example with parallel payment tracks.',
      },
    ],
    faq: [
      {
        question: 'Do I need a full process map before simulating?',
        answer:
          'No. Start with the steps needed to answer one question. Add detail only when it affects the branch, state, or invariant you are testing.',
      },
      {
        question: 'Can I include approval workflows?',
        answer:
          'Yes. Use decision nodes with thresholds and multi-way routing, and use swimlanes if different roles own different approval stages.',
      },
    ],
    relatedHeading: 'Continue learning',
    related: LEARN_LINKS.filter(
      (link) => link.href !== '/learn/simulate-business-process-step-by-step'
    ),
    ctaTitle: 'Simulate your business process',
    ctaBody:
      'Open the refund triage example or start with a blank canvas and model the steps that matter.',
    ctaNote: 'Free to use. No account needed to open examples.',
  },

  // ---------------------------------------------------------------------------
  // Article: bank transfer
  // ---------------------------------------------------------------------------
  '/learn/simulate-bank-transfer-process': {
    path: '/learn/simulate-bank-transfer-process',
    kind: 'article',
    nav: 'learn',
    eyebrow: 'Guide · Finance',
    h1: 'How to model and simulate a bank transfer process',
    intro:
      'A bank transfer is a compact example of state, branching, and parallel posting. This walkthrough builds the same model that ships as the bank transfer example in Janut Simulator.',
    quickAnswer:
      'To simulate a bank transfer, model the two account balances and transfer amount, check available funds, fork into a debit and credit posted in the same step, join both postings, update a ledger, and add invariants that prove total money is conserved.',
    templateId: 'bank-transfer-parallel',
    templateLabel: 'Open the bank transfer model',
    sections: [
      {
        heading: '1. Model the accounts',
        paragraphs: [
          'Create two data stores for the sender and receiver accounts. Give Alice $500 and Bob $100, and note that both are bank_account stores with a balance field.',
        ],
      },
      {
        heading: '2. Declare the input amount',
        paragraphs: [
          'Add an input or input/output node that declares transferAmount with a starting value of $250. This is the value the rest of the model reads and updates.',
        ],
      },
      {
        heading: '3. Check available funds',
        paragraphs: [
          'Add a decision node that compares alice_account.balance >= transferAmount. Label the true branch "sufficient funds" and the false branch "insufficient funds". Route the false branch to a decline notice and a declined end state.',
        ],
      },
      {
        heading: '4. Fork the debit and credit',
        paragraphs: [
          'Place a fork node after the true branch. Connect one process node that subtracts the amount from Alice and another that adds the amount to Bob. Both branches start in the same simulation step, which makes the transfer atomic in the model.',
        ],
      },
      {
        heading: '5. Join and book the transfer',
        paragraphs: [
          'Add a join node connected to both postings. Only after both arrive does the flow continue to the ledger process, the receipt output, and the completed end state.',
        ],
      },
      {
        heading: '6. Add invariants',
        paragraphs: [
          'Protect the accounting rules with invariants that are checked at every step:',
        ],
        bullets: [
          'alice_account.balance + bob_account.balance == 600',
          'alice_account.balance >= 0 && bob_account.balance >= 0',
          'transfer_ledger.balance <= transferAmount',
        ],
      },
      {
        heading: '7. Test the failure branch',
        paragraphs: [
          'Change the transfer amount to $600, which is more than Alice has. Rerun the model and confirm that the decision takes the decline branch, no balance changes, and the invariants stay valid. Then restore the amount and compare both runs.',
        ],
      },
      {
        heading: '8. Extend the model',
        paragraphs: [
          'Try adding a fee with a percentage split, a retry loop for a failed authorization, or a second transfer to test sequential postings. Each change is a small edit on the same canvas.',
        ],
      },
    ],
    cardsHeading: 'Related pages',
    cards: [
      {
        eyebrow: 'Use case',
        title: 'Bank transfer simulation',
        href: '/use-cases/bank-transfer-simulation',
        description:
          'The ready-to-run example with invariants and extension ideas.',
      },
      {
        eyebrow: 'Guide',
        title: 'What is workflow simulation?',
        href: '/learn/what-is-workflow-simulation',
        description: 'The fundamentals behind this model.',
      },
      {
        eyebrow: 'Pillar',
        title: 'System logic modeling',
        href: '/system-logic-modeling',
        description: 'Use this pattern for other stateful system rules.',
      },
    ],
    faq: [
      {
        question: 'Why post the debit and credit in parallel?',
        answer:
          'A fork and join keeps both postings in the same step and prevents the ledger from seeing only one side of the transfer. The join models the requirement that both sides settle together.',
      },
      {
        question: 'What happens if the funds check fails?',
        answer:
          'The false branch routes to a decline notice and a declined end state. Neither account balance changes, so the total remains conserved.',
      },
    ],
    relatedHeading: 'Continue learning',
    related: LEARN_LINKS.slice(0, 2),
    ctaTitle: 'Open the bank transfer simulation',
    ctaBody:
      'Step through the funds check, parallel postings, and invariants in the browser.',
    ctaNote: 'Ready-to-run example. No account needed to open it.',
  },

  // ---------------------------------------------------------------------------
  // Article: order fulfillment
  // ---------------------------------------------------------------------------
  '/learn/simulate-order-fulfillment-process': {
    path: '/learn/simulate-order-fulfillment-process',
    kind: 'article',
    nav: 'learn',
    eyebrow: 'Guide · E-commerce',
    h1: 'How to simulate an e-commerce order fulfillment process',
    intro:
      'Order fulfillment combines payment, inventory, and warehouse work. Modeling it as a flow makes the joins between those tracks visible and testable.',
    quickAnswer:
      'To simulate order fulfillment, model order intake and total, fork payment into parallel deposit and balance branches, join the postings, post to a ledger, check inventory and fulfillment rules, and add invariants for vaults and ledger limits.',
    templateId: 'order-fulfillment-parallel',
    templateLabel: 'Open the order fulfillment model',
    sections: [
      {
        heading: '1. Start with the order',
        paragraphs: [
          'Create a start node and an order input node that declares orderTotal, for example $100. Add a sales ledger store and payment vaults for the amounts you plan to collect.',
        ],
      },
      {
        heading: '2. Split the payment',
        paragraphs: [
          'Place a fork after the order input. On one branch, charge a 40% deposit into the deposit vault. On the other branch, charge the remaining 60% into the balance vault. In the example, both branches execute in the same step.',
        ],
      },
      {
        heading: '3. Join and post the sale',
        paragraphs: [
          'Connect both payment branches to a join node. After the join, a process step records the sale in the sales ledger, an output node generates the receipt, and the flow reaches the fulfilled end state.',
        ],
      },
      {
        heading: '4. Add inventory checks',
        paragraphs: [
          'Add a stock data store and a decision node that compares requested quantity with available stock. Route unavailable orders to a backorder or cancellation branch instead of fulfillment.',
        ],
      },
      {
        heading: '5. Check invariants',
        bullets: [
          'Payment vaults never go below zero',
          'The sales ledger never exceeds the order total',
          'Stock never goes below zero after allocation',
          'Every fulfilled order has both a payment and a stock result',
        ],
      },
      {
        heading: '6. Run the failure cases',
        paragraphs: [
          'Try an order total that does not split cleanly, a missing stock quantity, or a partial payment. The trace shows which branch ran and the invariant panel shows the step where a rule fails.',
        ],
      },
      {
        heading: '7. Add packing and shipping',
        paragraphs: [
          'Fork a warehouse packing branch alongside payment, then join both before marking the order shipped. This makes the dependency between payment and fulfillment explicit.',
        ],
      },
    ],
    cardsHeading: 'Related pages',
    cards: [
      {
        eyebrow: 'Use case',
        title: 'Order fulfillment simulation',
        href: '/use-cases/order-fulfillment-simulation',
        description:
          'The ready-to-run model and extension ideas for e-commerce flows.',
      },
      {
        eyebrow: 'Use case',
        title: 'Inventory management simulation',
        href: '/use-cases/inventory-management-simulation',
        description: 'Model stock levels and reorder logic separately or alongside orders.',
      },
      {
        eyebrow: 'Guide',
        title: 'Simulate a business process step by step',
        href: '/learn/simulate-business-process-step-by-step',
        description: 'The general method for modeling any business process.',
      },
    ],
    faq: [
      {
        question: 'Why split payment into parallel branches?',
        answer:
          'A fork models two payment events that occur in the same step, such as a deposit and balance charge. The join ensures the order continues only after both complete.',
      },
      {
        question: 'Can I model shipping and payment in parallel?',
        answer:
          'Yes. Add a second branch from the fork for warehouse packing, then connect both the payment join and packing result to a later join before fulfillment.',
      },
    ],
    relatedHeading: 'Continue learning',
    related: LEARN_LINKS.slice(0, 2),
    ctaTitle: 'Open the order fulfillment simulation',
    ctaBody:
      'Step through the split payment tracks, the join, and the live invariants in the browser.',
    ctaNote: 'Ready-to-run example. No account needed to open it.',
  },

  // ---------------------------------------------------------------------------
  // Article: test system logic before implementation
  // ---------------------------------------------------------------------------
  '/learn/test-system-logic-before-implementation': {
    path: '/learn/test-system-logic-before-implementation',
    kind: 'article',
    nav: 'learn',
    eyebrow: 'Guide · Developers',
    h1: 'How developers can test system logic before implementation',
    intro:
      'Most logic bugs are found after the code exists. A runnable model lets you test the rule, the state, and the edge cases before any implementation locks in assumptions.',
    quickAnswer:
      'To test system logic before implementation, model state and rules as an executable flow, add invariants, run edge cases, inspect the trace, and use AI MCP tools to draft and validate the scene. Treat the model as a logic check, not a replacement for tests.',
    templateId: 'customer-api-request-processing',
    templateLabel: 'Open an API logic example',
    sections: [
      {
        heading: 'Why model logic before code?',
        paragraphs: [
          'Logic errors are cheapest to fix when the rule is still a diagram. A visual model lets engineers, product owners, and reviewers agree on the branches, state transitions, and failure conditions before code, migrations, or external integrations make changes expensive.',
        ],
      },
      {
        heading: 'Start with state and invariants',
        paragraphs: [
          'List the state your operation changes, such as counters, balances, statuses, or quotas. Then write invariants that must hold before and after each step. For an API request workflow, an invariant might be "requestCount equals successfulRequests plus failedRequests".',
        ],
      },
      {
        heading: 'Model the paths that matter',
        bullets: [
          'The happy path from request to response',
          'Validation failures and early returns',
          'Retry loops and their exit conditions',
          'Parallel work and the join that waits for it',
          'Boundary values at exact thresholds',
          'HTTP calls tested with offline mocks first',
        ],
      },
      {
        heading: 'Run, trace, and iterate',
        paragraphs: [
          'Use the step controls to move through the flow one node at a time. Watch variable changes, decision outcomes, and the trace. When an invariant fails, fix the model or the input and rerun to confirm the change.',
          'Keep the model in the repository or share a link with the implementation ticket. A runnable model is a precise description of expected behavior.',
        ],
      },
      {
        heading: 'Use AI and MCP responsibly',
        paragraphs: [
          'Janut provides a remote MCP server at /api/mcp. An AI agent can read the scene schema, validate a proposed flow, create or update a saved flow, lay out nodes, and run a dry-run. Dry-run execution never sends HTTP requests.',
          'Treat the agent output as a draft. Validate the scene, inspect the saved flow, and rerun the dry-run before relying on it.',
        ],
      },
      {
        heading: 'Know the limits',
        paragraphs: [
          'A Janut model is a deterministic logic check. It does not simulate production load, network latency, database concurrency, or stochastic events, and it is not a general-purpose discrete-event simulation engine. Use it to clarify and test rules early, then verify the implementation with unit, integration, and load tests.',
        ],
      },
    ],
    cardsHeading: 'Related pages',
    cards: [
      {
        eyebrow: 'Pillar',
        title: 'System logic modeling',
        href: '/system-logic-modeling',
        description: 'The full overview of system logic modeling and simulation in Janut.',
      },
      {
        eyebrow: 'Technical',
        title: 'MCP setup guide',
        href: '/mcp',
        description: 'Connect an AI agent to create, validate, and dry-run flows.',
      },
      {
        eyebrow: 'Documentation',
        title: 'Expressions and invariants',
        href: '/docs',
        description: 'Reference for node behavior, expressions, checks, and scene JSON.',
      },
    ],
    faq: [
      {
        question: 'Can Janut replace unit tests?',
        answer:
          'No. Janut helps you model and test logic visually before implementation. It does not execute your production code, so you still need unit, integration, and end-to-end tests.',
      },
      {
        question: 'Does the MCP dry run send HTTP requests?',
        answer:
          'No. The MCP run_flow tool compiles the flow into step records and never sends network requests for HTTP nodes.',
      },
      {
        question: 'Can an AI agent edit my saved flows?',
        answer:
          'Yes, with your authorization. MCP tools act only on the flows of the authenticated account. You can review or revoke authorized apps from the dashboard.',
      },
    ],
    relatedHeading: 'Continue learning',
    related: LEARN_LINKS.slice(0, 2),
    ctaTitle: 'Test your system logic in the browser',
    ctaBody:
      'Open the API request example, trace its branches, and export or edit the scene JSON.',
    ctaNote: 'Free to use. No account needed to open examples.',
  },

  // ---------------------------------------------------------------------------
  // Article: conditional workflows
  // ---------------------------------------------------------------------------
  '/learn/visualize-conditional-workflows': {
    path: '/learn/visualize-conditional-workflows',
    kind: 'article',
    nav: 'learn',
    eyebrow: 'Guide · Modeling',
    h1: 'How to visualize complex conditional workflows',
    intro:
      'Conditional logic gets hard to read when branches nest, thresholds overlap, and every path looks the same. These modeling techniques keep complex workflows understandable and testable.',
    quickAnswer:
      'To visualize complex conditional workflows, label decision branches with the condition and outcome, separate thresholds into explicit rules, use multi-way decisions for routing, use swimlanes for ownership, and validate the path with invariants and an execution trace.',
    templateId: 'refund-triage-swimlane',
    templateLabel: 'Open the refund triage example',
    sections: [
      {
        heading: 'Start with readable branch labels',
        paragraphs: [
          'A decision diamond should tell the reader what happens on each outgoing edge. Use labels such as "refund <= $100" and "refund > $100" instead of generic "yes" and "no" when the condition is not obvious.',
        ],
      },
      {
        heading: 'Choose the right decision type',
        bullets: [
          'Binary branch for a single true/false condition',
          'Threshold decision for a variable compared with a value',
          'Multi-way decision for routing to three or more outcomes',
          'Percentage split for dividing an amount or workload by share',
        ],
      },
      {
        heading: 'Avoid deep nesting',
        paragraphs: [
          'Nested decisions are difficult to scan. Flatten a nested chain into a multi-way decision when the conditions are mutually exclusive, or move a reusable check into a separate subpath with clear labels.',
        ],
        exampleTitle: 'Refund triage routing',
        example: [
          'refund <= 100 -> auto refund',
          'refund > 100 && refund <= 500 -> standard review',
          'refund > 500 -> manager review',
          'Check: refund >= 0 at every step',
        ],
      },
      {
        heading: 'Use swimlanes for responsibility',
        paragraphs: [
          'When different roles own different branches, place each step in the lane for that role. Swimlanes make the handoff visible, which matters for approval workflows and support triage.',
        ],
      },
      {
        heading: 'Validate the branches with a trace',
        paragraphs: [
          'A diagram can look clean and still route incorrectly. Run the model with values near each boundary and inspect the execution trace. The trace records which branch was taken and why, so you can confirm the visual logic matches the intended rule.',
        ],
      },
      {
        heading: 'Keep each branch testable',
        paragraphs: [
          'Add an invariant that applies to the whole flow, such as "every request reaches exactly one end state" or "no refund exceeds the original payment". Then test one input per branch and confirm the model reaches the expected outcome.',
        ],
      },
      {
        heading: 'Try it in Janut',
        paragraphs: [
          'The refund triage swimlane example uses a three-way decision to route refunds by amount. Open it, step through each branch, and change the thresholds to see the routing update.',
        ],
      },
    ],
    cardsHeading: 'Related pages',
    cards: [
      {
        eyebrow: 'Use case',
        title: 'Bank transfer simulation',
        href: '/use-cases/bank-transfer-simulation',
        description: 'A conditional workflow with a funds check and parallel posting.',
      },
      {
        eyebrow: 'Pillar',
        title: 'Process simulation software',
        href: '/process-simulation',
        description: 'Business process modeling and visualization with decision logic.',
      },
      {
        eyebrow: 'Guide',
        title: 'Simulate a business process step by step',
        href: '/learn/simulate-business-process-step-by-step',
        description: 'The method used to build and test conditional workflows.',
      },
    ],
    faq: [
      {
        question: 'How many branches should a decision have?',
        answer:
          'Use the simplest structure that keeps the rule readable. Binary branches work for two outcomes; multi-way decisions are clearer when several mutually exclusive outcomes would otherwise require nested decisions.',
      },
      {
        question: 'Can I use expressions in branch conditions?',
        answer:
          'Yes. Decision conditions and thresholds can use variables, store fields, and expressions, including combined conditions with AND and OR.',
      },
    ],
    relatedHeading: 'Continue learning',
    related: LEARN_LINKS.slice(0, 2),
    ctaTitle: 'Visualize your conditional workflow',
    ctaBody:
      'Open the refund triage example and step through each condition, branch, and state change.',
    ctaNote: 'Ready-to-run example. No account needed to open it.',
  },
};

export const LEARN_ARTICLE_PATHS = Object.keys(CONTENT_PAGES).filter((path) =>
  path.startsWith('/learn/')
);

export const USE_CASE_PATHS = Object.keys(CONTENT_PAGES).filter((path) =>
  path.startsWith('/use-cases/')
);

export function getContentPage(path: string): ContentPage | undefined {
  return CONTENT_PAGES[path];
}

export function getContentPageBySlug(
  prefix: '/learn' | '/use-cases',
  slug: string
): ContentPage | undefined {
  return CONTENT_PAGES[`${prefix}/${slug}`];
}
