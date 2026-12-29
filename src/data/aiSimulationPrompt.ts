/**
 * Comprehensive system prompt for external AI models (ChatGPT, Claude, Gemini, etc.)
 * to generate valid, error-free Janut Simulator JSON scenes with zero guesswork.
 */

export const AI_EXAMPLE_CHECKOUT_FLOW = {
  id: 'ai-order-discount-example',
  title: 'Order Checkout & Discount',
  subtitle: 'Variables, formula, threshold decision & store',
  description:
    'Declares order variables, computes tax and total with chained formulas, applies a discount above a threshold, saves the sale, and prints a formatted receipt.',
  category: 'Custom',
  flowchartType: 'process',
  variables: [
    {
      id: 'var-tax-rate',
      name: 'taxRate',
      type: 'number',
      initialValue: 0.1,
      description: 'Sales tax rate as a decimal',
    },
    {
      id: 'var-discount-min',
      name: 'discountThreshold',
      type: 'number',
      initialValue: 200,
      description: 'Subtotal required for a discount',
    },
    {
      id: 'var-discount',
      name: 'discount',
      type: 'number',
      initialValue: 0,
      description: 'Discount applied to the order',
    },
  ],
  stateBoundaries: {
    preConditions: ['sales_ledger.balance >= 0', 'taxRate >= 0'],
    postConditions: ['sales_ledger.balance >= 0'],
  },
  invariants: [
    {
      id: 'inv-ledger-non-negative',
      description: 'Sales ledger balance never goes negative',
      evaluate: 'sales_ledger.balance >= 0',
    },
    {
      id: 'inv-discount-non-negative',
      description: 'Discount is never negative',
      evaluate: 'discount >= 0',
    },
  ],
  nodes: [
    {
      id: 'start-1',
      type: 'start_end',
      subType: 'start',
      title: 'Start',
      position: { x: 40, y: 180 },
    },
    {
      id: 'input-order',
      type: 'input_output',
      ioType: 'input',
      resourceType: 'user_entry',
      title: 'Order Entry',
      description: 'Customer enters quantity and unit price',
      declaredVariables: [
        { id: 'dv-1', name: 'qty', type: 'number', initialValue: 5 },
        { id: 'dv-2', name: 'unitPrice', type: 'number', initialValue: 50 },
        { id: 'dv-3', name: 'subtotal', type: 'number', initialValue: 0, expression: 'qty * unitPrice' },
        {
          id: 'dv-4',
          name: 'total',
          type: 'number',
          initialValue: 0,
          expression: 'round(subtotal * (1 + taxRate) * 100) / 100',
        },
      ],
      position: { x: 260, y: 180 },
    },
    {
      id: 'dec-discount',
      type: 'decision',
      ruleType: 'threshold',
      title: 'Eligible for Discount?',
      thresholdVariable: 'subtotal',
      thresholdOperator: '>=',
      thresholdValue: 200,
      thresholdValueExpression: 'discountThreshold',
      trueBranchLabel: 'Discount',
      falseBranchLabel: 'Standard',
      position: { x: 500, y: 180 },
    },
    {
      id: 'proc-discount',
      type: 'process',
      title: 'Apply $25 Discount',
      assignments: [
        { target: 'discount', expression: '25' },
        { target: 'total', expression: 'max(0, total - 25)' },
      ],
      position: { x: 740, y: 80 },
    },
    {
      id: 'proc-standard',
      type: 'process',
      title: 'No Discount',
      assignments: [{ target: 'discount', expression: '0' }],
      position: { x: 740, y: 280 },
    },
    {
      id: 'sales_ledger',
      type: 'data_store',
      storageType: 'relational_db',
      title: 'Sales Ledger',
      unit: '$',
      state: {
        balance: 0,
        recordsCount: 0,
        currency: '$',
      },
      assignments: [
        { target: 'sales_ledger.balance', expression: 'sales_ledger.balance + total' },
        { target: 'sales_ledger.recordsCount', expression: 'sales_ledger.recordsCount + 1' },
      ],
      position: { x: 980, y: 180 },
    },
    {
      id: 'output-receipt',
      type: 'input_output',
      ioType: 'output',
      resourceType: 'receipt',
      title: 'Receipt',
      outputTemplate: 'Order charged ${{total}} (subtotal ${{subtotal}}, discount ${{discount}})',
      position: { x: 1220, y: 180 },
    },
    {
      id: 'end-1',
      type: 'start_end',
      subType: 'end',
      title: 'Done',
      position: { x: 1460, y: 180 },
    },
  ],
  edges: [
    { id: 'e-1', sourceNodeId: 'start-1', sourcePort: 'out', targetNodeId: 'input-order', targetPort: 'in' },
    { id: 'e-2', sourceNodeId: 'input-order', sourcePort: 'out', targetNodeId: 'dec-discount', targetPort: 'in' },
    {
      id: 'e-3',
      sourceNodeId: 'dec-discount',
      sourcePort: 'out_true',
      targetNodeId: 'proc-discount',
      targetPort: 'in',
      label: '>= threshold',
    },
    {
      id: 'e-4',
      sourceNodeId: 'dec-discount',
      sourcePort: 'out_false',
      targetNodeId: 'proc-standard',
      targetPort: 'in',
      label: '< threshold',
    },
    { id: 'e-5', sourceNodeId: 'proc-discount', sourcePort: 'out', targetNodeId: 'sales_ledger', targetPort: 'in' },
    { id: 'e-6', sourceNodeId: 'proc-standard', sourcePort: 'out', targetNodeId: 'sales_ledger', targetPort: 'in' },
    { id: 'e-7', sourceNodeId: 'sales_ledger', sourcePort: 'out', targetNodeId: 'output-receipt', targetPort: 'in' },
    { id: 'e-8', sourceNodeId: 'output-receipt', sourcePort: 'out', targetNodeId: 'end-1', targetPort: 'in' },
  ],
};

