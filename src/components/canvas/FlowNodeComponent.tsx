import React from 'react';
import {
  Play,
  Square,
  Diamond,
  FileText,
  Database,
  GitFork,
  Repeat,
  User,
  Trash2,
  CheckCircle,
  Flag,
  ArrowRight,
  Shield,
  Layers,
  Move,
  Lock,
} from 'lucide-react';
import { FlowNode, FlowPort } from '../../types/flow';

interface FlowNodeComponentProps {
  node: FlowNode;
  isActive: boolean;
  isSelected: boolean;
  canModify?: boolean;
  onForkScene?: () => void;
  liveState?: Record<string, any>;
  onSelect: (nodeId: string) => void;
  onDelete: (nodeId: string) => void;
  onStartConnection: (nodeId: string, port: FlowPort, e: React.MouseEvent) => void;
  onCompleteConnection: (nodeId: string, port: FlowPort) => void;
  onMouseDown: (nodeId: string, e: React.MouseEvent) => void;
}

export const FlowNodeComponent: React.FC<FlowNodeComponentProps> = ({
  node,
  isActive,
  isSelected,
  canModify = true,
  onForkScene,
  liveState,
  onSelect,
  onDelete,
  onStartConnection,
  onCompleteConnection,
  onMouseDown,
}) => {
  // Determine flowchart visual archetype
  const getNodeVisualConfig = () => {
    switch (node.type) {
      case 'start_end': {
        const isStart = (node as any).subType === 'start' || node.title.toLowerCase().includes('start');
        return {
          icon: isStart ? <Play className="w-3.5 h-3.5 text-emerald-400 fill-current" /> : <Flag className="w-3.5 h-3.5 text-rose-400" />,
          accentBg: isStart ? 'bg-emerald-950/70 border-emerald-600' : 'bg-rose-950/70 border-rose-600',
          headerBg: isStart ? 'bg-emerald-900/40 text-emerald-200 border-emerald-700/60' : 'bg-rose-900/40 text-rose-200 border-rose-700/60',
          badgeText: isStart ? 'TERMINATOR: START' : 'TERMINATOR: END',
          badgeColor: isStart ? 'text-emerald-400' : 'text-rose-400',
          containerRadius: 'rounded-2xl',
        };
      }
      case 'process':
      case 'action':
        return {
          icon: <Square className="w-3.5 h-3.5 text-sky-400" />,
          accentBg: 'bg-slate-900/80 border-slate-700',
          headerBg: 'bg-sky-950/60 text-sky-200 border-sky-800/60',
          badgeText: 'PROCESS',
          badgeColor: 'text-sky-400',
          containerRadius: 'rounded-xl',
        };
      case 'decision':
      case 'condition':
        return {
          icon: <Diamond className="w-3.5 h-3.5 text-amber-400 fill-amber-500/20" />,
          accentBg: 'bg-amber-950/50 border-amber-600/70',
          headerBg: 'bg-amber-900/40 text-amber-200 border-amber-700/60',
          badgeText: 'DECISION GATEWAY',
          badgeColor: 'text-amber-400',
          containerRadius: 'rounded-xl',
        };
      case 'input_output':
        return {
          icon: <FileText className="w-3.5 h-3.5 text-indigo-400" />,
          accentBg: 'bg-indigo-950/60 border-indigo-700/70',
          headerBg: 'bg-indigo-900/40 text-indigo-200 border-indigo-700/60',
          badgeText: (node as any).ioType === 'input' ? 'INPUT (I/O)' : 'OUTPUT ARTIFACT',
          badgeColor: 'text-indigo-400',
          containerRadius: 'rounded-xl',
        };
      case 'data_store':
      case 'entity':
        return {
          icon: <Database className="w-3.5 h-3.5 text-cyan-400" />,
          accentBg: 'bg-cyan-950/60 border-cyan-700/70',
          headerBg: 'bg-cyan-900/40 text-cyan-200 border-cyan-700/60',
          badgeText: 'DATA PERSISTENCE',
          badgeColor: 'text-cyan-400',
          containerRadius: 'rounded-xl',
        };
      case 'fork_join':
        return {
          icon: <GitFork className="w-3.5 h-3.5 text-teal-400" />,
          accentBg: 'bg-teal-950/60 border-teal-600/70',
          headerBg: 'bg-teal-900/40 text-teal-200 border-teal-700/60',
          badgeText: (node as any).subType === 'fork' ? 'PARALLEL FORK' : 'CONCURRENCY JOIN',
          badgeColor: 'text-teal-400',
          containerRadius: 'rounded-xl',
        };
      case 'loop':
        return {
          icon: <Repeat className="w-3.5 h-3.5 text-fuchsia-400" />,
          accentBg: 'bg-fuchsia-950/60 border-fuchsia-700/70',
          headerBg: 'bg-fuchsia-900/40 text-fuchsia-200 border-fuchsia-700/60',
          badgeText: 'LOOP / ITERATION',
          badgeColor: 'text-fuchsia-400',
          containerRadius: 'rounded-xl',
        };
      case 'actor':
      default:
        return {
          icon: <User className="w-3.5 h-3.5 text-violet-400" />,
          accentBg: 'bg-violet-950/60 border-violet-800/60',
          headerBg: 'bg-violet-900/40 text-violet-200 border-violet-700/60',
          badgeText: 'SWIMLANE ACTOR',
          badgeColor: 'text-violet-400',
          containerRadius: 'rounded-xl',
        };
    }
  };

  const config = getNodeVisualConfig();
  const stateValues = liveState || ((node as any).state || {});

  // Determine ports
  const hasDualOutputs =
    node.type === 'decision' ||
    node.type === 'condition' ||
    node.type === 'loop' ||
    node.type === 'fork_join';

  return (
    <div
      style={{
        transform: `translate3d(${node.position.x}px, ${node.position.y}px, 0)`,
        width: 230,
      }}
      className={`absolute select-none group border backdrop-blur-md transition-shadow duration-200 ${
        canModify ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer'
      } ${config.containerRadius} ${config.accentBg} ${
        isActive
          ? 'ring-2 ring-sky-400 ring-offset-2 ring-offset-slate-950 shadow-xl shadow-sky-500/25'
          : isSelected
          ? 'ring-2 ring-purple-400 shadow-md shadow-purple-500/15'
          : 'hover:border-slate-500 shadow-lg shadow-black/40'
      }`}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(node.id);
      }}
      onMouseDown={(e) => onMouseDown(node.id, e)}
    >
      {/* Input Port (Left side) - Not for start node */}
      {!(node.type === 'start_end' && (node as any).subType === 'start') && (
        <div
          title={canModify ? 'Input connection port' : 'Read-only view (Fork to rewire)'}
          className={`absolute -left-3 top-11 w-6 h-6 rounded-full bg-slate-900 border-2 ${
            canModify ? 'border-slate-400 hover:bg-sky-500 hover:border-white cursor-crosshair' : 'border-slate-600 opacity-60 cursor-not-allowed'
          } flex items-center justify-center transition-colors z-20`}
          onMouseUp={(e) => {
            e.stopPropagation();
            if (!canModify) {
              onForkScene?.();
              return;
            }
            onCompleteConnection(node.id, 'in');
          }}
        >
          <div className="w-2 h-2 rounded-full bg-slate-300 pointer-events-none" />
        </div>
      )}

      {/* Header Bar */}
      <div
        className={`px-3 py-2 ${
          node.type === 'start_end' ? 'rounded-t-2xl' : 'rounded-t-xl'
        } border-b flex items-center justify-between ${
          canModify ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer'
        } ${config.headerBg}`}
      >
        <div className="flex items-center gap-2 overflow-hidden">
          {canModify ? (
            <span title="Freely movable on all axes (X & Y)" className="inline-flex items-center">
              <Move className="w-3.5 h-3.5 text-slate-400 group-hover:text-sky-300 transition-colors shrink-0" />
            </span>
          ) : (
            <span title="Read-Only Mode: Fork this simulation to reposition or modify" className="inline-flex items-center">
              <Lock className="w-3.5 h-3.5 text-amber-400/90 shrink-0" />
            </span>
          )}
          {config.icon}
          <span className="text-xs font-semibold tracking-wide truncate text-white">
            {node.title}
          </span>
        </div>

        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          {canModify ? (
            <button
              title="Delete node"
              onClick={(e) => {
                e.stopPropagation();
                onDelete(node.id);
              }}
              className="p-1 hover:text-red-400 text-slate-400 transition-colors rounded"
            >
              <Trash2 className="w-3 h-3" />
            </button>
          ) : onForkScene ? (
            <button
              title="Fork simulation to edit this node"
              onClick={(e) => {
                e.stopPropagation();
                onForkScene();
              }}
              className="p-1 text-amber-400 hover:text-amber-300 transition-colors rounded"
            >
              <GitFork className="w-3 h-3" />
            </button>
          ) : null}
        </div>
      </div>

      {/* Body Content */}
      <div className="p-3 text-xs space-y-2">
        {/* Archetype Badge */}
        <div className="flex items-center justify-between">
          <span className={`text-[9px] font-mono font-bold tracking-wider ${config.badgeColor}`}>
            {config.badgeText}
          </span>
          {node.swimlaneId && (
            <span className="text-[9px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 font-mono">
              Lane: {node.swimlaneId.replace('lane-', '')}
            </span>
          )}
        </div>

        {/* Node Subtitle / Description */}
        {node.description && (
          <p className="text-[11px] text-slate-300 leading-tight">
            {node.description}
          </p>
        )}

        {/* Start / End State Constraints */}
        {node.type === 'start_end' && (node as any).stateConstraint && (
          <div className="pt-1.5 border-t border-slate-800 text-[10px] font-mono text-emerald-300">
            <span className="text-slate-400">Boundary: </span>
            <span>{(node as any).stateConstraint}</span>
          </div>
        )}

        {/* Process Details */}
        {(node.type === 'process' || node.type === 'action') && (node as any).valueAmount !== undefined && (
          <div className="flex items-center justify-between pt-1 border-t border-slate-800/70 text-slate-300 font-mono text-[11px]">
            <span className="text-slate-400">Payload</span>
            <span className="font-semibold text-emerald-400">
              {(node as any).currency || '$'}{(node as any).valueAmount}{' '}
              {node.unit || ''}
            </span>
          </div>
        )}

        {/* Decision / Condition Split Details */}
        {(node.type === 'decision' || node.type === 'condition') && (
          <div className="space-y-1 pt-1 border-t border-slate-800/70 font-mono text-[11px]">
            {(node as any).ruleType === 'percentage_split' ? (
              <>
                <div className="flex justify-between text-amber-300">
                  <span className="truncate">A: {(node as any).branchALabel || 'Branch A'}</span>
                  <span>{(node as any).splitPercentageA ?? 50}%</span>
                </div>
                <div className="flex justify-between text-amber-300">
                  <span className="truncate">B: {(node as any).branchBLabel || 'Branch B'}</span>
                  <span>{(node as any).splitPercentageB ?? 50}%</span>
                </div>
              </>
            ) : (
              <div className="text-amber-300">
                Rule: {(node as any).thresholdVariable || 'Val'} {(node as any).thresholdOperator || '>='}{' '}
                {(node as any).thresholdValue ?? 0}
              </div>
            )}
          </div>
        )}

        {/* Loop Controller Details */}
        {node.type === 'loop' && (
          <div className="pt-1 border-t border-slate-800/70 font-mono text-[10px] space-y-1 text-fuchsia-300">
            <div className="flex justify-between">
              <span>Max Iterations:</span>
              <span className="font-bold">{(node as any).maxIterations}</span>
            </div>
            <div className="truncate text-slate-400">
              {(node as any).loopCondition}
            </div>
          </div>
        )}

        {/* Data Store Persistence State */}
        {(node.type === 'data_store' || node.type === 'entity') && (
          <div className="space-y-1.5 pt-1 border-t border-slate-800/70">
            {stateValues.balance !== undefined && (
              <div className="flex items-center justify-between font-mono">
                <span className="text-[10px] text-slate-400">Ledger Balance</span>
                <span className="text-sm font-bold text-cyan-300 tabular-nums">
                  {stateValues.currency || '$'}{Number(stateValues.balance).toFixed(2)}
                </span>
              </div>
            )}
            {stateValues.goal && (
              <div className="space-y-1">
                <div className="flex justify-between text-[10px] text-slate-400 font-mono">
                  <span>Target: ${stateValues.goal}</span>
                  <span className="text-cyan-300 font-semibold">
                    {Math.min(100, Math.round(((stateValues.balance || 0) / stateValues.goal) * 100))}%
                  </span>
                </div>
                <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
                  <div
                    className="bg-cyan-400 h-full transition-all duration-300"
                    style={{
                      width: `${Math.min(100, ((stateValues.balance || 0) / stateValues.goal) * 100)}%`,
                    }}
                  />
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Output Ports (Right side) - Not for End terminator */}
      {!(node.type === 'start_end' && (node as any).subType === 'end') && (
        <>
          {hasDualOutputs ? (
            <>
              {/* Dual Output A / Continue */}
              <div
                title="Branch A / Continue output port"
                className="absolute -right-3 top-9 w-6 h-6 rounded-full bg-slate-900 border-2 border-amber-500 flex items-center justify-center hover:bg-amber-400 hover:border-white transition-colors cursor-crosshair z-20 group/port"
                onMouseDown={(e) => {
                  e.stopPropagation();
                  onStartConnection(
                    node.id,
                    node.type === 'loop' ? 'loop_continue' : 'out_a',
                    e
                  );
                }}
              >
                <span className="text-[9px] font-bold text-amber-300 group-hover/port:text-slate-900">
                  {node.type === 'loop' ? '↻' : 'A'}
                </span>
              </div>

              {/* Dual Output B / Exit */}
              <div
                title="Branch B / Exit output port"
                className="absolute -right-3 top-22 w-6 h-6 rounded-full bg-slate-900 border-2 border-amber-500 flex items-center justify-center hover:bg-amber-400 hover:border-white transition-colors cursor-crosshair z-20 group/port"
                onMouseDown={(e) => {
                  e.stopPropagation();
                  onStartConnection(
                    node.id,
                    node.type === 'loop' ? 'loop_exit' : 'out_b',
                    e
                  );
                }}
              >
                <span className="text-[9px] font-bold text-amber-300 group-hover/port:text-slate-900">
                  {node.type === 'loop' ? '→' : 'B'}
                </span>
              </div>
            </>
          ) : (
            /* Single Output Port */
            <div
              title="Output flow port"
              className="absolute -right-3 top-11 w-6 h-6 rounded-full bg-slate-900 border-2 border-slate-400 flex items-center justify-center hover:bg-sky-500 hover:border-white transition-colors cursor-crosshair z-20"
              onMouseDown={(e) => {
                e.stopPropagation();
                onStartConnection(node.id, 'out', e);
              }}
            >
              <div className="w-2 h-2 rounded-full bg-slate-300 pointer-events-none" />
            </div>
          )}
        </>
      )}
    </div>
  );
};
