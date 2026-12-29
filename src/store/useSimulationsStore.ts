import { create } from 'zustand';
import { Scene, FlowchartType } from '../types/flow';
import { TEMPLATES } from '../data/defaultTemplates';
import type { User } from './useAuthStore';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import posthog, { isPostHogConfigured } from '../lib/posthog';
import { appLogger } from '../lib/logger';
import { createSimulationId } from '../lib/simulationId';

const STORAGE_SIMULATIONS_KEY = 'janut_user_simulations';

function cloneTemplate(templateIndex: number, id: string, ownerId: string, ownerName: string): Scene {
  const template = TEMPLATES[templateIndex];
  const copy = JSON.parse(JSON.stringify(template)) as Scene;
  return {
    ...copy,
    id,
    ownerId,
    ownerName,
    isPublicTemplate: false,
  };
}

// High-fidelity pre-seeded user simulations for guest mode (no account)
const SEED_USER_SIMULATIONS: Scene[] = [
  cloneTemplate(1, 'sim-ivan-order-flow', 'user-ivan', 'Ivan Tomdieu'),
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
        description: 'Read active tier records and renewal price',
        declaredVariables: [
          { id: 'dv-accounts', name: 'activeAccounts', type: 'number', initialValue: 250 },
          { id: 'dv-plan-fee', name: 'planFee', type: 'number', initialValue: 89 },
        ],
        position: { x: 340, y: 100 },
      },
      {
        id: 'db-stripe-charge',
        type: 'process',
        title: 'Process: Authorize Stripe Payment',
        description: 'Submit card charge token through PCI gateway',
        assignments: [
          { target: 'batchTotal', expression: 'activeAccounts * planFee' },
          { target: 'store-saas-mrr.balance', expression: 'store-saas-mrr.balance + batchTotal' },
          { target: 'store-saas-mrr.recordsCount', expression: 'store-saas-mrr.recordsCount + activeAccounts' },
        ],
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
  cloneTemplate(4, 'sim-sarah-refund-triage', 'user-sarah', 'Sarah Miller'),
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
        title: 'Process: Lock Milestone',
        description: 'Client funds locked in designated escrow smart account',
        assignments: [
          { target: 'milestoneAmount', expression: '15000' },
          { target: 'store-smart-escrow.balance', expression: 'milestoneAmount' },
          { target: 'store-smart-escrow.status', expression: '"Locked"' },
        ],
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
  cloneTemplate(5, 'sim-alex-payroll-flow', 'user-alex', 'Alex Rivera'),
  cloneTemplate(2, 'sim-alex-inventory-reorder', 'user-alex', 'Alex Rivera'),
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

// ---------------------------------------------------------------------------
// Cloud rows (Supabase)
// ---------------------------------------------------------------------------
interface SimulationRow {
  id: string;
  owner_id: string;
  title: string;
  subtitle: string | null;
  description: string | null;
  category: string | null;
  flowchart_type: string | null;
  data: Scene | null;
  is_public: boolean | null;
  share_slug: string | null;
  updated_at?: string | null;
}

function rowToScene(row: SimulationRow): Scene {
  const data = (row.data || {}) as Partial<Scene>;
  return {
    ...(data as Scene),
    id: row.id,
    title: row.title || data.title || 'Untitled Flowchart',
    subtitle: row.subtitle ?? data.subtitle ?? '',
    description: row.description ?? data.description ?? '',
    category: row.category ?? data.category ?? 'Custom',
    flowchartType: (row.flowchart_type as FlowchartType) || data.flowchartType || 'process',
    ownerId: row.owner_id,
    ownerName: data.ownerName,
    isPublicTemplate: false,
    isPublicShare: Boolean(row.is_public),
    shareSlug: row.share_slug || undefined,
    updatedAt: row.updated_at ?? data.updatedAt,
    nodes: Array.isArray(data.nodes) ? data.nodes : [],
    edges: Array.isArray(data.edges) ? data.edges : [],
  };
}

function sceneToRow(scene: Scene, ownerId: string) {
  return {
    id: scene.id,
    owner_id: ownerId,
    title: scene.title,
    subtitle: scene.subtitle ?? null,
    description: scene.description ?? null,
    category: scene.category ?? null,
    flowchart_type: scene.flowchartType || 'process',
    data: scene,
  };
}

function makeShareSlug(): string {
  const alphabet = 'abcdefghijkmnpqrstuvwxyz23456789';
  const bytes = new Uint8Array(10);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i += 1) bytes[i] = Math.floor(Math.random() * 256);
  }
  let slug = '';
  for (let i = 0; i < bytes.length; i += 1) slug += alphabet[bytes[i] % alphabet.length];
  return slug;
}