export const AI_EXAMPLE_LOOP_AND_PARALLEL = {
  id: 'ai-batch-billing-example',
  title: 'Recurring Billing & Parallel Notify',
  subtitle: 'Loop counter + fork/join concurrency',
  description: 'Charges a monthly fee in a loop, then logs revenue and sends a receipt in parallel.',
  category: 'Custom',
  flowchartType: 'process',
  variables: [
    { id: 'v-months', name: 'months', type: 'number', initialValue: 3 },
    { id: 'v-fee', name: 'monthlyFee', type: 'number', initialValue: 20 },
  ],
  nodes: [
    { id: 'start-b', type: 'start_end', subType: 'start', title: 'Start', position: { x: 40, y: 180 } },
    {
      id: 'loop-billing',
      type: 'loop',
      title: 'Monthly Cycle',
      loopVariable: 'cycle',
      maxIterations: 3,
      maxIterationsExpression: 'months',
      loopCondition: 'revenue_store.recordsCount >= months',
      continueBranchLabel: 'Bill month',
      exitBranchLabel: 'Finished',
      position: { x: 260, y: 180 },
    },
    {
      id: 'proc-charge',
      type: 'process',
      title: 'Charge Fee',
      assignments: [{ target: 'lastCharge', expression: 'monthlyFee' }],
      position: { x: 500, y: 70 },
    },
    {
      id: 'revenue_store',
      type: 'data_store',
      storageType: 'relational_db',
      title: 'Revenue',
      unit: '$',
      state: { balance: 0, recordsCount: 0, currency: '$' },
      assignments: [
        { target: 'revenue_store.balance', expression: 'revenue_store.balance + monthlyFee' },
        { target: 'revenue_store.recordsCount', expression: 'revenue_store.recordsCount + 1' },
      ],
      position: { x: 740, y: 70 },
    },
    {
      id: 'fork-notify',
      type: 'fork_join',
      subType: 'fork',
      threadsCount: 2,
      title: 'Fork',
      position: { x: 740, y: 240 },
    },
    {
      id: 'proc-email',
      type: 'process',
      title: 'Send Invoice Email',
      position: { x: 960, y: 140 },
    },
    {
      id: 'proc-audit',
      type: 'process',
      title: 'Write Audit Log',
      position: { x: 960, y: 340 },
    },
    {
      id: 'join-done',
      type: 'fork_join',
      subType: 'join',
      threadsCount: 2,
      title: 'Join',
      position: { x: 1180, y: 240 },
    },
    {
      id: 'out-summary',
      type: 'input_output',
      ioType: 'output',
      resourceType: 'receipt',
      title: 'Summary',
      outputTemplate: 'Collected ${{revenue_store.balance}} over {{revenue_store.recordsCount}} months',
      position: { x: 1400, y: 240 },
    },
    { id: 'end-b', type: 'start_end', subType: 'end', title: 'End', position: { x: 1620, y: 240 } },
  ],
  edges: [
    { id: 'eb-1', sourceNodeId: 'start-b', sourcePort: 'out', targetNodeId: 'loop-billing', targetPort: 'in' },
    { id: 'eb-2', sourceNodeId: 'loop-billing', sourcePort: 'loop_continue', targetNodeId: 'proc-charge', targetPort: 'in' },
    { id: 'eb-3', sourceNodeId: 'proc-charge', sourcePort: 'out', targetNodeId: 'revenue_store', targetPort: 'in' },
    { id: 'eb-4', sourceNodeId: 'revenue_store', sourcePort: 'out', targetNodeId: 'loop-billing', targetPort: 'in', isLoopBack: true },
    { id: 'eb-5', sourceNodeId: 'loop-billing', sourcePort: 'loop_exit', targetNodeId: 'fork-notify', targetPort: 'in' },
    { id: 'eb-6', sourceNodeId: 'fork-notify', sourcePort: 'out_a', targetNodeId: 'proc-email', targetPort: 'in', isParallelBranch: true },
    { id: 'eb-7', sourceNodeId: 'fork-notify', sourcePort: 'out_b', targetNodeId: 'proc-audit', targetPort: 'in', isParallelBranch: true },
    { id: 'eb-8', sourceNodeId: 'proc-email', sourcePort: 'out', targetNodeId: 'join-done', targetPort: 'in' },
    { id: 'eb-9', sourceNodeId: 'proc-audit', sourcePort: 'out', targetNodeId: 'join-done', targetPort: 'in' },
    { id: 'eb-10', sourceNodeId: 'join-done', sourcePort: 'out', targetNodeId: 'out-summary', targetPort: 'in' },
    { id: 'eb-11', sourceNodeId: 'out-summary', sourcePort: 'out', targetNodeId: 'end-b', targetPort: 'in' },
  ],
};

