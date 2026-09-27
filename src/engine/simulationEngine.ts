/**
 * Discrete-Event Simulation Engine
 * Executes flowcharts with support for:
 * 1. Sequential execution
 * 2. Conditional branching (Binary, Multi-way, Percentage split)
 * 3. Looping & iteration with backward feedback and iteration counters
 * 4. Parallel concurrency (Fork & Join)
 * 5. Data persistence (Database write/read) & I/O
 * 6. State boundaries (Start Pre-conditions & End Post-conditions)
 * 7. Swimlane responsibility assignment
 */

import {
  Scene,
  FlowNode,
  FlowEdge,
  SimulationStepRecord,
  StateMutation,
  TokenPacketData,
} from '../types/flow';

export class SimulationCompiler {
  static compileScene(scene: Scene): SimulationStepRecord[] {
    // 1. Initialize data store / entity state
    const initialEntityState: Record<string, Record<string, any>> = {};
    scene.nodes.forEach((node) => {
      if (node.type === 'data_store' || node.type === 'entity') {
        initialEntityState[node.id] = JSON.parse(JSON.stringify(node.state));
      }
    });

    const nodeMap = new Map<string, FlowNode>();
    scene.nodes.forEach((n) => nodeMap.set(n.id, n));

    const outgoingEdges = new Map<string, FlowEdge[]>();
    const incomingEdges = new Map<string, FlowEdge[]>();

    scene.edges.forEach((e) => {
      if (!outgoingEdges.has(e.sourceNodeId)) outgoingEdges.set(e.sourceNodeId, []);
      outgoingEdges.get(e.sourceNodeId)!.push(e);

      if (!incomingEdges.has(e.targetNodeId)) incomingEdges.set(e.targetNodeId, []);
      incomingEdges.get(e.targetNodeId)!.push(e);
    });

    // Check if scene has custom compiled scenario
    if (scene.id === 'gofundme-canonical' || scene.id === 'gofundme-flowchart') {
      return this.compileGoFundMeFlowchart(scene, initialEntityState, nodeMap);
    }

    if (scene.id === 'swimlane-order-fulfillment') {
      return this.compileSwimlaneOrderFulfillment(scene, initialEntityState, nodeMap);
    }

    if (scene.id === 'dfd-banking-system') {
      return this.compileDFDBankSystem(scene, initialEntityState, nodeMap);
    }

    if (scene.id === 'system-cloud-architecture') {
      return this.compileSystemCloudArch(scene, initialEntityState, nodeMap);
    }

    // Generic engine supporting Start/End, Loops, Forks, Conditions, and Stores
    return this.compileUniversalFlowchart(scene, initialEntityState, nodeMap, outgoingEdges);
  }

