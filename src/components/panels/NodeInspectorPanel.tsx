import React from 'react';
import {
  Trash2,
  X,
  Sliders,
  DollarSign,
  GitBranch,
  Database,
  User,
  Play,
  Repeat,
  FileText,
  GitFork,
} from 'lucide-react';
import { FlowNode, Swimlane } from '../../types/flow';

interface NodeInspectorPanelProps {
  node: FlowNode;
  swimlanes?: Swimlane[];
  canModify?: boolean;
  onUpdateNode: (updated: FlowNode) => void;
  onDeleteNode: (id: string) => void;
  onClose: () => void;
  onForkScene?: () => void;
}

export const NodeInspectorPanel: React.FC<NodeInspectorPanelProps> = ({
  node,
  swimlanes,
  canModify = true,
  onUpdateNode,
  onDeleteNode,
  onClose,
  onForkScene,
}) => {
  const handleChange = (fields: Partial<FlowNode>) => {
    if (!canModify) return;
    onUpdateNode({ ...node, ...fields } as FlowNode);
  };

  return (
    <div className="p-4 space-y-4 text-xs select-none">
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-800">
        <div className="flex items-center gap-2">
          <Sliders className="w-4 h-4 text-sky-400" />
          <span className="font-semibold text-slate-100 text-sm">Flowchart Node Inspector</span>
        </div>
        <button
          onClick={onClose}
          className="p-1 hover:text-white text-slate-400 rounded transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Read-Only Notice if not owner */}
      {!canModify && (
        <div className="p-3 rounded-xl bg-amber-950/60 border border-amber-800/80 text-amber-200 text-xs flex items-center justify-between">
          <div>
            <div className="font-semibold text-amber-300">Read-Only Mode</div>
            <div className="text-[10px] text-amber-400/80">Fork this simulation to customize parameters.</div>
          </div>
          {onForkScene && (
            <button
              onClick={onForkScene}
              className="px-2.5 py-1 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-[10px] rounded transition-colors"
            >
              Fork & Edit
            </button>
          )}
        </div>
      )}

      {/* Basic Info */}
      <div className="space-y-3">
        <div>
          <label className="block text-[11px] font-medium text-slate-400 mb-1">
            Node Title
          </label>
          <input
            type="text"
            value={node.title}
            onChange={(e) => handleChange({ title: e.target.value })}
            className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-200 text-xs focus:outline-none focus:border-sky-500"
          />
        </div>

        <div>
          <label className="block text-[11px] font-medium text-slate-400 mb-1">
            Description
          </label>
          <textarea
            rows={2}
            value={node.description || ''}
            onChange={(e) => handleChange({ description: e.target.value })}
            className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-200 text-xs focus:outline-none focus:border-sky-500 resize-none"
          />
        </div>

        {/* Swimlane Assignment */}
        {swimlanes && swimlanes.length > 0 && (
          <div>
            <label className="block text-[11px] font-medium text-slate-400 mb-1">
              Cross-Functional Swimlane
            </label>
            <select
              value={node.swimlaneId || ''}
              onChange={(e) => handleChange({ swimlaneId: e.target.value || undefined })}
              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-200 text-xs focus:outline-none focus:border-sky-500"
            >
              <option value="">Unassigned (Free Canvas)</option>
              {swimlanes.map((lane) => (
                <option key={lane.id} value={lane.id}>
                  {lane.name} ({lane.role})
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* 1. Start / End Terminator Properties */}
      {node.type === 'start_end' && (
        <div className="space-y-3 pt-3 border-t border-slate-800">
          <div>
            <label className="block text-[11px] font-medium text-slate-400 mb-1">
              Terminator Subtype
            </label>
            <select
              value={(node as any).subType || 'start'}
              onChange={(e) => handleChange({ subType: e.target.value as any } as any)}
              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-200 text-xs focus:outline-none focus:border-sky-500"
            >
              <option value="start">Start Node (Pre-Conditions)</option>
              <option value="end">End Node (Post-Conditions)</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-slate-400 mb-1">
              State Boundary Constraint Rule
            </label>
            <input
              type="text"
              placeholder="e.g. KYC Verified == true, or Escrow Balance == 0"
              value={(node as any).stateConstraint || ''}
              onChange={(e) => handleChange({ stateConstraint: e.target.value } as any)}
              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-200 text-xs font-mono focus:outline-none focus:border-sky-500"
            />
          </div>
        </div>
      )}

      {/* 2. Process / Action Properties */}
      {(node.type === 'process' || node.type === 'action') && (
        <div className="space-y-3 pt-3 border-t border-slate-800">
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-medium text-slate-400 mb-1">
                Value Amount
              </label>
              <input
                type="number"
                value={(node as any).valueAmount ?? 0}
                onChange={(e) => handleChange({ valueAmount: Number(e.target.value) } as any)}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-200 text-xs font-mono focus:outline-none focus:border-sky-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-400 mb-1">
                Unit / Metric
              </label>
              <input
                type="text"
                placeholder="$, credits, units"
                value={node.unit || (node as any).currency || ''}
                onChange={(e) => handleChange({ unit: e.target.value, currency: e.target.value.startsWith('$') ? '$' : '' } as any)}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-200 text-xs font-mono focus:outline-none focus:border-sky-500"
              />
            </div>
          </div>
        </div>
      )}

      {/* 3. Decision Diamond Properties */}
      {(node.type === 'decision' || node.type === 'condition') && (
        <div className="space-y-3 pt-3 border-t border-slate-800">
          <div>
            <label className="block text-[11px] font-medium text-slate-400 mb-1">
              Decision Branching Rule
            </label>
            <select
              value={(node as any).ruleType || 'percentage_split'}
              onChange={(e) => handleChange({ ruleType: e.target.value as any } as any)}
              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-200 text-xs focus:outline-none focus:border-sky-500"
            >
              <option value="percentage_split">Percentage Split (Branch A / B)</option>
              <option value="threshold">Threshold / Numerical Check</option>
              <option value="binary_branch">Binary Selection (True / False)</option>
            </select>
          </div>

          {(node as any).ruleType === 'percentage_split' && (
            <div className="space-y-3">
              <div className="flex justify-between text-[11px] font-mono text-slate-300">
                <span>Branch A: {(node as any).splitPercentageA ?? 50}%</span>
                <span>Branch B: {(node as any).splitPercentageB ?? 50}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                step="5"
                value={(node as any).splitPercentageA ?? 50}
                onChange={(e) => {
                  const valA = Number(e.target.value);
                  handleChange({
                    splitPercentageA: valA,
                    splitPercentageB: 100 - valA,
                  } as any);
                }}
                className="w-full accent-amber-500 cursor-pointer"
              />
            </div>
          )}

          {(node as any).ruleType === 'threshold' && (
            <div className="space-y-2">
              <label className="block text-[11px] text-slate-400">Threshold Value</label>
              <input
                type="number"
                value={(node as any).thresholdValue ?? 0}
                onChange={(e) => handleChange({ thresholdValue: Number(e.target.value) } as any)}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-200 text-xs font-mono"
              />
            </div>
          )}
        </div>
      )}

      {/* 4. Looping & Iteration Controller */}
      {node.type === 'loop' && (
        <div className="space-y-3 pt-3 border-t border-slate-800">
          <div>
            <label className="block text-[11px] font-medium text-slate-400 mb-1">
              Loop Variable
            </label>
            <input
              type="text"
              value={(node as any).loopVariable || 'iteration'}
              onChange={(e) => handleChange({ loopVariable: e.target.value } as any)}
              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-200 text-xs font-mono"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-medium text-slate-400 mb-1">
                Max Iterations
              </label>
              <input
                type="number"
                value={(node as any).maxIterations ?? 3}
                onChange={(e) => handleChange({ maxIterations: Number(e.target.value) } as any)}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-200 text-xs font-mono"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-400 mb-1">
                Exit Criteria
              </label>
              <input
                type="text"
                placeholder="e.g. Goal reached"
                value={(node as any).loopCondition || ''}
                onChange={(e) => handleChange({ loopCondition: e.target.value } as any)}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-200 text-xs font-mono"
              />
            </div>
          </div>
        </div>
      )}

      {/* 5. Input / Output (I/O) */}
      {node.type === 'input_output' && (
        <div className="space-y-3 pt-3 border-t border-slate-800">
          <div>
            <label className="block text-[11px] font-medium text-slate-400 mb-1">
              I/O Type
            </label>
            <select
              value={(node as any).ioType || 'input'}
              onChange={(e) => handleChange({ ioType: e.target.value as any } as any)}
              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-200 text-xs focus:outline-none focus:border-sky-500"
            >
              <option value="input">External Input (User / Sensor / API)</option>
              <option value="output">Output Artifact (Receipt / PDF / Report)</option>
            </select>
          </div>
        </div>
      )}

      {/* 6. Data Store Persistence */}
      {(node.type === 'data_store' || node.type === 'entity') && (
        <div className="space-y-3 pt-3 border-t border-slate-800">
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-medium text-slate-400 mb-1">
                Initial Balance
              </label>
              <input
                type="number"
                value={(node as any).state?.balance ?? 0}
                onChange={(e) =>
                  handleChange({
                    state: { ...(node as any).state, balance: Number(e.target.value) },
                  } as any)
                }
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-200 text-xs font-mono"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-400 mb-1">
                Target / Goal
              </label>
              <input
                type="number"
                value={(node as any).state?.goal ?? ''}
                placeholder="optional"
                onChange={(e) =>
                  handleChange({
                    state: {
                      ...(node as any).state,
                      goal: e.target.value ? Number(e.target.value) : undefined,
                    },
                  } as any)
                }
                className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-200 text-xs font-mono"
              />
            </div>
          </div>
        </div>
      )}

      {/* Delete Action */}
      <div className="pt-4 border-t border-slate-800 flex justify-end">
        <button
          onClick={() => onDeleteNode(node.id)}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-red-400 hover:text-red-300 hover:bg-red-950/40 border border-red-900/40 transition-colors"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>Delete Node</span>
        </button>
      </div>
    </div>
  );
};