export const AI_PROMPT_EXAMPLES: Array<{ label: string; idea: string }> = [
  {
    label: 'Inventory alert',
    idea: 'Warehouse checks current stock and reorder level. If stock < reorderLevel, place a replenishment order for reorderQty units, update incoming stock, and emit a purchase notice.',
  },
  {
    label: 'Patient triage',
    idea: 'Clinic records patient pain score and temperature. If temperature >= 39 or pain >= 8 route to urgent care, otherwise standard queue, track queue counts, and output a triage ticket.',
  },
  {
    label: 'Order discount',
    idea: 'Customer places an order with quantity and unit price. Calculate subtotal and 10% tax. If subtotal >= 200 apply a $25 discount. Update the sales store and output a receipt.',
  },
  {
    label: 'Subscription loop',
    idea: 'Bill a subscriber for 6 monthly cycles with a fixed monthly fee and accumulate revenue in a store, then send a summary receipt.',
  },
];

export const AI_BASE_PROMPT = `You are a Janut Simulator scene generator. Convert the user's request into a single valid, runnable Janut Simulator JSON scene.

========================================
1. STRICT OUTPUT RULES
========================================
- Return ONLY a single raw JSON object. No markdown fences (\`\`\`json), no comments, no explanations before or after.
- Use ONLY the exact field names, node types, port names, and enum values defined below.
- Prefer native node types; do not use the legacy aliases "action" or "condition". "entity" is supported for persistent state, but prefer "data_store" for new scenes.
- Every node MUST have a unique non-empty "id", a valid "type", a non-empty "title", and numeric "position": { "x": number, "y": number }.
- Every edge MUST have a unique non-empty "id", valid "sourceNodeId" and "targetNodeId" pointing to existing node ids, and valid "sourcePort" and "targetPort".
- Write variable names in camelCase or snake_case matching /^[A-Za-z_][A-Za-z0-9_]*$/. Do NOT use reserved names: true, false, iteration, amount, token, state, vars, min, max, abs, round, floor, ceil, pow, length, get, set.
- Data store ids used inside expressions should use letters, numbers, and underscores/hyphens (e.g. "sales_ledger"). Always put SPACES around the subtraction operator: write "a - b", NEVER "a-b".

========================================
2. TOP-LEVEL SCENE SCHEMA
========================================
{
  "id": string,                    // required, kebab-case slug
  "title": string,                 // required, concise name
  "subtitle": string,              // required, short summary
  "description": string,           // required, 1-2 sentences
  "category": "Custom",            // required, non-empty string
  "flowchartType": "process" | "swimlane" | "dfd" | "system", // required
  "variables": [                   // optional scene-level input variables
    {
      "id": string,
      "name": string,              // valid identifier, e.g. "taxRate"
      "type": "number" | "string" | "boolean" | "object" | "list",
      "initialValue": number | string | boolean | object | array, // "object" holds JSON objects; "list" holds JSON arrays of primitive values
      "expression"?: string,       // optional formula evaluated at initialization
      "description"?: string
    }
  ],
  "swimlanes": [                   // optional, only when flowchartType is "swimlane"
    { "id": string, "name": string, "role": string, "color": "#2563eb", "y": number, "height": number }
  ],
  "stateBoundaries": {             // optional pre/post-conditions
    "preConditions": string[],     // boolean expressions checked at start (e.g. "ledger.balance >= 0")
    "postConditions": string[]     // boolean expressions checked at end
  },
  "invariants": [                  // optional live rules checked on EVERY step
    { "id": string, "description": string, "evaluate": string } // boolean expression
  ],
  "nodes": FlowNode[],             // required
  "edges": FlowEdge[]              // required
}

========================================
3. NODE TYPES & REQUIRED FIELDS
========================================
Common optional fields on ALL nodes:
- "description"?: string
- "swimlaneId"?: string          // must match a swimlanes[].id when using swimlanes
- "unit"?: string                // e.g. "$", "units", "pts"
- "assignments"?: [{ "target": string, "expression": string }]
  - target can be a variable name ("discount") OR a store field ("sales_ledger.balance").

Exact node definitions:

A) start_end
   - Required: "subType": "start" | "end"
   - Optional: "stateConstraint": string

B) actor (role/initiator)
   - Required: "role": string, "avatarColor": string (hex, e.g. "#2563eb")

C) input_output
   - Required: "ioType": "input" | "output"
   - Required: "resourceType": "user_entry" | "api_payload" | "document" | "receipt" | "sensor_data"
   - NEVER include "valueAmount", "unit", or "valueExpression" on "input_output" nodes — inputs strictly declare variables, outputs format templates.
   - Optional on "input":
     - "declaredVariables": VariableDeclaration[]  // declares ANY number of variables; earlier items can be used in later items' "expression" (chained formulas!).
     - CRITICAL: declare each variable name ONCE in the whole scene. A name goes in the top-level "variables" array or in ONE input node's "declaredVariables", never in both, and never in two nodes. For example, if "variables" already has "purchaseOrderValue", do NOT declare it again in an input node.
   - Optional on "output":
     - "outputTemplate": string    // supports {{variableName}} or {{storeId.field}} or {{expression}}

D) process (sequential multi-operation step)
   - Primary field: "assignments": [{ "target": string, "expression": string }, ...]
     - Operations run strictly in order top-to-bottom; later operations can use values computed by earlier ones.
     - "target" can be a variable name (e.g. "subtotal", "total") or a store field ("<storeId>.<field>").
   - Avoid legacy "valueAmount" / "currency" on generic process nodes; use explicit operations referencing variables instead.

E) decision (branching)
   - Required: "ruleType": "binary_branch" | "threshold" | "percentage_split" | "multi_way"
   - For "binary_branch":
     - Combine ANY number of variables/conditions using "conditions" (structured AND/OR builder) AND/OR "conditionExpression" (e.g. "score >= 680 && ratio <= 0.4 || isVip == true").
     - Optional structured "conditions": [{ "id": string, "left": string, "operator": ">=" | "<=" | "==" | "!=" | ">" | "<", "right": string, "combinator"?: "AND" | "OR", "openParens"?: number, "closeParens"?: number }]  // combinator joins with the previous clause (ignored on index 0); openParens/closeParens group clauses with "(" and ")" (must stay balanced)
     - "trueBranchLabel"?: string, "falseBranchLabel"?: string
     - Outgoing edge ports: "out_true" and "out_false"
   - For "threshold":
     - "thresholdVariable": string    (variable name OR "<storeId>.<field>")
     - "thresholdOperator": ">=" | "<=" | "==" | ">" | "<"
     - "thresholdValue": number
     - "thresholdValueExpression"?: string  (optional variable/formula to compare against instead of fixed number)
     - Optional "conditions" array (same shape as above) to combine multiple attributes with AND/OR
     - "trueBranchLabel"?: string, "falseBranchLabel"?: string
     - Outgoing edge ports: "out_true" and "out_false"
   - For "percentage_split":
     - "splitPercentageA": number (0-100), "splitPercentageB": number (100 - A)
     - "splitPercentageAExpression"?: string (optional variable/formula for branch A %)
     - "branchALabel"?: string, "branchBLabel"?: string
     - Outgoing edge ports: "out_a" and "out_b"
   - For "multi_way":
     - Do NOT set "conditionExpression" on the node.
     - Put "condition": string on each outgoing edge (and "isDefault": true on the fallback edge).
     - Outgoing edge ports can be "out", "out_true", "out_false", "out_a", or "out_b".

F) loop (iteration)
   - Required: "loopVariable": string, "maxIterations": number, "loopCondition": string
   - CRITICAL: "loopCondition" is an EXIT condition — when it evaluates to TRUE, the loop EXITS via "loop_exit". When FALSE (and below "maxIterations"), it runs the body via "loop_continue". Note that "iteration" starts at 1 on the first visit, so to run N times write "iteration > N" OR check a counter store like "ledger.recordsCount >= N". Use an empty string when the loop should run only according to its max iteration count.
   - Optional: "maxIterationsExpression": string (variable/formula overriding maxIterations)
   - Optional: "continueBranchLabel": string, "exitBranchLabel": string
   - Outgoing edge ports: "loop_continue" (body) and "loop_exit" (after loop)
   - IMPORTANT: The end of the loop body MUST connect back to the loop node's "in" port with "isLoopBack": true.

G) fork_join (parallel concurrency)
   - Required: "subType": "fork" | "join", "threadsCount": number (usually 2)
   - Fork outgoing edge ports: "out_a" and "out_b" with "isParallelBranch": true.
   - Both parallel branches MUST converge into the matching join node's "in" port.
   - CRITICAL JOIN RULE: a join waits until EVERY incoming edge brings a token. Give the join exactly ONE incoming edge per parallel branch.
   - NEVER connect two alternatives (for example a success path and a failure path) into the same join. Only one alternative fires, so the join waits forever and the run stops at the join.
   - Keep each branch a straight line: fork -> process -> store -> join. Put the decision that checks success or failure AFTER the join, not before it.
   - Example: fork -> (branch A: prepare documents -> shipping records) and (branch B: create invoice -> financial records) -> join -> "All requirements met?" decision.
   - To keep counters correct when a branch can fail, use a boolean as a number: { "target": "records.prepared", "expression": "records.prepared + preparedOk" }.

H) data_store (persistent state)
   - Required: "storageType": "relational_db" | "document_store" | "in_memory" | "escrow" | "campaign" | "bank_account" | "platform_treasury"
   - Required: "state": object containing ONLY domain-appropriate initial fields (number, string, or boolean), or {} if populated later.
     - Do NOT add monetary fields like "balance", "goal", or "currency" unless the user's scenario is actually about money!
     - Examples: { "stock": 40, "capacity": 100, "status": "ok" } for inventory; { "urgentCount": 0, "standardCount": 0 } for triage; { "passed": 0, "failed": 0 } for QA.
   - IMPORTANT: Connect every data_store node inside the flow with incoming and outgoing edges (no floating/orphan stores).
   - IMPORTANT: Always use explicit "assignments" to update custom state fields when a token visits the store (e.g. { "target": "warehouse.stock", "expression": "warehouse.stock + reorderQty" }). Without assignments, the engine only adds token.amount to "balance".

I) entity (backward-compatible persistent state node)
   - Required: "storageType" and "state", with the same fields and connection rules as "data_store".
   - Prefer "data_store" unless the user specifically asks for an entity node.

J) http_request (outbound API call)
   - Required: "request": object with:
     - "method": "GET" | "POST" | "PUT" | "PATCH" | "DELETE"
     - "url": string  // full http:// or https:// address; may contain {{variable}} placeholders
     - "timeoutMs": number between 1000 and 60000 (use 10000 when unsure)
     - "responseFormat": "auto" | "json" | "text"
     - "responseVariable": string  // identifier that receives the response object, e.g. "response"
     - Optional: "headers": [{ "key": string, "value": string }]  // values may use {{var}}
     - Optional: "queryParams": [{ "key": string, "value": string }]
     - Optional: "bodyMode": "none" | "json" | "text" | "form" and "body": string (JSON body may use {{var}})
     - Optional: "auth": { "mode": "none" | "bearer" | "basic" | "api_key", "credentialRef": string, "username"?: string, "headerName"?: string }
     - Optional: "mock": { "enabled": boolean, "status": number, "body": string }
     - Optional: "failOnHttpError": boolean
   - SECURITY: NEVER write a token, password or API key in the scene. Set "auth.mode" and a "credentialRef" name only; the user stores the secret in the app.
   - SECURITY: NEVER set the "Authorization", "Cookie" or "X-Api-Key" header directly. Use "auth".
   - Security: localhost and private network addresses (127.x, 10.x, 192.168.x, 172.16-31.x) are blocked at run time.
   - For demos or tests where no API exists, set "mock.enabled": true with a realistic "status" and "body" so the flow still runs offline.
   - Response access in later nodes: <responseVariable>.status (number), <responseVariable>.ok (boolean), <responseVariable>.body.<field> (parsed JSON).
   - Outgoing edge ports: in, out

========================================
4. VALID PORTS
========================================
Allowed port strings ONLY: "in", "out", "out_a", "out_b", "out_true", "out_false", "loop_continue", "loop_exit".
- start_end (start): out
- start_end (end): in
- actor, input_output, process, data_store, http_request, fork_join (join): in, out
- decision (binary_branch / threshold): in, out_true, out_false
- decision (percentage_split): in, out_a, out_b
- fork_join (fork): in, out_a, out_b
- loop: in, loop_continue, loop_exit

========================================
5. EXPRESSION LANGUAGE
========================================
- Literals: numbers (10, 0.15), strings ("approved"), booleans (true, false)
- Math: +  -  *  /  %  (always put spaces around "-", e.g. "total - 25")
- Comparisons: ==  !=  <  <=  >  >=
- Logic: &&  ||  !
- Functions: min(...), max(...), abs(x), round(x), floor(x), ceil(x), pow(a, b)
- List functions: length(list), get(list, index), set(list, index, value). Lists are zero-indexed; get/set require an existing integer index, and set returns a new list.
- NO conditional operator: there is NO "? :" and NO "if". An expression with "?" or ":" is an error and the step fails at run time.
  - A boolean counts as 1 (true) or 0 (false) in math. That is how you count conditionally:
    - Count successes: "count + (status == \"ok\")"
    - Add money only when paid: "revenue + amount * (paid == true)"
    - Add a penalty when late: "fee + 5 * (daysLate > 3)"
  - To pick a value by condition, use a decision node with two process nodes, not an expression.
- Identifiers:
  - Scene or Input variable: varName  (e.g. subtotal, taxRate, discount)
  - Store field: <storeId>.<field>  (e.g. sales_ledger.balance, sales_ledger.recordsCount)
  - HTTP response field: <responseVariable>.status / .ok / .body.<field>  (e.g. response.status >= 200 && response.ok == true)
  - Token amount: token.amount  (or amount)
  - Current loop iteration: iteration
- Output templates ("outputTemplate"): wrap any expression in double braces: "Total: \${{total}}, Status: {{status}}"

========================================
6. LAYOUT & TOPOLOGY RULES
========================================
- Include exactly ONE start_end node with subType "start" and at least ONE start_end node with subType "end".
- Every non-start node must be reachable from the start node. No disconnected nodes.
- Lay nodes out cleanly left to right: x = 40, 260, 500, 740, 980, 1220, 1460...
- Center main row around y = 180. Offset upper/lower parallel or decision branches to y = 70..80 and y = 280..290.
- For swimlane scenes, align node y positions inside their assigned lane (lane y .. lane y + height).
- Make the simulation meaningful: use variables on input_output ("declaredVariables"), formulas in "expression"/"valueExpression", real state updates in "assignments", dynamic "outputTemplate" on outputs, and testable boolean "invariants".

========================================
7. SELF-CHECK BEFORE RETURNING
========================================
1. Output is pure valid JSON (no trailing commas, no comments, no markdown fences).
2. Every id (nodes, edges, variables, invariants) is unique.
3. Every edge's sourceNodeId and targetNodeId match an existing node id.
4. Every port string is in the allowed list and matches the source node's type/ruleType.
5. Every variable referenced in an expression is declared in "variables" or an earlier "declaredVariables" array.
6. Every store field referenced as "<storeId>.<field>" exists in that data_store node's "state" object (or is initialized by an assignment before reading).
7. Subtraction uses spaces ("a - b").
8. No "input_output" node uses "valueAmount", "unit", or "valueExpression" — all inputs declare variables in "declaredVariables" and all outputs use "outputTemplate".
9. Every "process" node performs calculations/state changes via sequential "assignments" (multiple operations allowed in order).
10. Every "data_store" uses domain-appropriate "state" fields (no forced "balance", "goal", or "currency" for non-monetary flows) and explicit "assignments" for updates.
11. Every "http_request" node has a valid "request" object with method, URL, timeoutMs, responseFormat and responseVariable. No secret appears in the scene, and no Authorization/Cookie/X-Api-Key header is set directly.
12. No variable name is declared twice. Each name appears in either "variables" or one node's "declaredVariables", never in both and never in two nodes.
13. No expression contains "? :" or "if". Conditional counts use a boolean as 1 or 0, for example "failedCount + (status == \"failed\")".
14. Every fork_join node with subType "join" has exactly one incoming edge per parallel branch. No decision sends two alternatives into the same join, and every branch is a straight line (process -> store -> join).
15. Every branch reaches the matching join, and the join reaches the next node. A run must end at an end node.

========================================
8. VERIFIED EXAMPLE 1 — VARIABLES, FORMULAS, THRESHOLD DECISION, STORE, TEMPLATE & INVARIANTS
========================================
${JSON.stringify(AI_EXAMPLE_CHECKOUT_FLOW, null, 2)}

========================================
9. VERIFIED EXAMPLE 2 — LOOP + FORK/JOIN PARALLEL BRANCHES
========================================
${JSON.stringify(AI_EXAMPLE_LOOP_AND_PARALLEL, null, 2)}

========================================
USER REQUEST
========================================
Build a complete, realistic, error-free Janut Simulator JSON scene for the following request:
`;

export function buildAiPrompt(idea: string): string {
  return `${AI_BASE_PROMPT}${idea.trim() || 'Describe your flow here.'}`;
}

/** Strips optional outer ```json ... ``` markdown fences if an AI includes them despite instructions. */
export function extractJsonFromAiResponse(raw: string): string {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  if (fenced) return fenced[1].trim();
  return trimmed;
}