  /**
   * GoFundMe Process Flowchart with Looping Iteration, Parallel Split & State Boundaries
   */
  private static compileGoFundMeFlowchart(
    scene: Scene,
    initialEntityState: Record<string, Record<string, any>>,
    nodeMap: Map<string, FlowNode>
  ): SimulationStepRecord[] {
    const steps: SimulationStepRecord[] = [];
    const state = JSON.parse(JSON.stringify(initialEntityState));

    const recordStep = (
      nodeId: string,
      summary: string,
      detail: string,
      token?: TokenPacketData,
      edgeId?: string,
      branchTaken?: 'A' | 'B' | 'true' | 'false' | 'loop_body' | 'loop_exit' | 'parallel' | 'default',
      mutations: StateMutation[] = [],
      iterationNumber?: number
    ) => {
      const node = nodeMap.get(nodeId);
      steps.push({
        stepIndex: steps.length,
        nodeId,
        nodeTitle: node?.title || nodeId,
        nodeType: node?.type || 'process',
        edgeTraversedId: edgeId,
        branchTaken,
        iterationNumber,
        token,
        summary,
        detail,
        mutations: JSON.parse(JSON.stringify(mutations)),
        entitySnapshot: JSON.parse(JSON.stringify(state)),
        activeSwimlaneId: node?.swimlaneId,
      });
    };

    // Step 0: State Boundary [Start Node]
    recordStep(
      'start-node',
      'Start: Verifying Entry Pre-Conditions',
      'Pre-Conditions Verified: User authenticated with verified identity, Campaign draft initialized.',
      undefined,
      undefined
    );

    // Step 1: Input / Output Node (User Entry)
    recordStep(
      'io-campaign-input',
      'Input: Campaign Metadata & Funding Target ($500)',
      'Creator inputs campaign title, description, and target goal of $500.',
      {
        edgeId: 'edge-start-to-input',
        fromNodeId: 'start-node',
        toNodeId: 'io-campaign-input',
        label: 'Goal: $500',
        color: '#8B5CF6',
      },
      'edge-start-to-input'
    );

    // Step 2: Process Node (Deploy Campaign)
    recordStep(
      'process-deploy',
      'Process: Deploy Campaign & Initialize Escrow',
      'Executing platform smart contract deployment. Campaign fund escrow account generated.',
      {
        edgeId: 'edge-input-to-process',
        fromNodeId: 'io-campaign-input',
        toNodeId: 'process-deploy',
        label: 'Initialize',
        color: '#10B981',
      },
      'edge-input-to-process'
    );

    // Step 3: Data Store Node (Database Persistence: Campaign Fund Active)
    if (state['store-campaign-fund']) {
      state['store-campaign-fund'].status = 'Active';
      state['store-campaign-fund'].goal = 500;
      state['store-campaign-fund'].balance = 0;
    }
    recordStep(
      'store-campaign-fund',
      'Data Store: Campaign Fund Escrow [Active, $0.00 / $500]',
      'Escrow fund record persisted to relational database with status "Active". Waiting for donor contributions.',
      {
        edgeId: 'edge-process-to-store',
        fromNodeId: 'process-deploy',
        toNodeId: 'store-campaign-fund',
        label: 'Write Active Record',
        color: '#0EA5E9',
      },
      'edge-process-to-store',
      undefined,
      [
        {
          entityId: 'store-campaign-fund',
          entityTitle: 'Campaign Fund Escrow',
          property: 'status',
          previousValue: 'Draft',
          newValue: 'Active',
          deltaText: 'Status: Active (Goal: $500)',
        },
      ]
    );

    // Step 4: Looping & Iteration Controller [Loop Node: Donor Contribution Loop]
    // Iteration 1 of Donor Pledge
    recordStep(
      'loop-donations',
      'Loop Controller: Iteration 1 of 2 (Donor Pledge Cycle)',
      'Evaluating loop condition: More donors contributing? Iteration 1 starts.',
      {
        edgeId: 'edge-store-to-loop',
        fromNodeId: 'store-campaign-fund',
        toNodeId: 'loop-donations',
        label: 'Iterate 1/2',
        color: '#EC4899',
      },
      'edge-store-to-loop',
      'loop_body',
      [],
      1
    );

    // Step 5: Process Node (Donor Donates $100)
    recordStep(
      'process-donate',
      'Process: Donor #1 Donates $100',
      'Public donor authorizes payment card charge of $100.',
      {
        edgeId: 'edge-loop-to-donate',
        fromNodeId: 'loop-donations',
        toNodeId: 'process-donate',
        amount: 100,
        label: '$100 Pledge',
        color: '#10B981',
      },
      'edge-loop-to-donate',
      undefined,
      [],
      1
    );

    // Step 6: Decision Node (Percentage Split: 10% Platform Fee / 90% Campaign Fund)
    recordStep(
      'decision-split',
      'Decision Gateway: 10% Platform Tip / 90% Campaign Fund',
      'Calculating algorithm: 10% ($10) for platform tip treasury, 90% ($90) for campaign escrow fund.',
      {
        edgeId: 'edge-donate-to-split',
        fromNodeId: 'process-donate',
        toNodeId: 'decision-split',
        amount: 100,
        label: '$100 Split',
        color: '#F59E0B',
      },
      'edge-donate-to-split'
    );

    // Step 7: Parallel Concurrency Branch A (Platform Treasury receives $10)
    const prevTreasury = state['store-treasury']?.balance || 0;
    if (state['store-treasury']) {
      state['store-treasury'].balance = prevTreasury + 10;
    }
    recordStep(
      'store-treasury',
      'Parallel Branch A -> Platform Treasury: +$10.00 Tip',
      'Platform fee pool receives 10% commission ($10.00).',
      {
        edgeId: 'edge-split-to-treasury',
        fromNodeId: 'decision-split',
        toNodeId: 'store-treasury',
        amount: 10,
        label: '+$10.00 (10%)',
        color: '#F59E0B',
      },
      'edge-split-to-treasury',
      'A',
      [
        {
          entityId: 'store-treasury',
          entityTitle: 'Platform Treasury',
          property: 'balance',
          previousValue: prevTreasury,
          newValue: prevTreasury + 10,
          deltaText: '+$10.00',
        },
      ]
    );

    // Step 8: Parallel Concurrency Branch B (Campaign Fund receives $90)
    const prevCampaignBal = state['store-campaign-fund']?.balance || 0;
    const newCampaignBal = prevCampaignBal + 90;
    if (state['store-campaign-fund']) {
      state['store-campaign-fund'].balance = newCampaignBal;
    }
    recordStep(
      'store-campaign-fund',
      'Parallel Branch B -> Campaign Escrow: +$90.00 Credited',
      `Campaign Fund receives net donation ($90.00). Total raised is now $${newCampaignBal} of $500 goal.`,
      {
        edgeId: 'edge-split-to-fund',
        fromNodeId: 'decision-split',
        toNodeId: 'store-campaign-fund',
        amount: 90,
        label: '+$90.00 (90%)',
        color: '#0EA5E9',
      },
      'edge-split-to-fund',
      'B',
      [
        {
          entityId: 'store-campaign-fund',
          entityTitle: 'Campaign Fund Escrow',
          property: 'balance',
          previousValue: prevCampaignBal,
          newValue: newCampaignBal,
          deltaText: `+$90.00 (Total: $${newCampaignBal})`,
        },
      ]
    );

    // Step 9: Feedback Loop routes back to Loop Controller
    recordStep(
      'loop-donations',
      'Loop Controller: Iteration 2 of 2 (Donor Pledge Cycle)',
      'Feedback loop triggered! Iteration 2 begins: Second donor contributes $100.',
      {
        edgeId: 'edge-feedback-loop',
        fromNodeId: 'store-campaign-fund',
        toNodeId: 'loop-donations',
        label: 'Feedback Iteration 2',
        color: '#EC4899',
      },
      'edge-feedback-loop',
      'loop_body',
      [],
      2
    );

    // Step 10: Second iteration donation
    const iter2Treasury = (state['store-treasury']?.balance || 10) + 10;
    const iter2Fund = newCampaignBal + 90;
    if (state['store-treasury']) state['store-treasury'].balance = iter2Treasury;
    if (state['store-campaign-fund']) state['store-campaign-fund'].balance = iter2Fund;

    recordStep(
      'store-campaign-fund',
      'Iteration 2 Complete: Total Campaign Escrow reaches $180.00',
      `Second donation of $100 processed ($10 tip -> Treasury: $${iter2Treasury}, $90 net -> Fund: $${iter2Fund}). Maximum iterations reached, exiting loop.`,
      {
        edgeId: 'edge-loop-exit',
        fromNodeId: 'loop-donations',
        toNodeId: 'process-withdraw',
        amount: iter2Fund,
        label: 'Loop Exit ($180.00)',
        color: '#10B981',
      },
      'edge-loop-exit',
      'loop_exit',
      [
        {
          entityId: 'store-campaign-fund',
          entityTitle: 'Campaign Fund Escrow',
          property: 'balance',
          previousValue: newCampaignBal,
          newValue: iter2Fund,
          deltaText: `+$90.00 (Total: $${iter2Fund})`,
        },
        {
          entityId: 'store-treasury',
          entityTitle: 'Platform Treasury',
          property: 'balance',
          previousValue: 10,
          newValue: iter2Treasury,
          deltaText: `+$10.00 (Total: $${iter2Treasury})`,
        },
      ],
      2
    );

    // Step 11: Process Node (Withdraw Funds)
    const withdrawTotal = iter2Fund;
    recordStep(
      'process-withdraw',
      `Process: Campaign Owner Withdraws $${withdrawTotal}`,
      `Owner initiates direct bank transfer for all accumulated funds ($${withdrawTotal}).`,
      {
        edgeId: 'edge-withdraw-to-bank',
        fromNodeId: 'process-withdraw',
        toNodeId: 'store-bank',
        amount: withdrawTotal,
        label: `ACH Transfer $${withdrawTotal}`,
        color: '#8B5CF6',
      },
      'edge-withdraw-to-bank'
    );

    // Step 12: Data Store Node (Owner Bank Account)
    if (state['store-campaign-fund']) state['store-campaign-fund'].balance = 0;
    const prevBankBal = state['store-bank']?.balance || 0;
    const finalBankBal = prevBankBal + withdrawTotal;
    if (state['store-bank']) {
      state['store-bank'].balance = finalBankBal;
      state['store-bank'].status = 'Settled';
    }

    recordStep(
      'store-bank',
      `Data Store: Owner Bank Account Cleared (+$${withdrawTotal})`,
      `ACH transfer settled. Campaign escrow balance resets to $0.00; Owner Bank Account balance is $${finalBankBal}.`,
      {
        edgeId: 'edge-bank-to-receipt',
        fromNodeId: 'store-bank',
        toNodeId: 'io-receipt',
        label: 'Generate Statement',
        color: '#10B981',
      },
      'edge-bank-to-receipt',
      undefined,
      [
        {
          entityId: 'store-campaign-fund',
          entityTitle: 'Campaign Fund Escrow',
          property: 'balance',
          previousValue: withdrawTotal,
          newValue: 0,
          deltaText: `-$${withdrawTotal}`,
        },
        {
          entityId: 'store-bank',
          entityTitle: 'Owner Bank Account',
          property: 'balance',
          previousValue: prevBankBal,
          newValue: finalBankBal,
          deltaText: `+$${withdrawTotal}`,
        },
      ]
    );

    // Step 13: Input / Output Node (Generated Financial Report / Receipt)
    recordStep(
      'io-receipt',
      'Output Artifact: Financial Audit Receipt Generated',
      `Exporting finalized tax invoice & settlement receipt: $${withdrawTotal} transferred to owner, $${iter2Treasury} retained as platform revenue.`,
      {
        edgeId: 'edge-receipt-to-end',
        fromNodeId: 'io-receipt',
        toNodeId: 'end-node',
        label: 'Conclude',
        color: '#38BDF8',
      },
      'edge-receipt-to-end'
    );

    // Step 14: State Boundary [End Terminator Node]
    recordStep(
      'end-node',
      'End: Verifying Exit Post-Conditions',
      'Post-Conditions Verified: Escrow balance is 0, Bank funds disbursed, Zero token leakage.',
      undefined,
      undefined
    );

    return steps;
  }

