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
  ParallelVisit,
  StateMutation,
  TokenPacketData,
  ValidationIssue,
  ExecutionIssue,
  ExecutionIssueCategory,
  NodeExecutionStatus,
  ConditionEvaluation,
} from '../types/flow';
import { evaluateExpression, truthy, valueToText } from './expression';

const round2 = (n: number) => Math.round(n * 100) / 100;
const formatAmount = (n: number) => valueToText(round2(n));
const nowMs = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());

export const issueSeverity = (category: ExecutionIssueCategory): 'error' | 'warning' =>
  category === 'invalid_configuration' ? 'warning' : 'error';

export const makeExecutionIssue = (
  category: ExecutionIssueCategory,
  message: string
): ExecutionIssue => ({
  severity: issueSeverity(category),
  category,
  message,
});

export const deriveExecutionStatus = (issues: ExecutionIssue[]): NodeExecutionStatus =>
  issues.some((issue) => issue.severity === 'error')
    ? 'failed'
    : issues.length > 0
    ? 'warning'
    : 'success';

interface PendingToken {
  nodeId: string;
  incomingEdgeId?: string;
  fromNodeId?: string;
  amount?: number;
  label?: string;
  branch?: SimulationStepRecord['branchTaken'];
  iteration?: number;
  vars?: Record<string, number>;
}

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
   * Check the model for common problems before running it.
   */
  static validateScene(scene: Scene): ValidationIssue[] {
    const issues: ValidationIssue[] = [];
    const add = (issue: Omit<ValidationIssue, 'id'>) => {
      issues.push({ id: `issue-${issues.length}`, ...issue });
    };

    if (scene.nodes.length === 0) {
      add({ severity: 'warning', message: 'This model has no nodes yet. Add nodes from the left palette.' });
      return issues;
    }

    const nodeMap = new Map(scene.nodes.map((n) => [n.id, n]));
    const out = new Map<string, FlowEdge[]>();
    const inc = new Map<string, FlowEdge[]>();
    scene.edges.forEach((e) => {
      if (!nodeMap.has(e.sourceNodeId) || !nodeMap.has(e.targetNodeId)) return;
      out.set(e.sourceNodeId, [...(out.get(e.sourceNodeId) || []), e]);
      inc.set(e.targetNodeId, [...(inc.get(e.targetNodeId) || []), e]);
    });

    const isStartNode = (n: FlowNode) =>
      n.type === 'start_end' &&
      ((n as any).subType === 'start' ||
        (!(n as any).subType && n.title.toLowerCase().startsWith('start')));
    const isEndNode = (n: FlowNode) =>
      n.type === 'start_end' &&
      ((n as any).subType === 'end' ||
        (!(n as any).subType && n.title.toLowerCase().startsWith('end')));

    const starts = scene.nodes.filter(isStartNode);
    const ends = scene.nodes.filter(isEndNode);

    if (starts.length === 0) {
      add({ severity: 'warning', message: 'No start node. The run begins from nodes with no incoming edge.' });
    }
    if (ends.length === 0) {
      add({ severity: 'warning', message: 'No end node. Add a start/end node and set its subtype to End.' });
    }

    scene.nodes.forEach((node) => {
      const outgoing = out.get(node.id) || [];
      const incoming = inc.get(node.id) || [];

      if (!isEndNode(node) && outgoing.length === 0) {
        add({
          severity: 'warning',
          nodeId: node.id,
          message: `"${node.title}" has no outgoing edge, so the flow stops there.`,
        });
      }

      if (isEndNode(node) && outgoing.length > 0) {
        add({
          severity: 'warning',
          nodeId: node.id,
          message: `End node "${node.title}" has outgoing edges. The run stops at an end node.`,
        });
      }

      if (isStartNode(node) && incoming.length > 0) {
        add({
          severity: 'warning',
          nodeId: node.id,
          message: `Start node "${node.title}" has incoming edges.`,
        });
      }

      if (node.type === 'decision' || node.type === 'condition') {
        const rule = (node as any).ruleType || 'percentage_split';
        if (outgoing.length < 2) {
          add({
            severity: 'warning',
            nodeId: node.id,
            message: `Decision "${node.title}" needs two outgoing branches.`,
          });
        }
        if (
          rule === 'binary_branch' &&
          !(node as any).conditionExpression &&
          outgoing.length > 0 &&
          !outgoing.some((e) => e.condition || e.isDefault)
        ) {
          add({
            severity: 'warning',
            nodeId: node.id,
            message: `Decision "${node.title}" has no condition. It always takes branch A.`,
          });
        }
      }

      if (node.type === 'loop' && outgoing.length < 2) {
        add({
          severity: 'warning',
          nodeId: node.id,
          message: `Loop "${node.title}" needs a continue edge and an exit edge.`,
        });
      }

      if (node.type === 'fork_join') {
        if ((node as any).subType === 'join') {
          if (incoming.length < 2) {
            add({
              severity: 'warning',
              nodeId: node.id,
              message: `Join "${node.title}" needs at least two incoming branches.`,
            });
          }
        } else if (outgoing.length < 2) {
          add({
            severity: 'warning',
            nodeId: node.id,
            message: `Fork "${node.title}" needs at least two outgoing branches.`,
          });
        }
      }
    });

    // Unreachable nodes
    const reachable = new Set<string>();
    const seeds = starts.length > 0 ? starts : scene.nodes.filter((n) => (inc.get(n.id) || []).length === 0);
    const walk = (id: string) => {
      if (reachable.has(id) || !nodeMap.has(id)) return;
      reachable.add(id);
      (out.get(id) || []).forEach((e) => walk(e.targetNodeId));
    };
    seeds.forEach((n) => walk(n.id));
    scene.nodes.forEach((n) => {
      if (!reachable.has(n.id)) {
        add({
          severity: 'warning',
          nodeId: n.id,
          message: `"${n.title}" is not connected to the flow.`,
        });
      }
    });

    return issues;
  }

  /**
   * Universal Flowchart Interpreter
   * Runs any user-built model from its graph, rules, and state updates.
   */
  private static compileUniversalFlowchart(
    scene: Scene,
    initialEntityState: Record<string, Record<string, any>>,
    nodeMap: Map<string, FlowNode>,
    outgoingEdges: Map<string, FlowEdge[]>
  ): SimulationStepRecord[] {
    const steps: SimulationStepRecord[] = [];
    const state: Record<string, Record<string, any>> = JSON.parse(JSON.stringify(initialEntityState));

    const incomingEdges = new Map<string, FlowEdge[]>();
    scene.edges.forEach((e) => {
      if (!nodeMap.has(e.sourceNodeId) || !nodeMap.has(e.targetNodeId)) return;
      const list = incomingEdges.get(e.targetNodeId) || [];
      list.push(e);
      incomingEdges.set(e.targetNodeId, list);
    });
    const outgoingOf = (nodeId: string) =>
      (outgoingEdges.get(nodeId) || []).filter((e) => nodeMap.has(e.targetNodeId));

    const isStartNode = (n: FlowNode) =>
      n.type === 'start_end' &&
      ((n as any).subType === 'start' ||
        (!(n as any).subType && n.title.toLowerCase().startsWith('start')));
    const isEndNode = (n: FlowNode) =>
      n.type === 'start_end' &&
      ((n as any).subType === 'end' ||
        (!(n as any).subType && n.title.toLowerCase().startsWith('end')));

    // Seeds: start nodes, or roots when there is no start node.
    const inDegree = new Map<string, number>();
    scene.nodes.forEach((n) => inDegree.set(n.id, 0));
    scene.edges.forEach((e) => {
      if (
        !e.isLoopBack &&
        nodeMap.has(e.sourceNodeId) &&
        nodeMap.has(e.targetNodeId) &&
        e.sourceNodeId !== e.targetNodeId
      ) {
        inDegree.set(e.targetNodeId, (inDegree.get(e.targetNodeId) || 0) + 1);
      }
    });

    const seeds: string[] = [];
    const pushSeed = (id: string) => {
      if (nodeMap.has(id) && !seeds.includes(id)) seeds.push(id);
    };
    const starts = scene.nodes.filter(isStartNode);
    const firstSeeds =
      starts.length > 0 ? starts : scene.nodes.filter((n) => (inDegree.get(n.id) || 0) === 0);
    firstSeeds.forEach((n) => pushSeed(n.id));

    // Include separate root components that the main flow cannot reach.
    const reachable = new Set<string>();
    const walk = (id: string) => {
      if (reachable.has(id) || !nodeMap.has(id)) return;
      reachable.add(id);
      outgoingOf(id).forEach((e) => walk(e.targetNodeId));
    };
    seeds.forEach((id) => walk(id));
    scene.nodes.forEach((n) => {
      if (!reachable.has(n.id) && (inDegree.get(n.id) || 0) === 0) {
        pushSeed(n.id);
        walk(n.id);
      }
    });

    if (seeds.length === 0) return steps;

    let queue: PendingToken[] = seeds.map((id) => ({ nodeId: id }));
    // Tokens from fork branches run together as a group. Each pass moves every
    // branch one node forward, so the canvas shows both paths moving at once.
    const parallelGroup: PendingToken[] = [];
    const loopCounters = new Map<string, number>();
    const joinArrivals = new Map<string, Map<string, PendingToken>>();
    const visitCounts = new Map<string, number>();
    const MAX_STEPS = 500;
    const MAX_VISITS_PER_NODE = 150;
    let stoppedReason: string | null = null;

    const makeToken = (t: PendingToken): TokenPacketData | undefined => {
      if (t.incomingEdgeId) {
        return {
          edgeId: t.incomingEdgeId,
          fromNodeId: t.fromNodeId || '',
          toNodeId: t.nodeId,
          amount: t.amount,
          label: t.label,
          color: '#0EA5E9',
        };
      }
      if (t.amount !== undefined || t.label) {
        return {
          edgeId: '',
          fromNodeId: t.fromNodeId || '',
          toNodeId: t.nodeId,
          amount: t.amount,
          label: t.label,
          color: '#0EA5E9',
        };
      }
      return undefined;
    };

    const applyAssignments = (
      node: FlowNode,
      token: { amount?: number; label?: string; vars?: Record<string, number> },
      iteration: number | undefined,
      mutations: StateMutation[],
      issues: ExecutionIssue[]
    ) => {
      (node.assignments || []).forEach((assignment) => {
        const target = (assignment.target || '').trim().replace(/^state\./, '');
        const dot = target.indexOf('.');
        if (dot <= 0 || dot === target.length - 1) {
          issues.push(
            makeExecutionIssue(
              'invalid_configuration',
              `Update skipped: target "${assignment.target}" must look like nodeId.field.`
            )
          );
          return;
        }
        const storeId = target.slice(0, dot);
        const field = target.slice(dot + 1);
        const store = state[storeId];
        if (!store) {
          issues.push(
            makeExecutionIssue(
              'invalid_configuration',
              `Update skipped: no data store with id "${storeId}".`
            )
          );
          return;
        }
        const extra: Record<string, number | string | boolean> = {
          ...(token.vars || {}),
          balance: typeof store.balance === 'number' ? store.balance : Number(store.balance ?? 0),
          value: token.amount ?? 0,
        };
        Object.keys(store).forEach((key) => {
          const v = store[key];
          if (
            (typeof v === 'number' || typeof v === 'string' || typeof v === 'boolean') &&
            !Object.prototype.hasOwnProperty.call(extra, key)
          ) {
            extra[key] = v;
          }
        });
        const result = evaluateExpression(assignment.expression || '', {
          state,
          token,
          iteration,
          extra,
        });
        if (!result.ok) {
          issues.push(
            makeExecutionIssue(
              'execution_error',
              `Update ${assignment.target} failed: ${result.error}.`
            )
          );
          return;
        }
        const previous = store[field];
        const next = result.value;
        if (previous === next) return;
        store[field] = next;
        let deltaText: string;
        if (field === 'balance' && typeof previous === 'number' && typeof next === 'number') {
          const diff = round2(next - previous);
          deltaText = `${diff >= 0 ? '+' : ''}${formatAmount(diff)}`;
        } else {
          deltaText = `${field}: ${valueToText(previous ?? 'empty')} → ${valueToText(next)}`;
        }
        mutations.push({
          entityId: storeId,
          entityTitle: nodeMap.get(storeId)?.title || storeId,
          property: field,
          previousValue: previous,
          newValue: next,
          deltaText,
        });
      });
    };

    const pickBranchEdge = (
      edges: FlowEdge[],
      ports: string[],
      label: string | undefined,
      fallbackIndex: number
    ): FlowEdge | undefined => {
      const byPort = edges.find((e) => ports.includes(e.sourcePort));
      if (byPort) return byPort;
      if (label) {
        const byLabel = edges.find(
          (e) => e.label && e.label.trim().toLowerCase() === label.trim().toLowerCase()
        );
        if (byLabel) return byLabel;
      }
      return edges[fallbackIndex];
    };

    const uniqueByTarget = (list: FlowEdge[]): FlowEdge[] => {
      const seen = new Set<string>();
      return list.filter((e) => {
        if (seen.has(e.targetNodeId)) return false;
        seen.add(e.targetNodeId);
        return true;
      });
    };

    const guardedEdges = (
      edges: FlowEdge[],
      token: { amount?: number; label?: string; vars?: Record<string, number> },
      iteration: number | undefined,
      issues: ExecutionIssue[]
    ): FlowEdge[] => {
      if (!edges.some((e) => e.condition || e.isDefault)) return uniqueByTarget(edges);
      const ctx = { state, token, iteration, extra: token.vars };
      const matched: FlowEdge[] = [];
      edges.forEach((e) => {
        if (!e.condition) return;
        const res = evaluateExpression(e.condition, ctx);
        if (!res.ok) {
          issues.push(
            makeExecutionIssue(
              'failed_condition',
              `Edge "${e.label || e.id}" condition failed: ${res.error}.`
            )
          );
          return;
        }
        if (truthy(res.value)) matched.push(e);
      });
      if (matched.length > 0) return uniqueByTarget(matched);
      const fallback = edges.find((e) => e.isDefault) || edges.find((e) => !e.condition);
      return fallback ? [fallback] : [];
    };

    while (queue.length > 0 || parallelGroup.length > 0) {
      if (steps.length >= MAX_STEPS) break;

      let wave: PendingToken[];
      const fromParallelGroup = parallelGroup.length > 0;
      if (fromParallelGroup) {
        wave = parallelGroup.splice(0, parallelGroup.length);
      } else {
        wave = [queue.shift()!];
      }

      // Join nodes wait until all incoming branches arrive.
      const ready: PendingToken[] = [];
      for (const incoming of wave) {
        const target = nodeMap.get(incoming.nodeId);
        if (!target) continue;
        if (target.type === 'fork_join' && (target as any).subType === 'join') {
          const required = (incomingEdges.get(target.id) || []).filter((e) => !e.isLoopBack);
          if (required.length > 1 && incoming.incomingEdgeId) {
            const arrived = joinArrivals.get(target.id) || new Map<string, PendingToken>();
            arrived.set(incoming.incomingEdgeId, incoming);
            joinArrivals.set(target.id, arrived);
            if (!required.every((e) => arrived.has(e.id))) continue;
            const amounts = [...arrived.values()]
              .map((t) => t.amount)
              .filter((a): a is number => typeof a === 'number' && Number.isFinite(a));
            ready.push({
              ...incoming,
              amount:
                amounts.length > 0 ? round2(amounts.reduce((a, b) => a + b, 0)) : incoming.amount,
            });
            joinArrivals.delete(target.id);
            continue;
          }
        }
        ready.push(incoming);
      }
      if (ready.length === 0) continue;

      const waveVisits: ParallelVisit[] = [];
      const waveParallelNext: PendingToken[] = [];
      let stopNow = false;
      const waveStartedAt = nowMs();

      for (const token of ready) {
      const node = nodeMap.get(token.nodeId);
      if (!node) continue;

      const visits = (visitCounts.get(node.id) || 0) + 1;
      visitCounts.set(node.id, visits);
      if (visits > MAX_VISITS_PER_NODE) {
        stoppedReason = `"${node.title}" ran more than ${MAX_VISITS_PER_NODE} times. Check for a loop that cannot exit.`;
        stopNow = true;
        break;
      }

      const nodeStartedAt = nowMs();
      const incomingToken = { amount: token.amount, label: token.label, vars: token.vars };
      const mutations: StateMutation[] = [];
      const issues: ExecutionIssue[] = [];
      let conditionEvaluation: ConditionEvaluation | undefined;
      let effectiveVars: Record<string, number> | undefined = token.vars
        ? { ...token.vars }
        : undefined;
      const inputValues: Record<string, any> = {};
      if (token.amount !== undefined) inputValues.amount = token.amount;
      if (token.label !== undefined) inputValues.label = token.label;
      if (token.iteration !== undefined) inputValues.iteration = token.iteration;
      if (token.vars && Object.keys(token.vars).length > 0) {
        inputValues.variables = { ...token.vars };
      }
      let summary = node.title;
      let detail = node.description || '';
      let branchTaken: SimulationStepRecord['branchTaken'];
      let iterationNumber: number | undefined = token.iteration;
      let outAmount: number | undefined = token.amount;
      const dispatches: PendingToken[] = [];

      const edgeToken = (
        edge: FlowEdge,
        amount: number | undefined,
        branch: SimulationStepRecord['branchTaken'],
        iteration: number | undefined
      ): PendingToken => ({
        nodeId: edge.targetNodeId,
        incomingEdgeId: edge.id,
        fromNodeId: node.id,
        amount,
        label: edge.label,
        branch,
        iteration,
        vars: token.vars ? { ...token.vars } : undefined,
      });

      if (node.type === 'start_end') {
        if (isEndNode(node)) {
          summary = `End: ${node.title}`;
          detail = `End boundary reached.${
            (node as any).stateConstraint ? ` Post-condition: ${(node as any).stateConstraint}` : ''
          }`;
        } else {
          summary = `Start: ${node.title}`;
          detail = `Start boundary.${
            (node as any).stateConstraint ? ` Pre-condition: ${(node as any).stateConstraint}` : ''
          }`;
          outgoingOf(node.id).forEach((e) =>
            dispatches.push(edgeToken(e, outAmount, undefined, iterationNumber))
          );
        }
      } else if (node.type === 'process' || node.type === 'action') {
        if (
          (node as any).valueAmount !== undefined &&
          (node as any).valueAmount !== null &&
          (node as any).valueAmount !== ''
        ) {
          outAmount = Number((node as any).valueAmount);
        }
        applyAssignments(
          node,
          { amount: outAmount ?? token.amount, label: token.label, vars: token.vars },
          iterationNumber,
          mutations,
          issues
        );
        const unit = node.unit || (node as any).currency || '';
        summary = `Process: ${node.title}${
          outAmount !== undefined ? ` (${formatAmount(outAmount)}${unit})` : ''
        }`;
        detail = node.description || 'Runs the process and passes its data to the next node.';
        guardedEdges(outgoingOf(node.id), incomingToken, iterationNumber, issues).forEach((e) =>
          dispatches.push(edgeToken(e, outAmount, undefined, iterationNumber))
        );
      } else if (node.type === 'input_output') {
        if (
          (node as any).valueAmount !== undefined &&
          (node as any).valueAmount !== null &&
          (node as any).valueAmount !== ''
        ) {
          outAmount = Number((node as any).valueAmount);
        }
        applyAssignments(
          node,
          { amount: outAmount ?? token.amount, label: token.label, vars: token.vars },
          iterationNumber,
          mutations,
          issues
        );
        const isOutput = (node as any).ioType === 'output';
        const unit = node.unit || (node as any).currency || '';
        summary = `${isOutput ? 'Output' : 'Input'}: ${node.title}${
          outAmount !== undefined ? ` (${formatAmount(outAmount)}${unit})` : ''
        }`;
        detail = node.description || 'External data enters or leaves the flow here.';
        guardedEdges(outgoingOf(node.id), incomingToken, iterationNumber, issues).forEach((e) =>
          dispatches.push(edgeToken(e, outAmount, undefined, iterationNumber))
        );
      } else if (node.type === 'data_store' || node.type === 'entity') {
        const store = state[node.id];
        if (store) {
          // A store with explicit state updates controls its own fields.
          // Without state updates, the incoming token amount is added to balance.
          const hasStateUpdates = (node.assignments || []).length > 0;
          if (
            !hasStateUpdates &&
            typeof token.amount === 'number' &&
            Number.isFinite(token.amount) &&
            token.amount !== 0
          ) {
            const prev = Number(store.balance ?? 0);
            const next = round2(prev + token.amount);
            store.balance = next;
            mutations.push({
              entityId: node.id,
              entityTitle: node.title,
              property: 'balance',
              previousValue: prev,
              newValue: next,
              deltaText: `${token.amount >= 0 ? '+' : ''}${formatAmount(token.amount)}`,
            });
          }
          applyAssignments(node, incomingToken, iterationNumber, mutations, issues);
          summary = `Data store: ${node.title}${
            store.balance !== undefined ? ` → balance ${formatAmount(Number(store.balance))}` : ''
          }`;
          detail = node.description || 'Persists the incoming data in this store.';
        } else {
          summary = `Data store: ${node.title}`;
        }
        guardedEdges(outgoingOf(node.id), incomingToken, iterationNumber, issues).forEach((e) =>
          dispatches.push(edgeToken(e, outAmount, undefined, iterationNumber))
        );
      } else if (node.type === 'decision' || node.type === 'condition') {
        const edges = outgoingOf(node.id);
        const rule = (node as any).ruleType || 'percentage_split';
        applyAssignments(node, incomingToken, iterationNumber, mutations, issues);

        if (rule === 'percentage_split') {
          const pctA = Number((node as any).splitPercentageA ?? 50);
          const pctB = Number((node as any).splitPercentageB ?? 100 - pctA);
          const edgeA = pickBranchEdge(
            edges,
            ['out_a', 'out_true'],
            (node as any).branchALabel,
            0
          );
          const edgeB = pickBranchEdge(
            edges,
            ['out_b', 'out_false'],
            (node as any).branchBLabel,
            1
          );
          const base = typeof token.amount === 'number' ? token.amount : undefined;
          const amountA = base !== undefined ? round2((base * pctA) / 100) : undefined;
          const amountB = base !== undefined ? round2((base * pctB) / 100) : undefined;
          if (edgeA) dispatches.push(edgeToken(edgeA, amountA, 'A', iterationNumber));
          if (edgeB) dispatches.push(edgeToken(edgeB, amountB, 'B', iterationNumber));
          branchTaken = 'A';
          conditionEvaluation = {
            ruleType: 'percentage_split',
            expression: `split ${pctA}% / ${pctB}%`,
            outcomeText: `Splits the payload across branch A (${pctA}%) and branch B (${pctB}%)`,
            branchTaken: 'A',
            branchLabel: edgeA?.label || nodeMap.get(edgeA?.targetNodeId || '')?.title,
          };
          summary = `Split ${pctA}% / ${pctB}%: ${node.title}`;
          detail =
            base !== undefined
              ? `Splits ${formatAmount(base)} into ${formatAmount((base * pctA) / 100)} (A) and ${formatAmount(
                  (base * pctB) / 100
                )} (B).`
              : 'No amount to split. Both branches run with the same payload.';
        } else if (
          rule === 'multi_way' ||
          (!(node as any).conditionExpression && edges.some((e) => e.condition || e.isDefault))
        ) {
          const chosen = guardedEdges(edges, incomingToken, iterationNumber, issues)[0];
          if (chosen) {
            const isCondition = Boolean(chosen.condition);
            branchTaken = isCondition ? 'true' : 'default';
            dispatches.push(
              edgeToken(chosen, outAmount, branchTaken, iterationNumber)
            );
            summary = `Decision: ${node.title} → ${chosen.label || nodeMap.get(chosen.targetNodeId)?.title || 'next'}`;
            detail = isCondition
              ? `Edge condition "${chosen.condition}" matched.`
              : 'No condition matched. Took the default edge.';
            conditionEvaluation = {
              ruleType: rule,
              expression: chosen.condition || chosen.label || 'default edge',
              result: isCondition ? true : undefined,
              outcomeText: isCondition
                ? `Condition matched → took "${chosen.label || nodeMap.get(chosen.targetNodeId)?.title || 'next'}"`
                : 'No condition matched → took the default edge',
              branchTaken,
              branchLabel: chosen.label || nodeMap.get(chosen.targetNodeId)?.title,
            };
          } else {
            summary = `Decision: ${node.title}`;
            detail = 'No branch condition matched and no default edge exists.';
            issues.push(
              makeExecutionIssue(
                'invalid_configuration',
                'No branch condition matched and no default edge exists.'
              )
            );
            conditionEvaluation = {
              ruleType: rule,
              expression:
                edges
                  .map((e) => (e.condition ? `[${e.label || 'edge'}] ${e.condition}` : e.isDefault ? '[default]' : ''))
                  .filter(Boolean)
                  .join(' · ') || '(no edge conditions)',
              outcomeText: 'No branch condition matched and no default edge exists',
            };
          }
        } else {
          let result = false;
          let conditionText = '';
          let conditionError: string | undefined;
          if ((node as any).conditionExpression) {
            conditionText = String((node as any).conditionExpression);
            const res = evaluateExpression(conditionText, {
              state,
              token: incomingToken,
              iteration: iterationNumber,
              extra: token.vars,
            });
            if (res.ok) {
              result = truthy(res.value);
            } else {
              conditionError = res.error;
              issues.push(
                makeExecutionIssue(
                  'failed_condition',
                  `Condition "${conditionText}" failed: ${res.error}.`
                )
              );
            }
          } else if (rule === 'threshold') {
            const varName = String((node as any).thresholdVariable || 'token.amount');
            const op = String((node as any).thresholdOperator || '>=');
            const val = Number((node as any).thresholdValue ?? 0);
            conditionText = `${varName} ${op} ${val}`;
            const res = evaluateExpression(conditionText, {
              state,
              token: incomingToken,
              iteration: iterationNumber,
              extra: { ...(token.vars || {}), iteration: iterationNumber ?? 0 },
            });
            if (res.ok) {
              result = truthy(res.value);
            } else {
              conditionError = res.error;
              issues.push(
                makeExecutionIssue(
                  'failed_condition',
                  `Threshold "${conditionText}" failed: ${res.error}.`
                )
              );
            }
          } else {
            issues.push(
              makeExecutionIssue('invalid_configuration', 'No condition set. Took the true branch.')
            );
            result = true;
          }

          const edge = pickBranchEdge(
            edges,
            result ? ['out_true', 'out_a'] : ['out_false', 'out_b'],
            result ? (node as any).trueBranchLabel : (node as any).falseBranchLabel,
            result ? 0 : 1
          );
          branchTaken = result ? 'true' : 'false';
          if (edge) dispatches.push(edgeToken(edge, outAmount, branchTaken, iterationNumber));
          summary = `${result ? 'True' : 'False'}: ${node.title}`;
          detail = `${conditionText || 'No condition'} → ${result ? 'true' : 'false'}.`;
          const branchLabel = edge?.label || nodeMap.get(edge?.targetNodeId || '')?.title;
          conditionEvaluation = {
            ruleType: rule,
            expression: conditionText || '(no condition)',
            result,
            outcomeText: conditionError
              ? `Condition could not be evaluated; fell back to ${result ? 'TRUE' : 'FALSE'}${
                  branchLabel ? ` (${branchLabel})` : ''
                }`
              : `${result ? 'TRUE' : 'FALSE'} branch selected${
                  branchLabel ? ` → ${branchLabel}` : ''
                }`,
            branchTaken,
            branchLabel,
            error: conditionError,
          };
        }
      } else if (node.type === 'loop') {
        const edges = outgoingOf(node.id);
        let continueEdge = edges.find(
          (e) =>
            e.sourcePort === 'loop_continue' ||
            e.sourcePort === 'out_a' ||
            e.sourcePort === 'out_true'
        );
        let exitEdge = edges.find(
          (e) =>
            e.sourcePort === 'loop_exit' ||
            e.sourcePort === 'out_b' ||
            e.sourcePort === 'out_false'
        );
        if (!continueEdge) continueEdge = edges.find((e) => e !== exitEdge);
        if (!exitEdge) exitEdge = edges.find((e) => e !== continueEdge);

        const maxIterations = Math.max(1, Number((node as any).maxIterations ?? 1));
        const nextIteration = (loopCounters.get(node.id) || 0) + 1;
        iterationNumber = nextIteration;
        let shouldExit = nextIteration > maxIterations;
        let conditionNote = '';
        const rawVar = String((node as any).loopVariable || '').trim();
        const varName =
          /^[A-Za-z_][A-Za-z0-9_]*$/.test(rawVar) &&
          !['iteration', 'amount', 'balance', 'value', 'true', 'false', 'token', 'state', 'vars'].includes(
            rawVar
          )
            ? rawVar
            : '';
        const loopVars: Record<string, number> = { ...(token.vars || {}) };
        if (varName) loopVars[varName] = nextIteration;
        effectiveVars = loopVars;
        const condition = String((node as any).loopCondition || '').trim();
        let loopConditionResult: boolean | undefined;
        let loopConditionError: string | undefined;
        if (!shouldExit && condition) {
          const res = evaluateExpression(condition, {
            state,
            token: incomingToken,
            iteration: nextIteration,
            extra: { ...loopVars, iteration: nextIteration },
          });
          if (res.ok) {
            const exitNow = truthy(res.value);
            loopConditionResult = exitNow;
            conditionNote = `Exit condition "${condition}" → ${exitNow ? 'true' : 'false'} (iteration ${nextIteration}).`;
            shouldExit = exitNow;
          } else {
            loopConditionError = res.error;
            conditionNote = `Exit condition "${condition}" is not an expression and was ignored. Iteration limit applies.`;
            issues.push(makeExecutionIssue('invalid_configuration', conditionNote));
          }
        } else if (!condition && !shouldExit) {
          // No explicit condition: the loop runs until maxIterations is reached.
          loopConditionResult = undefined;
        }

        if (shouldExit) {
          loopCounters.delete(node.id);
          branchTaken = 'loop_exit';
          if (exitEdge) {
            const exitToken = edgeToken(exitEdge, outAmount, 'loop_exit', nextIteration);
            exitToken.vars = loopVars;
            dispatches.push(exitToken);
          }
          summary = `Loop exit: ${node.title} (iteration ${nextIteration} of ${maxIterations})`;
          detail = conditionNote || `Max iterations (${maxIterations}) reached.`;
          conditionEvaluation = {
            ruleType: 'loop',
            expression: condition || `max iterations (${maxIterations})`,
            result: loopConditionResult ?? (condition ? undefined : true),
            outcomeText: conditionNote || `Max iterations (${maxIterations}) reached → exit loop`,
            branchTaken,
            branchLabel: exitEdge?.label,
            error: loopConditionError,
          };
        } else {
          loopCounters.set(node.id, nextIteration);
          if (continueEdge) {
            branchTaken = 'loop_body';
            const bodyToken = edgeToken(continueEdge, outAmount, 'loop_body', nextIteration);
            bodyToken.vars = loopVars;
            dispatches.push(bodyToken);
          }
          summary = `Loop iteration ${nextIteration} of ${maxIterations}: ${node.title}`;
          detail =
            conditionNote ||
            `Runs the loop body. Iteration ${nextIteration} of ${maxIterations}.`;
          conditionEvaluation = {
            ruleType: 'loop',
            expression: condition || `max iterations (${maxIterations})`,
            result: loopConditionResult,
            outcomeText:
              conditionNote ||
              `Continue loop (iteration ${nextIteration} of ${maxIterations})`,
            branchTaken,
            branchLabel: continueEdge?.label,
            error: loopConditionError,
          };
        }
      } else if (node.type === 'fork_join') {
        const edges = outgoingOf(node.id);
        if ((node as any).subType === 'join') {
          const branches = (incomingEdges.get(node.id) || []).filter((e) => !e.isLoopBack).length;
          summary = `Join: ${node.title}`;
          detail = `All ${branches} branches arrived. The flow continues as one path.`;
          edges.forEach((e) => dispatches.push(edgeToken(e, outAmount, undefined, iterationNumber)));
        } else {
          summary = `Fork: ${node.title}`;
          detail = `Splits into ${edges.length} parallel branches${
            token.amount !== undefined ? ` carrying ${formatAmount(token.amount)}` : ''
          }.`;
          if (edges.length >= 2) branchTaken = 'parallel';
          edges.forEach((e) => dispatches.push(edgeToken(e, outAmount, 'parallel', iterationNumber)));
        }
      } else {
        // Actor or unknown node type: pass the token through.
        applyAssignments(node, incomingToken, iterationNumber, mutations, issues);
        summary = node.title;
        detail = node.description || `Runs "${node.title}".`;
        guardedEdges(outgoingOf(node.id), incomingToken, iterationNumber, issues).forEach((e) =>
          dispatches.push(edgeToken(e, outAmount, undefined, iterationNumber))
        );
      }

      const durationMs = nowMs() - nodeStartedAt;
      const outputValues: Record<string, any> = {};
      if (outAmount !== undefined) outputValues.amount = outAmount;
      if (iterationNumber !== undefined) outputValues.iteration = iterationNumber;
      if (dispatches.length > 0) {
        outputValues.nextSteps = dispatches.map((d) => ({
          nodeId: d.nodeId,
          title: nodeMap.get(d.nodeId)?.title || d.nodeId,
          ...(d.label ? { label: d.label } : {}),
          ...(d.branch ? { branch: d.branch } : {}),
          ...(d.amount !== undefined ? { amount: d.amount } : {}),
        }));
      }

      waveVisits.push({
        nodeId: node.id,
        nodeTitle: node.title,
        nodeType: node.type,
        edgeTraversedId: token.incomingEdgeId,
        branchTaken,
        iterationNumber,
        token: makeToken(token),
        summary,
        detail: [detail, ...issues.map((issue) => issue.message)].filter(Boolean).join(' '),
        mutations,
        activeSwimlaneId: node.swimlaneId,
        status: deriveExecutionStatus(issues),
        inputValues: Object.keys(inputValues).length > 0 ? inputValues : undefined,
        outputValues: Object.keys(outputValues).length > 0 ? outputValues : undefined,
        issues,
        conditionEvaluation,
        durationMs,
        variables:
          effectiveVars && Object.keys(effectiveVars).length > 0
            ? { ...effectiveVars }
            : undefined,
      });

      const isForkNode =
        node.type === 'fork_join' && (node as any).subType !== 'join' && dispatches.length >= 2;
      if (isForkNode || fromParallelGroup || ready.length > 1) {
        dispatches.forEach((t) => waveParallelNext.push(t));
      } else {
        dispatches.forEach((t) => queue.push(t));
      }
      }

      if (stopNow) break;

      if (waveVisits.length > 0) {
        const primary = waveVisits[0];
        const isParallelWave = waveVisits.length > 1;
        const stepIssues = waveVisits.reduce<ExecutionIssue[]>(
          (all, v) => all.concat(v.issues || []),
          []
        );
        steps.push({
          stepIndex: steps.length,
          nodeId: primary.nodeId,
          nodeTitle: primary.nodeTitle,
          nodeType: primary.nodeType,
          edgeTraversedId: primary.edgeTraversedId,
          branchTaken: primary.branchTaken,
          iterationNumber: primary.iterationNumber,
          token: primary.token,
          parallelSteps: isParallelWave ? waveVisits : undefined,
          summary: isParallelWave
            ? `Parallel: ${waveVisits.map((v) => v.summary).join(' | ')}`
            : primary.summary,
          detail: isParallelWave
            ? waveVisits.map((v) => v.detail).filter(Boolean).join(' ')
            : primary.detail,
          mutations: waveVisits.reduce<StateMutation[]>((all, v) => all.concat(v.mutations), []),
          entitySnapshot: JSON.parse(JSON.stringify(state)),
          activeSwimlaneId: primary.activeSwimlaneId,
          status: deriveExecutionStatus(stepIssues),
          inputValues: primary.inputValues,
          outputValues: primary.outputValues,
          issues: stepIssues,
          conditionEvaluation: primary.conditionEvaluation,
          durationMs: nowMs() - waveStartedAt,
          variables: primary.variables,
        });
      }

      if (waveParallelNext.length > 0) {
        if (waveParallelNext.length > 1 || fromParallelGroup || ready.length > 1) {
          parallelGroup.push(...waveParallelNext);
        } else {
          queue.push(...waveParallelNext);
        }
      }
    }

    if (queue.length > 0 || parallelGroup.length > 0 || stoppedReason) {
      const last = nodeMap.get(steps[steps.length - 1]?.nodeId || '') || nodeMap.get(seeds[0]);
      const stopMessage =
        stoppedReason ||
        `Stopped after ${MAX_STEPS} steps. Check for a loop without a loop node or an exit condition.`;
      steps.push({
        stepIndex: steps.length,
        nodeId: last?.id || '',
        nodeTitle: last?.title || 'Simulation',
        nodeType: last?.type || 'process',
        summary: 'Simulation stopped',
        detail: stopMessage,
        mutations: [],
        entitySnapshot: JSON.parse(JSON.stringify(state)),
        activeSwimlaneId: last?.swimlaneId,
        status: 'failed',
        issues: [makeExecutionIssue('execution_error', stopMessage)],
        durationMs: 0,
      });
    }

    return steps;
  }
}

