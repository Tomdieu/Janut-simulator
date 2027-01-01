// Questions and answers about Janut Simulator.
// The /faq page, the FAQPage schema, and the static prerendered HTML all read this list.

export interface FaqItem {
  question: string;
  answer: string;
}

export const FAQ_ITEMS: FaqItem[] = [
  {
    question: 'What is Janut Simulator?',
    answer:
      'Janut Simulator is a free, browser-based workflow simulation tool and process flow simulator. It models system logic as an executable flow diagram: build actors, branches, loops, parallel paths, and data stores on a canvas, then run the process step by step to watch variables and invariants change. It is built by Tomdieu Ivan for engineers, analysts, and students who need to see how a process behaves.',
  },
  {
    question: 'Is Janut Simulator a game?',
    answer:
      'No. Janut Simulator is a diagram and simulation tool for software and business processes. It is not a video game, and it has no link to titles with similar names, such as Janitor Simulator, Janusz Simulator, or Yandere Simulator.',
  },
  {
    question: 'Is Janut Simulator free?',
    answer:
      'Yes. Janut Simulator is free to use and needs no credit card. The model runs in your browser, so no server or backend is required to build and run a simulation.',
  },
  {
    question: 'Do I need an account to use Janut Simulator?',
    answer:
      'No. You can build and run a model as a guest, and the work stays in your browser storage. An account saves simulations to your dashboard and lets you open them on another device.',
  },
  {
    question: 'What can I model with Janut Simulator?',
    answer:
      'You can model any process that moves state: payment and ledger flows, retries and loops, queues and actors, approval branches, token transfers, and state machines. Ready-to-run examples are included as starting points, including bank transfers, order fulfillment, inventory reorder, subscription billing, refund triage, and API request processing.',
  },
  {
    question: 'How is Janut Simulator different from a flowchart tool?',
    answer:
      'A flowchart tool draws boxes. Janut Simulator runs them. Each step moves tokens, updates variables, and checks the invariants you wrote, so you see where a process breaks, not only how it looks on the page.',
  },
  {
    question: 'Can I share or record a run?',
    answer:
      'Yes. Every model packs into a share link with an optional step bookmark, and anyone with the link can view it. You can also record a run as a 1080p .webm video and save the file.',
  },
  {
    question: 'Is Janut Simulator a discrete-event simulation tool?',
    answer:
      'No. Janut is a deterministic workflow and system logic simulator, not a general-purpose discrete-event simulation engine. It steps tokens through a model and updates state, but it does not include a time-ordered event queue, stochastic distributions, or statistical output analysis. Janut is intended for visual process modeling and step-by-step logic testing.',
  },
  {
    question: 'Can an AI agent build or edit a Janut model?',
    answer:
      'Yes. Janut Simulator has a remote MCP server at /api/mcp. Create a bearer token in Dashboard → MCP access, add the server to your AI client, and the agent can create, validate, and run your flows. You can also paste AI-written scene JSON into the simulator.',
  },
  {
    question: 'Which browsers support Janut Simulator?',
    answer:
      'Janut Simulator runs in current versions of Chrome, Edge, Firefox, and Safari. It needs JavaScript. Video recording uses the browser MediaRecorder API and works best in Chrome and Edge.',
  },
];