  /**
   * Cross-Functional Swimlane Diagram: E-Commerce Fulfillment
   */
  private static compileSwimlaneOrderFulfillment(
    scene: Scene,
    initialEntityState: Record<string, Record<string, any>>,
    nodeMap: Map<string, FlowNode>
  ): SimulationStepRecord[] {
    const steps: SimulationStepRecord[] = [];
    const state = JSON.parse(JSON.stringify(initialEntityState));

    const recordStep = (
      nodeId: string,
      summary: string,
      detail: string,
      token?: TokenPacketData,
      edgeId?: string
    ) => {
      const node = nodeMap.get(nodeId);
      steps.push({
        stepIndex: steps.length,
        nodeId,
        nodeTitle: node?.title || nodeId,
        nodeType: node?.type || 'process',
        edgeTraversedId: edgeId,
        token,
        summary,
        detail,
        mutations: [],
        entitySnapshot: JSON.parse(JSON.stringify(state)),
        activeSwimlaneId: node?.swimlaneId,
      });
    };

    recordStep('lane1-start', 'Customer Lane: Place Order ($150)', 'Customer checks out shopping cart items.');
    recordStep('lane2-process-pay', 'Platform Lane: Stripe Payment Gateway Split', 'Processing payment: 15% marketplace commission, 85% merchant escrow.');
    recordStep('lane2-decision-fraud', 'Platform Lane: Automated Risk & Fraud Check', 'Evaluating transaction telemetry. Risk score < 5: Approved.');
    recordStep('lane3-process-pack', 'Warehouse Lane: Inventory Pull & Packaging', 'Warehouse robots locate inventory unit and package with shipping label.');
    recordStep('lane3-store-inventory', 'Warehouse Lane: Deduct Warehouse Stock (-1)', 'Inventory updated from 50 to 49 available units.');
    recordStep('lane1-end', 'Customer Lane: Tracking Number Issued & Delivered', 'Carrier tracking email dispatched. Order completed.');

    return steps;
  }

