import { create } from 'zustand';
import { Scene, FlowchartType, FlowNode, FlowEdge } from '../types/flow';
import { TEMPLATES } from '../data/defaultTemplates';
import { User } from './useAuthStore';

const STORAGE_SIMULATIONS_KEY = 'janut_user_simulations';

// High-fidelity pre-seeded user simulations for default accounts
const SEED_USER_SIMULATIONS: Scene[] = [
  {
    id: 'sim-ivan-escrow-v2',
    title: 'GoFundMe Escrow & Multi-Stage Payout',
    subtitle: 'Production Escrow with Looping Donors, 10% Platform Fee & ACH Wire',
    description:
      'Production-grade donation collection pipeline with KYC pre-conditions, real-time escrow accounting, iterative micro-donations loop, and treasury split balance check.',
    category: 'Crowdfunding & Process Flowchart',
    flowchartType: 'process',
    ownerId: 'user-ivan',
    ownerName: 'Ivan Tomdieu',
    isPublicTemplate: false,
    stateBoundaries: {
      preConditions: [
        'Creator Authenticated == true',
        'Campaign Draft Metadata Validated',
        'Stripe KYC Verification Passed',
      ],
      postConditions: [
        'Campaign Escrow Fund Balance == $0.00',
        'Platform Treasury Net Commission Retained',
        'Owner Bank Account Disbursed via ACH',
        'Immutable Financial Audit Receipt Generated',
      ],
    },
    nodes: JSON.parse(JSON.stringify(TEMPLATES[0].nodes)),
    edges: JSON.parse(JSON.stringify(TEMPLATES[0].edges)),
    invariants: JSON.parse(JSON.stringify(TEMPLATES[0].invariants || [])),
  },
  {
    id: 'sim-ivan-microservices',
    title: 'SaaS Subscription Churn & Billing Loop',
    subtitle: 'Monthly Recurring Billing with Card Expiry Retry & Webhook Fallback',
    description:
      'Iterative billing loop processing customer credit cards, routing declined attempts through exponential backoff retry before downgrading subscription status.',
    category: 'FinTech & SaaS Subscriptions',
    flowchartType: 'process',
    ownerId: 'user-ivan',
    ownerName: 'Ivan Tomdieu',
    isPublicTemplate: false,
    nodes: [
      {
        id: 'start-billing-cron',
        type: 'start_end',
        subType: 'start',
        title: 'Start: 1st of Month Cron Trigger',
        description: 'Scheduled batch trigger for all active tenant cycles',
        stateConstraint: 'System Clock == 00:00:00 UTC',
        position: { x: 60, y: 100 },
      },
      {
        id: 'query-tenants',
        type: 'input_output',
        ioType: 'input',
        resourceType: 'user_entry',
        title: 'Input: Active Subscriptions Batch',
        description: 'Read 250 active tier records for renewal invoice',
        valueAmount: 250,
        unit: 'accounts',
        position: { x: 340, y: 100 },
      },
      {
        id: 'db-stripe-charge',
        type: 'process',
        title: 'Process: Authorize Stripe Payment',
        description: 'Submit card charge token through PCI gateway',
        valueAmount: 89,
        currency: '$',
        position: { x: 640, y: 100 },
      },
      {
        id: 'store-saas-mrr',
        type: 'data_store',
        storageType: 'relational_db',
        title: 'Data Store: MRR Ledger D1',
        description: 'Net recognized subscription revenue',
        state: { balance: 22250, recordsCount: 250, currency: '$', status: 'Active' },
        position: { x: 940, y: 100 },
      },
      {
        id: 'end-billing-complete',
        type: 'start_end',
        subType: 'end',
        title: 'End: Invoices Settled',
        description: 'Receipts emailed and tenant periods extended',
        stateConstraint: 'All invoices reconciled or flagged for dunning',
        position: { x: 1240, y: 100 },
      },
    ],
    edges: [
      {
        id: 'edge-cron-to-query',
        sourceNodeId: 'start-billing-cron',
        sourcePort: 'out',
        targetNodeId: 'query-tenants',
        targetPort: 'in',
        label: 'trigger batch',
      },
      {
        id: 'edge-query-to-charge',
        sourceNodeId: 'query-tenants',
        sourcePort: 'out',
        targetNodeId: 'db-stripe-charge',
        targetPort: 'in',
        label: 'process charges',
      },
      {
        id: 'edge-charge-to-store',
        sourceNodeId: 'db-stripe-charge',
        sourcePort: 'out',
        targetNodeId: 'store-saas-mrr',
        targetPort: 'in',
        label: 'record MRR',
      },
      {
        id: 'edge-store-to-end',
        sourceNodeId: 'store-saas-mrr',
        sourcePort: 'out',
        targetNodeId: 'end-billing-complete',
        targetPort: 'in',
        label: 'renewals active',
      },
    ],
  },
  {
    id: 'sim-sarah-swimlane',
    title: 'Cross-Functional Swimlane: Order Fulfillment & 3PL',
    subtitle: 'Customer, Platform API, and Warehouse Fulfillment Coordination',
    description:
      'Swimlane architecture tracking order placement from client cart to platform debit authorization down to warehouse barcode scanning and pick-and-pack fulfillment.',
    category: 'Cross-Functional Swimlane',
    flowchartType: 'swimlane',
    ownerId: 'user-sarah',
    ownerName: 'Sarah Miller',
    isPublicTemplate: false,
    swimlanes: JSON.parse(JSON.stringify(TEMPLATES[1].swimlanes || [])),
    nodes: JSON.parse(JSON.stringify(TEMPLATES[1].nodes)),
    edges: JSON.parse(JSON.stringify(TEMPLATES[1].edges)),
  },
  {
    id: 'sim-sarah-escrow-ledger',
    title: 'Multi-Sig Escrow Milestone Release',
    subtitle: '2-of-3 Signature Release for High-Value Engineering Deliverables',
    description:
      'Secures client escrow deposit and verifies milestone sign-off from auditor before disbursing tranche payments to contractor.',
    category: 'FinTech & Escrow',
    flowchartType: 'process',
    ownerId: 'user-sarah',
    ownerName: 'Sarah Miller',
    isPublicTemplate: false,
    nodes: [
      {
        id: 'start-contract',
        type: 'start_end',
        subType: 'start',
        title: 'Start: Contract Signed',
        description: 'Mutually executed MSA with verified identity',
        stateConstraint: 'MSA Signed == true',
        position: { x: 60, y: 120 },
      },
      {
        id: 'deposit-escrow',
        type: 'process',
        title: 'Process: Lock $15,000 Milestone',
        description: 'Client funds locked in designated escrow smart account',
        valueAmount: 15000,
        currency: '$',
        position: { x: 360, y: 120 },
      },
      {
        id: 'store-smart-escrow',
        type: 'data_store',
        storageType: 'campaign',
        title: 'Data Store: Milestone Vault',
        description: 'Vault balance awaiting proof of delivery',
        state: { balance: 15000, status: 'Auditing', currency: '$' },
        position: { x: 660, y: 120 },
      },
      {
        id: 'end-disburse',
        type: 'start_end',
        subType: 'end',
        title: 'End: Contractor Paid',
        description: 'Funds wired with zero dispute window',
        stateConstraint: 'Vault Balance == $0.00',
        position: { x: 960, y: 120 },
      },
    ],
    edges: [
      {
        id: 'e1',
        sourceNodeId: 'start-contract',
        sourcePort: 'out',
        targetNodeId: 'deposit-escrow',
        targetPort: 'in',
        label: 'deposit $15k',
      },
      {
        id: 'e2',
        sourceNodeId: 'deposit-escrow',
        sourcePort: 'out',
        targetNodeId: 'store-smart-escrow',
        targetPort: 'in',
        label: 'lock in escrow',
      },
      {
        id: 'e3',
        sourceNodeId: 'store-smart-escrow',
        sourcePort: 'out',
        targetNodeId: 'end-disburse',
        targetPort: 'in',
        label: 'approved disbursement',
      },
    ],
  },
  {
    id: 'sim-alex-telemetry',
    title: 'Edge IoT Sensor Ingestion & Telemetry Stream',
    subtitle: 'Data Flow Diagram: MQTT Ingestion, In-Memory Ring Buffer & Hot Archive',
    description:
      'Continuous streaming architecture receiving high-frequency temperature and pressure readings, buffering in Redis, and indexing into cold object storage.',
    category: 'Data Flow Diagrams (DFD)',
    flowchartType: 'dfd',
    ownerId: 'user-alex',
    ownerName: 'Alex Rivera',
    isPublicTemplate: false,
    nodes: JSON.parse(JSON.stringify(TEMPLATES[2].nodes)),
    edges: JSON.parse(JSON.stringify(TEMPLATES[2].edges)),
  },
  {
    id: 'sim-alex-cloud-autoscale',
    title: 'Cloud Gateway, Memory Cache & Disk Persistence',
    subtitle: 'System Flowchart: API Gateway Load Balancer & Replica Sync',
    description:
      'Models request routing through NGINX reverse proxy into dual microservice containers with read-through cache and write-behind replication.',
    category: 'System Flowcharts',
    flowchartType: 'system',
    ownerId: 'user-alex',
    ownerName: 'Alex Rivera',
    isPublicTemplate: false,
    nodes: JSON.parse(JSON.stringify(TEMPLATES[3].nodes)),
    edges: JSON.parse(JSON.stringify(TEMPLATES[3].edges)),
  },
];