/** Reads a public shared model by its short link slug. Works without an account. */
export async function fetchPublicSimulationBySlug(slug: string): Promise<Scene | null> {
  if (!isSupabaseConfigured || !slug) return null;
  try {
    const { data, error } = await supabase
      .from('simulations')
      .select('*')
      .eq('share_slug', slug)
      .eq('is_public', true)
      .maybeSingle();
    if (error) {
      console.warn('Could not load shared simulation:', error.message);
      if (isPostHogConfigured) posthog.captureException(error, { context: 'load_shared_simulation', slug });
      return null;
    }
    if (!data) return null;
    const scene = rowToScene(data as SimulationRow);
    // A shared link gives a read-only copy. The owner can still edit it after sign-in.
    return { ...scene, isPublicTemplate: false };
  } catch (err) {
    console.warn('Could not load shared simulation:', err);
    if (isPostHogConfigured) posthog.captureException(err, { context: 'load_shared_simulation', slug });
    return null;
  }
}

// Module-level active user id. Null means guest (local storage) mode.
let activeUserId: string | null = null;
const lastPersistedAtByScene = new Map<string, string>();
const pendingSavesByScene = new Map<string, Promise<void>>();

interface SimulationsState {
  simulations: Scene[];
  loading: boolean;
  error: string | null;
  clearError: () => void;
  /** Switch between guest mode (null) and cloud mode (user id). */
  syncForUser: (userId: string | null) => void;
  /** Load the signed-in user's simulations from Supabase. */
  loadForUser: (userId: string) => Promise<void>;
  getUserSimulations: (userId: string) => Scene[];
  getSimulationById: (id: string) => Scene | undefined;
  saveSimulation: (scene: Scene) => void;
  deleteSimulation: (simulationId: string, currentUserId: string) => { success: boolean; error?: string };
  duplicateSimulation: (sourceScene: Scene, currentUser: User) => Scene;
  createBlankSimulation: (currentUser: User, title?: string, flowchartType?: FlowchartType) => Scene;
  renameSimulation: (simulationId: string, title: string, subtitle?: string, description?: string) => void;
  resetToDefaults: () => void;
  /** Publish a simulation to a short public link. Returns the slug. */
  createShareLink: (scene: Scene) => Promise<{ success: boolean; slug?: string; error?: string }>;
  /** Remove the public link for a simulation. */
  unpublishSimulation: (sceneId: string) => Promise<{ success: boolean; error?: string }>;
}