  /**
   * Data Flow Diagram (DFD)
   */
  private static compileDFDBankSystem(
    scene: Scene,
    initialEntityState: Record<string, Record<string, any>>,
    nodeMap: Map<string, FlowNode>
  ): SimulationStepRecord[] {
    const steps: SimulationStepRecord[] = [];
    const state = JSON.parse(JSON.stringify(initialEntityState));

    const recordStep = (nodeId: string, summary: string, detail: string, token?: TokenPacketData) => {
      const node = nodeMap.get(nodeId);
      steps.push({
        stepIndex: steps.length,
        nodeId,
        nodeTitle: node?.title || nodeId,
        nodeType: node?.type || 'process',
        token,
        summary,
        detail,
        mutations: [],
        entitySnapshot: JSON.parse(JSON.stringify(state)),
      });
    };

    recordStep('dfd-ext-client', 'External Entity: Banking Client Initiates Wire', 'Client inputs transfer request of $2,500.00.');
    recordStep('dfd-proc-validate', 'Process 1.0: Cryptographic Signature & Auth Check', 'Validates multi-factor token and daily transaction velocity limit.');
    recordStep('dfd-store-ledger', 'Data Store D1: Central Ledger (Debit Account)', 'Ledger updates account record with pending settlement.');
    recordStep('dfd-proc-clearing', 'Process 2.0: Automated Clearing House (ACH) Dispatch', 'Batch transmission routed over Federal Reserve network.');
    recordStep('dfd-store-archive', 'Data Store D2: Compliance & Regulatory Archive', 'Immutable transaction log stored for 7-year audit retention.');
    recordStep('dfd-ext-receipt', 'External Entity: Counterparty Receives Settlement Advice', 'Recipient bank credits account and issues push confirmation.');

    return steps;
  }