function getStoredSimulations(): Scene[] {
  try {
    const raw = localStorage.getItem(STORAGE_SIMULATIONS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch {
    // fallback
  }
  return SEED_USER_SIMULATIONS;
}

function persistSimulations(simulations: Scene[]): void {
  try {
    localStorage.setItem(STORAGE_SIMULATIONS_KEY, JSON.stringify(simulations));
  } catch (err) {
    console.error('Failed to save simulations to localStorage:', err);
  }
}

interface SimulationsState {
  simulations: Scene[];
  getUserSimulations: (userId: string) => Scene[];
  getSimulationById: (id: string) => Scene | undefined;
  saveSimulation: (scene: Scene) => void;
  deleteSimulation: (simulationId: string, currentUserId: string) => { success: boolean; error?: string };
  duplicateSimulation: (sourceScene: Scene, currentUser: User) => Scene;
  createBlankSimulation: (currentUser: User, title?: string, flowchartType?: FlowchartType) => Scene;
  renameSimulation: (simulationId: string, title: string, subtitle?: string, description?: string) => void;
  resetToDefaults: () => void;
}

export const useSimulationsStore = create<SimulationsState>((set, get) => {
  const initialSims = getStoredSimulations();

  return {
    simulations: initialSims,

    getUserSimulations: (userId: string) => {
      const all = get().simulations;
      return all.filter((s) => s.ownerId === userId);
    },

    getSimulationById: (id: string) => {
      // First check user custom simulations
      const foundInCustom = get().simulations.find((s) => s.id === id);
      if (foundInCustom) return foundInCustom;
      // Then check canonical templates
      return TEMPLATES.find((t) => t.id === id);
    },

    saveSimulation: (scene: Scene) => {
      const all = get().simulations;
      const index = all.findIndex((s) => s.id === scene.id);

      let updated: Scene[];
      const sceneWithTimestamp: Scene = {
        ...scene,
        // Ensure updatedAt timestamp
        ...(typeof window !== 'undefined' ? { updatedAt: new Date().toISOString() } : {}),
      };

      if (index >= 0) {
        // Update existing simulation
        updated = [...all];
        updated[index] = sceneWithTimestamp;
      } else {
        // Insert new custom simulation
        updated = [sceneWithTimestamp, ...all];
      }

      persistSimulations(updated);
      set({ simulations: updated });
    },

    deleteSimulation: (simulationId: string, currentUserId: string) => {
      const all = get().simulations;
      const target = all.find((s) => s.id === simulationId);

      // Check if trying to delete canonical template
      const isTemplate = TEMPLATES.some((t) => t.id === simulationId);
      if (isTemplate) {
        return {
          success: false,
          error: 'Default canonical templates are protected system examples and cannot be deleted.',
        };
      }

      if (!target) {
        return {
          success: false,
          error: 'Simulation not found in your simulations list.',
        };
      }

      // Authorization check: Only the owner or lead admin 'user-ivan' can delete
      if (target.ownerId && target.ownerId !== currentUserId && currentUserId !== 'user-ivan') {
        return {
          success: false,
          error: 'Permission denied: You can only delete simulations that you created or own.',
        };
      }

      const updated = all.filter((s) => s.id !== simulationId);
      persistSimulations(updated);
      set({ simulations: updated });

      return { success: true };
    },

    duplicateSimulation: (sourceScene: Scene, currentUser: User) => {
      const newSim: Scene = {
        ...JSON.parse(JSON.stringify(sourceScene)),
        id: `sim-${Date.now()}`,
        title: `${sourceScene.title} (Copy)`,
        subtitle: sourceScene.subtitle || 'Customized Workflow Instance',
        ownerId: currentUser.id,
        ownerName: currentUser.name,
        isPublicTemplate: false,
        category: 'Custom',
      };

      const updated = [newSim, ...get().simulations];
      persistSimulations(updated);
      set({ simulations: updated });
      return newSim;
    },

    createBlankSimulation: (currentUser: User, title: string = 'Untitled Flowchart', flowchartType: FlowchartType = 'process') => {
      const newSim: Scene = {
        id: `sim-${Date.now()}`,
        title: title || 'Untitled Flowchart',
        subtitle: 'Custom 2D Multi-Axis Workspace',
        description: 'New workflow simulation created from scratch.',
        category: 'Custom',
        flowchartType,
        ownerId: currentUser.id,
        ownerName: currentUser.name,
        isPublicTemplate: false,
        nodes: [],
        edges: [],
      };

      const updated = [newSim, ...get().simulations];
      persistSimulations(updated);
      set({ simulations: updated });
      return newSim;
    },

    renameSimulation: (simulationId: string, title: string, subtitle?: string, description?: string) => {
      const all = get().simulations;
      const index = all.findIndex((s) => s.id === simulationId);
      if (index === -1) return;

      const updated = [...all];
      updated[index] = {
        ...updated[index],
        title: title.trim() || updated[index].title,
        ...(subtitle !== undefined ? { subtitle: subtitle.trim() } : {}),
        ...(description !== undefined ? { description: description.trim() } : {}),
      };

      persistSimulations(updated);
      set({ simulations: updated });
    },

    resetToDefaults: () => {
      persistSimulations(SEED_USER_SIMULATIONS);
      set({ simulations: SEED_USER_SIMULATIONS });
    },
  };
});