export const useSimulationsStore = create<SimulationsState>((set, get) => {
  const persistScene = (scene: SceneWithTimestamp) => {
    const ownerId = activeUserId && scene.ownerId === activeUserId ? activeUserId : null;
    if (ownerId && isSupabaseConfigured) {
      const previousSave = pendingSavesByScene.get(scene.id) || Promise.resolve();
      const nextSave = previousSave
        .catch(() => undefined)
        .then(async () => {
          const expectedUpdatedAt = lastPersistedAtByScene.get(scene.id);
          let savedAt: string | null;

          if (expectedUpdatedAt) {
            const { data, error } = await supabase
              .from('simulations')
              .update(sceneToRow(scene, ownerId))
              .eq('id', scene.id)
              .eq('owner_id', ownerId)
              .eq('updated_at', expectedUpdatedAt)
              .select('updated_at')
              .maybeSingle();
            if (error) throw error;
            savedAt = data?.updated_at ?? null;
          } else {
            const { data, error } = await supabase
              .from('simulations')
              .insert(sceneToRow(scene, ownerId))
              .select('updated_at')
              .maybeSingle();
            if (error) throw error;
            savedAt = data?.updated_at ?? null;
          }

          if (!savedAt) {
            const message =
              'This simulation changed elsewhere and was not overwritten. Reload the page to get the latest saved version before editing.';
            console.warn(message, { sceneId: scene.id });
            set({ error: message });
            return;
          }
          lastPersistedAtByScene.set(scene.id, savedAt);
        })
        .catch((error: unknown) => {
          const message = error instanceof Error ? error.message : 'Unknown save error.';
          console.warn('Could not save simulation to Supabase:', message);
          if (isPostHogConfigured) posthog.captureException(error, { context: 'save_simulation' });
          set({ error: `Could not save simulation: ${message}` });
        });
      pendingSavesByScene.set(scene.id, nextSave);
      void nextSave.finally(() => {
        if (pendingSavesByScene.get(scene.id) === nextSave) {
          pendingSavesByScene.delete(scene.id);
        }
      });
    } else {
      persistSimulations(get().simulations);
    }
  };

  const upsertLocalState = (scene: Scene) => {
    const all = get().simulations;
    const index = all.findIndex((s) => s.id === scene.id);
    const updated = index >= 0 ? all.map((s, i) => (i === index ? scene : s)) : [scene, ...all];
    set({ simulations: updated });
  };

  const nowIso = () => new Date().toISOString();

  return {
    simulations: getStoredSimulations(),
    loading: false,
    error: null,
    clearError: () => set({ error: null }),

    syncForUser: (userId: string | null) => {
      activeUserId = userId;
      if (!userId) {
        set({ simulations: getStoredSimulations(), loading: false, error: null });
      }
    },

    loadForUser: async (userId: string) => {
      activeUserId = userId;
      if (!isSupabaseConfigured) {
        set({ simulations: [], loading: false });
        return;
      }
      set({ loading: true, error: null });
      try {
        const { data, error } = await supabase
          .from('simulations')
          .select('*')
          .eq('owner_id', userId)
          .order('updated_at', { ascending: false });
        if (error) {
          console.warn('Could not load simulations from Supabase:', error.message);
          if (isPostHogConfigured) posthog.captureException(error, { context: 'load_simulations', user_id: userId });
          set({ loading: false, error: error.message });
          return;
        }
        const rows = (data || []) as SimulationRow[];
        rows.forEach((row) => {
          if (row.updated_at) lastPersistedAtByScene.set(row.id, row.updated_at);
        });
        set({ simulations: rows.map(rowToScene), loading: false });
      } catch (err) {
        console.warn('Could not load simulations from Supabase:', err);
        if (isPostHogConfigured) posthog.captureException(err, { context: 'load_simulations', user_id: userId });
        set({ loading: false, error: 'Cannot reach the server. Check your internet connection.' });
      }
    },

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
      const sceneWithTimestamp: SceneWithTimestamp = { ...scene, updatedAt: nowIso() };
      upsertLocalState(sceneWithTimestamp);
      persistScene(sceneWithTimestamp);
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

      // Authorization check: only the owner can delete
      if (target.ownerId && target.ownerId !== currentUserId) {
        return {
          success: false,
          error: 'Permission denied: You can only delete simulations that you created or own.',
        };
      }

      const updated = all.filter((s) => s.id !== simulationId);
      set({ simulations: updated });
      if (isPostHogConfigured) {
        posthog.capture('simulation_deleted', {
          scene_id: simulationId,
          flowchart_type: target.flowchartType,
          node_count: target.nodes.length,
        });
      }

      if (activeUserId && isSupabaseConfigured && target.ownerId === activeUserId) {
        void (async () => {
          const { error } = await supabase
            .from('simulations')
            .delete()
            .eq('id', simulationId)
            .eq('owner_id', activeUserId as string);
          if (error) {
            console.warn('Could not delete simulation from Supabase:', error.message);
            if (isPostHogConfigured) posthog.captureException(error, { context: 'delete_simulation', simulation_id: simulationId });
            set({ error: error.message });
          }
        })();
      } else {
        persistSimulations(updated);
      }

      return { success: true };
    },

    duplicateSimulation: (sourceScene: Scene, currentUser: User) => {
      const newSim: Scene = {
        ...JSON.parse(JSON.stringify(sourceScene)),
        id: createSimulationId('sim', currentUser.id),
        title: `${sourceScene.title} (Copy)`,
        subtitle: sourceScene.subtitle || 'Customized Workflow Instance',
        ownerId: currentUser.id,
        ownerName: currentUser.name,
        isPublicTemplate: false,
        isPublicShare: false,
        shareSlug: undefined,
        category: 'Custom',
      };
      const withTimestamp: SceneWithTimestamp = { ...newSim, updatedAt: nowIso() };
      upsertLocalState(withTimestamp);
      persistScene(withTimestamp);
      if (isPostHogConfigured) {
        posthog.capture('simulation_forked', {
          scene_id: newSim.id,
          source_scene_id: sourceScene.id,
          flowchart_type: newSim.flowchartType,
          source: 'simulations_manager',
        });
      }
      return newSim;
    },

    createBlankSimulation: (
      currentUser: User,
      title: string = 'Untitled Flowchart',
      flowchartType: FlowchartType = 'process'
    ) => {
      const newSim: Scene = {
        id: createSimulationId('sim', currentUser.id),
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
      const withTimestamp: SceneWithTimestamp = { ...newSim, updatedAt: nowIso() };
      upsertLocalState(withTimestamp);
      persistScene(withTimestamp);
      if (isPostHogConfigured) {
        posthog.capture('simulation_created', {
          scene_id: newSim.id,
          flowchart_type: flowchartType,
          source: 'simulations_manager',
        });
      }
      return newSim;
    },

    renameSimulation: (simulationId: string, title: string, subtitle?: string, description?: string) => {
      const all = get().simulations;
      const index = all.findIndex((s) => s.id === simulationId);
      if (index === -1) return;

      const updatedScene: SceneWithTimestamp = {
        ...all[index],
        title: title.trim() || all[index].title,
        ...(subtitle !== undefined ? { subtitle: subtitle.trim() } : {}),
        ...(description !== undefined ? { description: description.trim() } : {}),
        updatedAt: nowIso(),
      };

      const updated = all.map((s, i) => (i === index ? updatedScene : s));
      set({ simulations: updated });
      persistScene(updatedScene);
    },

    resetToDefaults: () => {
      if (activeUserId) {
        void get().loadForUser(activeUserId);
        return;
      }
      persistSimulations(SEED_USER_SIMULATIONS);
      set({ simulations: SEED_USER_SIMULATIONS });
    },

    createShareLink: async (scene: Scene) => {
      if (!isSupabaseConfigured) {
        return { success: false, error: 'Supabase is not configured for this build.' };
      }
      if (!activeUserId || scene.ownerId !== activeUserId) {
        return { success: false, error: 'Sign in as the owner to create a public link.' };
      }

      const ownerId = activeUserId;
      try {
        await pendingSavesByScene.get(scene.id);
        const expectedUpdatedAt = lastPersistedAtByScene.get(scene.id);
        let savedAt: string | null;
        if (expectedUpdatedAt) {
          const { data, error } = await supabase
            .from('simulations')
            .update(sceneToRow(scene, ownerId))
            .eq('id', scene.id)
            .eq('owner_id', ownerId)
            .eq('updated_at', expectedUpdatedAt)
            .select('updated_at')
            .maybeSingle();
          if (error) {
            if (isPostHogConfigured) posthog.captureException(error, { context: 'publish_share_link', scene_id: scene.id });
            return { success: false, error: error.message };
          }
          savedAt = data?.updated_at ?? null;
        } else {
          const { data, error } = await supabase
            .from('simulations')
            .insert(sceneToRow(scene, ownerId))
            .select('updated_at')
            .maybeSingle();
          if (error) {
            if (isPostHogConfigured) posthog.captureException(error, { context: 'publish_share_link', scene_id: scene.id });
            return { success: false, error: error.message };
          }
          savedAt = data?.updated_at ?? null;
        }
        if (!savedAt) {
          return {
            success: false,
            error: 'This simulation changed elsewhere. Reload it before publishing the share link.',
          };
        }
        lastPersistedAtByScene.set(scene.id, savedAt);

        for (let attempt = 0; attempt < 4; attempt += 1) {
          const slug = scene.shareSlug || makeShareSlug();
          const currentVersion = lastPersistedAtByScene.get(scene.id);
          if (!currentVersion) {
            return { success: false, error: 'Reload this simulation before publishing its share link.' };
          }
          const { data, error } = await supabase
            .from('simulations')
            .update({ is_public: true, share_slug: slug })
            .eq('id', scene.id)
            .eq('owner_id', ownerId)
            .eq('updated_at', currentVersion)
            .select('updated_at')
            .maybeSingle();
          if (!error && data?.updated_at) {
            lastPersistedAtByScene.set(scene.id, data.updated_at);
            const all = get().simulations;
            const next = all.map((s) =>
              s.id === scene.id ? { ...s, isPublicShare: true, shareSlug: slug } : s
            );
            set({ simulations: next });
            appLogger.info('share link published', {
              scene_id: scene.id,
              attempts: attempt + 1,
            });
            if (isPostHogConfigured) {
              posthog.capture('share_link_published', {
                scene_id: scene.id,
                flowchart_type: scene.flowchartType,
                node_count: scene.nodes.length,
                edge_count: scene.edges.length,
              });
            }
            return { success: true, slug };
          }
          if (!error) {
            return {
              success: false,
              error: 'This simulation changed elsewhere. Reload it before publishing the share link.',
            };
          }
          // Unique conflict on the slug: try a new one.
          if (!error.message.toLowerCase().includes('duplicate')) {
            if (isPostHogConfigured) posthog.captureException(error, { context: 'publish_share_link', scene_id: scene.id });
            return { success: false, error: error.message };
          }
        }
        appLogger.warn('share link slug generation exhausted retries', { scene_id: scene.id });
        return { success: false, error: 'Could not generate a unique link. Try again.' };
      } catch (err) {
        if (isPostHogConfigured) posthog.captureException(err, { context: 'publish_share_link', scene_id: scene.id });
        return {
          success: false,
          error: err instanceof Error ? err.message : 'Could not create the public link.',
        };
      }
    },

    unpublishSimulation: async (sceneId: string) => {
      if (!isSupabaseConfigured || !activeUserId) {
        return { success: false, error: 'Sign in to change public links.' };
      }
      try {
        await pendingSavesByScene.get(sceneId);
        const expectedUpdatedAt = lastPersistedAtByScene.get(sceneId);
        if (!expectedUpdatedAt) {
          return { success: false, error: 'Reload this simulation before removing its share link.' };
        }
        const { data, error } = await supabase
          .from('simulations')
          .update({ is_public: false, share_slug: null })
          .eq('id', sceneId)
          .eq('owner_id', activeUserId)
          .eq('updated_at', expectedUpdatedAt)
          .select('updated_at')
          .maybeSingle();
        if (error) {
          if (isPostHogConfigured) posthog.captureException(error, { context: 'unpublish_share_link', scene_id: sceneId });
          return { success: false, error: error.message };
        }
        if (!data?.updated_at) {
          return {
            success: false,
            error: 'This simulation changed elsewhere. Reload it before removing its share link.',
          };
        }
        lastPersistedAtByScene.set(sceneId, data.updated_at);
        const next = get().simulations.map((s) =>
          s.id === sceneId ? { ...s, isPublicShare: false, shareSlug: undefined } : s
        );
        set({ simulations: next });
        if (isPostHogConfigured) posthog.capture('share_link_unpublished', { scene_id: sceneId });
        return { success: true };
      } catch (err) {
        return {
          success: false,
          error: err instanceof Error ? err.message : 'Could not remove the public link.',
        };
      }
    },
  };
});

type SceneWithTimestamp = Scene & { updatedAt?: string };