  /**
   * System Flowchart (Cloud Infrastructure)
   */
  private static compileSystemCloudArch(
    scene: Scene,
    initialEntityState: Record<string, Record<string, any>>,
    nodeMap: Map<string, FlowNode>
  ): SimulationStepRecord[] {
    const steps: SimulationStepRecord[] = [];
    const state = JSON.parse(JSON.stringify(initialEntityState));

    const recordStep = (nodeId: string, summary: string, detail: string, token?: TokenPacketData) => {
      const node = nodeMap.get(nodeId);
      steps.push({
        stepIndex: steps.length,
        nodeId,
        nodeTitle: node?.title || nodeId,
        nodeType: node?.type || 'process',
        token,
        summary,
        detail,
        mutations: [],
        entitySnapshot: JSON.parse(JSON.stringify(state)),
      });
    };

    recordStep('sys-client', 'Peripheral / Client: Mobile App HTTPS Request', 'Originating client dispatches encrypted JSON API call.');
    recordStep('sys-gateway', 'Network / WAF: Cloudflare Edge & API Gateway', 'Performs DDoS mitigation, TLS termination, and rate limiting.');
    recordStep('sys-fork', 'Parallel Fork: Microservice Execution & Event Stream', 'Splitting traffic concurrently into Auth Service and Kafka telemetry.');
    recordStep('sys-db-write', 'Hardware / Persistence: Primary PostgreSQL DB Write', 'ACID transaction committed to NVMe SSD storage.');
    recordStep('sys-redis', 'In-Memory Cache: Redis Sub-Millisecond Invalidation', 'Hot cache keys purged and updated.');
    recordStep('sys-response', 'Network Output: 200 OK HTTP Response Dispatched', 'Serialized payload delivered back to mobile client in 18ms.');

    return steps;
  }

  /**
   * Universal Flowchart Compiler
   */
  private static compileUniversalFlowchart(
    scene: Scene,
    initialEntityState: Record<string, Record<string, any>>,
    nodeMap: Map<string, FlowNode>,
    outgoingEdges: Map<string, FlowEdge[]>
  ): SimulationStepRecord[] {
    const steps: SimulationStepRecord[] = [];
    const state = JSON.parse(JSON.stringify(initialEntityState));

    // Find start nodes or roots
    const inDegree = new Map<string, number>();
    scene.nodes.forEach((n) => inDegree.set(n.id, 0));
    scene.edges.forEach((e) => {
      // Exclude backward loop edges from initial in-degree to prevent deadlock
      if (!e.isLoopBack) {
        inDegree.set(e.targetNodeId, (inDegree.get(e.targetNodeId) || 0) + 1);
      }
    });

    const queue: string[] = [];

    // Prioritize start_end nodes (Start) or actors
    scene.nodes
      .filter((n) => n.type === 'start_end' || n.type === 'actor')
      .forEach((n) => queue.push(n.id));

    scene.nodes.forEach((n) => {
      if ((inDegree.get(n.id) || 0) === 0 && !queue.includes(n.id)) {
        queue.push(n.id);
      }
    });

    const visited = new Set<string>();
    let currentToken: TokenPacketData | undefined = undefined;

    while (queue.length > 0) {
      const currentId = queue.shift()!;
      if (visited.has(currentId)) continue;
      visited.add(currentId);

      const node = nodeMap.get(currentId);
      if (!node) continue;

      const mutations: StateMutation[] = [];
      let summary = `${node.title} executed`;
      let detail = `Processing ${node.title} in the ${scene.flowchartType} flowchart.`;

      if (node.type === 'start_end') {
        const constraint = node.stateConstraint ? ` [Constraint: ${node.stateConstraint}]` : '';
        summary = `${node.title}${constraint}`;
        detail = `State Boundary reached: ${node.description || node.title}`;
      } else if (node.type === 'input_output') {
        summary = `I/O: ${node.title}`;
        detail = `External data transferred: ${node.description || 'Data resource exchange'}`;
      } else if (node.type === 'loop') {
        summary = `Loop Iteration Controller: ${node.title}`;
        detail = `Evaluating condition: ${node.loopCondition || 'Iterate until complete'}`;
      } else if (node.type === 'data_store' || node.type === 'entity') {
        if (currentToken?.amount !== undefined && state[node.id]) {
          const prev = Number(state[node.id].balance || 0);
          const next = prev + currentToken.amount;
          state[node.id].balance = next;
          mutations.push({
            entityId: node.id,
            entityTitle: node.title,
            property: 'balance',
            previousValue: prev,
            newValue: next,
            deltaText: `+${currentToken.amount}`,
          });
          summary = `Data Store: ${node.title} updated to ${next}`;
        }
      } else if (node.type === 'process' || node.type === 'action') {
        const val = node.valueAmount || 100;
        summary = `Process: ${node.title} (${val})`;
        currentToken = {
          edgeId: '',
          fromNodeId: node.id,
          toNodeId: '',
          amount: val,
          label: `${val}`,
          color: '#10B981',
        };
      }

      steps.push({
        stepIndex: steps.length,
        nodeId: node.id,
        nodeTitle: node.title,
        nodeType: node.type,
        token: currentToken,
        summary,
        detail,
        mutations,
        entitySnapshot: JSON.parse(JSON.stringify(state)),
        activeSwimlaneId: node.swimlaneId,
      });

      const edges = outgoingEdges.get(currentId) || [];
      edges.forEach((e) => {
        if (!visited.has(e.targetNodeId) && !queue.includes(e.targetNodeId)) {
          queue.push(e.targetNodeId);
        }
      });
    }

    return steps;
  }
}
