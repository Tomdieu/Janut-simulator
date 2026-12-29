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
  Flag,
  Move,
  Lock,
  AlertCircle,
  Globe,
} from 'lucide-react';
import { FlowNode, FlowPort } from '../../types/flow';

interface FlowNodeComponentProps {
  node: FlowNode;
  isActive: boolean;
  /** The run finished on this node: draw it orange instead of blue. */
  isFinished?: boolean;
  isSelected: boolean;
  hasError?: boolean;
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
  isFinished = false,
  isSelected,
  hasError = false,
  canModify = true,
  onForkScene,
  liveState,
  onSelect,
  onDelete,
  onStartConnection,
  onCompleteConnection,
  onMouseDown,
}) => {
  const getNodeVisualConfig = () => {
    switch (node.type) {
      case 'start_end': {
        const isStart =
          (node as any).subType === 'start' || node.title.toLowerCase().includes('start');
        return {
          icon: isStart ? (
            <Play className="w-3 h-3 text-ok fill-current" />
          ) : (
            <Flag className="w-3 h-3 text-danger" />
          ),
          badgeText: isStart ? 'Start' : 'End',
          tone: isStart ? 'text-ok' : 'text-danger',
        };
      }
      case 'process':
      case 'action':
        return {
          icon: <Square className="w-3 h-3 text-accent" />,
          badgeText: 'Process',
          tone: 'text-accent',
        };
      case 'decision':
      case 'condition':
        return {
          icon: <Diamond className="w-3 h-3 text-warn" />,
          badgeText: 'Decision',
          tone: 'text-warn',
        };
      case 'input_output':
        return {
          icon: <FileText className="w-3 h-3 text-[#4338ca]" />,
          badgeText: (node as any).ioType === 'input' ? 'Input' : 'Output',
          tone: 'text-[#4338ca]',
        };
      case 'data_store':
      case 'entity':
        return {
          icon: <Database className="w-3 h-3 text-[#0e7490]" />,
          badgeText: 'Data store',
          tone: 'text-[#0e7490]',
        };
      case 'http_request':
        return {
          icon: <Globe className="w-3 h-3 text-[#0369a1]" />,
          badgeText: `HTTP ${(node as any).request?.method || 'GET'}`,
          tone: 'text-[#0369a1]',
        };
      case 'fork_join':
        return {
          icon: <GitFork className="w-3 h-3 text-[#0f766e]" />,
          badgeText: (node as any).subType === 'fork' ? 'Fork' : 'Join',
          tone: 'text-[#0f766e]',
        };
      case 'loop':
        return {
          icon: <Repeat className="w-3 h-3 text-[#7c3aed]" />,
          badgeText: 'Loop',
          tone: 'text-[#7c3aed]',
        };
      case 'actor':
      default:
        return {
          icon: <User className="w-3 h-3 text-muted" />,
          badgeText: 'Actor',
          tone: 'text-muted',
        };
    }
  };

  const config = getNodeVisualConfig();
  const stateValues = liveState || ((node as any).state || {});

  const hasDualOutputs =
    node.type === 'decision' ||
    node.type === 'condition' ||
    node.type === 'loop' ||
    (node.type === 'fork_join' && (node as any).subType !== 'join');

  return (
    <div
      data-node-id={node.id}
      style={{
        transform: `translate3d(${node.position.x}px, ${node.position.y}px, 0)`,
        width: 230,
      }}
      className={`absolute select-none group border bg-panel transition-[box-shadow,border-color] duration-150 rounded-lg ${
        canModify ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer'
      } ${
        isActive
          ? hasError
            ? 'border-danger ring-2 ring-danger/25 shadow-[0_4px_16px_-4px_rgba(200,37,26,0.35)]'
            : isFinished
            ? 'border-finish ring-2 ring-finish/30 shadow-[0_4px_16px_-4px_rgba(234,88,12,0.4)]'
            : 'border-accent ring-2 ring-accent/25 shadow-[0_4px_16px_-4px_rgba(11,108,240,0.35)]'
          : hasError
          ? 'border-danger ring-1 ring-danger/20 shadow-[0_1px_2px_rgba(200,37,26,0.08)]'
          : isSelected
          ? 'border-ink ring-1 ring-ink/15 shadow-md'
          : 'border-line hover:border-line-strong shadow-[0_1px_2px_rgba(0,0,0,0.04)]'
      }`}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(node.id);
      }}
      onMouseDown={(e) => onMouseDown(node.id, e)}
    >
      {/* Input port */}
      {!(node.type === 'start_end' && (node as any).subType === 'start') && (
        <div
          title={canModify ? 'Input port' : 'Read-only view'}
          data-port="in"
          className={`absolute -left-3 top-11 w-6 h-6 rounded-full bg-panel border-2 ${
            canModify
              ? 'border-line-strong hover:bg-accent hover:border-accent cursor-crosshair'
              : 'border-line opacity-60 cursor-not-allowed'
          } flex items-center justify-center transition-colors z-20`}
          onMouseDown={(e) => {
            e.stopPropagation();
          }}
          onMouseUp={(e) => {
            e.stopPropagation();
            if (!canModify) {
              onForkScene?.();
              return;
            }
            onCompleteConnection(node.id, 'in');
          }}
        >
          <div className="w-1.5 h-1.5 rounded-full bg-line-strong pointer-events-none" />
        </div>
      )}

      {/* Header */}
      <div
        className={`px-3 py-2 rounded-t-[7px] border-b ${
          hasError ? 'border-[#f2c2be] bg-danger-soft/60' : 'border-line bg-subtle'
        } flex items-center justify-between ${
          canModify ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer'
        }`}
      >
        <div className="flex items-center gap-1.5 overflow-hidden">
          {canModify ? (
            <span title="Drag to move" className="inline-flex items-center">
              <Move className="w-3 h-3 text-faint group-hover:text-muted transition-colors shrink-0" />
            </span>
          ) : (
            <span title="Read-only" className="inline-flex items-center">
              <Lock className="w-3 h-3 text-faint shrink-0" />
            </span>
          )}
          {config.icon}
          <span className="text-[12px] font-medium tracking-tight truncate text-ink">
            {node.title}
          </span>
        </div>

        <div className="flex items-center gap-1">
          {hasError && (
            <span title="This node failed during execution" className="inline-flex shrink-0">
              <AlertCircle className="w-3.5 h-3.5 text-danger" />
            </span>
          )}
          <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
            {canModify ? (
              <button
                title="Delete node"
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete(node.id);
                }}
                className="p-0.5 text-faint hover:text-danger transition-colors rounded"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            ) : onForkScene ? (
              <button
                title="Fork to edit this node"
                onClick={(e) => {
                  e.stopPropagation();
                  onForkScene();
                }}
                className="p-0.5 text-muted hover:text-ink transition-colors rounded"
              >
                <GitFork className="w-3 h-3" />
              </button>
            ) : null}
          </div>
        </div>
      </div>

      {/* Body */}
      <div className="p-3 text-xs space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className={`text-[9.5px] font-mono font-medium tracking-[0.06em] uppercase ${config.tone}`}>
            {config.badgeText}
          </span>
          {node.swimlaneId && (
            <span className="text-[9.5px] px-1.5 py-0.5 rounded border border-line bg-subtle text-muted font-mono">
              {node.swimlaneId.replace('lane-', '')}
            </span>
          )}
        </div>

        {node.description && (
          <p className="text-[11px] text-muted leading-snug">{node.description}</p>
        )}

        {node.type === 'start_end' && (node as any).stateConstraint && (
          <div className="pt-1.5 border-t border-line text-[10px] font-mono text-ink/80 break-words">
            <span className="text-faint">When </span>
            <span>{(node as any).stateConstraint}</span>
          </div>
        )}

        {(node.type === 'process' || node.type === 'action') && (() => {
          const ops = (node as any).assignments as Array<{ target: string; expression: string }> | undefined;
          if (ops && ops.length > 0) {
            const visible = ops.slice(0, 2);
            const remaining = ops.length - visible.length;
            return (
              <div className="pt-1.5 border-t border-line font-mono text-[10px] space-y-0.5">
                <div className="text-faint uppercase tracking-wide text-[9px]">
                  Operations ({ops.length})
                </div>
                {visible.map((op, i) => (
                  <div key={i} className="truncate text-ink/85">
                    {op.target || '?'} = {op.expression || '?'}
                  </div>
                ))}
                {remaining > 0 && (
                  <div className="text-faint">+{remaining} more operation{remaining > 1 ? 's' : ''}</div>
                )}
              </div>
            );
          }
          if ((node as any).valueAmount !== undefined) {
            const prefix = (node as any).currency || '';
            const suffix = node.unit && node.unit !== prefix ? ` ${node.unit}` : '';
            return (
              <div className="flex items-center justify-between pt-1.5 border-t border-line font-mono text-[11px]">
                <span className="text-faint">Value</span>
                <span className="font-medium text-ink">
                  {prefix}
                  {(node as any).valueAmount}
                  {suffix}
                </span>
              </div>
            );
          }
          return null;
        })()}

        {(node.type === 'decision' || node.type === 'condition') && (
          <div className="space-y-1 pt-1.5 border-t border-line font-mono text-[11px]">
            {(node as any).ruleType === 'percentage_split' ? (
              <>
                <div className="flex justify-between text-ink/85">
                  <span className="truncate">A · {(node as any).branchALabel || 'Branch A'}</span>
                  <span className="text-warn">{(node as any).splitPercentageA ?? 50}%</span>
                </div>
                <div className="flex justify-between text-ink/85">
                  <span className="truncate">B · {(node as any).branchBLabel || 'Branch B'}</span>
                  <span className="text-warn">{(node as any).splitPercentageB ?? 50}%</span>
                </div>
              </>
            ) : (
              <div className="text-ink/85 break-words">
                {(node as any).conditionExpression ||
                  `${(node as any).thresholdVariable || 'token.amount'} ${
                    (node as any).thresholdOperator || '>='
                  } ${(node as any).thresholdValue ?? 0}`}
              </div>
            )}
          </div>
        )}

        {node.type === 'loop' && (
          <div className="pt-1.5 border-t border-line font-mono text-[10px] space-y-1">
            <div className="flex justify-between text-ink/85">
              <span className="text-faint">
                {(node as any).maxIterationsExpression ? 'Limit formula' : 'Max iterations'}
              </span>
              <span
                className="font-medium truncate max-w-[60%]"
                title={
                  (node as any).maxIterationsExpression
                    ? `Fallback max iterations: ${(node as any).maxIterations}`
                    : undefined
                }
              >
                {(node as any).maxIterationsExpression || (node as any).maxIterations}
              </span>
            </div>
            <div className="truncate text-muted">{(node as any).loopCondition}</div>
          </div>
        )}

        {node.type === 'http_request' && (() => {
          const request = (node as any).request || {};
          const mocked = Boolean(request.mock?.enabled);
          return (
            <div className="space-y-1 pt-1.5 border-t border-line font-mono text-[10.5px]">
              <div className="truncate text-ink/85">{request.url || 'No URL set'}</div>
              <div className="flex justify-between text-faint">
                <span>{(request.timeoutMs || 10000) / 1000}s timeout</span>
                <span>{mocked ? 'Mock' : 'Live'}</span>
              </div>
            </div>
          );
        })()}

        {(node.type === 'data_store' || node.type === 'entity') && (() => {
          const skipKeys = new Set(['currency', 'unit', 'metadata', 'goal']);
          const entries = Object.entries(stateValues).filter(
            ([k, v]) =>
              !skipKeys.has(k) &&
              (typeof v === 'number' || typeof v === 'string' || typeof v === 'boolean')
          );
          const cur = typeof stateValues.currency === 'string' ? stateValues.currency : '';
          const unit = typeof stateValues.unit === 'string' ? stateValues.unit : '';
          const hasGoal =
            typeof stateValues.goal === 'number' &&
            stateValues.goal > 0 &&
            stateValues.balance !== undefined;

          if (entries.length === 0 && !hasGoal) return null;

          return (
            <div className="space-y-1 pt-1.5 border-t border-line">
              {entries.slice(0, 4).map(([k, v]) => {
                const isBalance = k === 'balance' && typeof v === 'number';
                const formatted = isBalance
                  ? `${cur}${cur === '$' ? v.toFixed(2) : v}${!cur && unit ? ` ${unit}` : ''}`
                  : String(v);
                return (
                  <div key={k} className="flex items-center justify-between gap-2 font-mono text-[10.5px]">
                    <span className="text-faint truncate">{k}</span>
                    <span className="font-semibold text-ink tabular-nums truncate max-w-[125px]">
                      {formatted}
                    </span>
                  </div>
                );
              })}
              {entries.length > 4 && (
                <div className="text-[10px] font-mono text-faint">+{entries.length - 4} more</div>
              )}
              {hasGoal && (
                <div className="space-y-1 pt-0.5">
                  <div className="flex justify-between text-[10px] font-mono">
                    <span className="text-faint">
                      Goal {cur}
                      {stateValues.goal}
                      {!cur && unit ? ` ${unit}` : ''}
                    </span>
                    <span className="text-ink">
                      {Math.min(100, Math.round((Number(stateValues.balance) / stateValues.goal) * 100))}%
                    </span>
                  </div>
                  <div className="w-full bg-inset h-1 rounded-full overflow-hidden">
                    <div
                      className="bg-accent h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${Math.min(
                          100,
                          (Number(stateValues.balance) / stateValues.goal) * 100
                        )}%`,
                      }}
                    />
                  </div>
                </div>
              )}
            </div>
          );
        })()}
      </div>

      {/* Output ports */}
      {!(node.type === 'start_end' && (node as any).subType === 'end') && (
        <>
          {hasDualOutputs ? (
            <>
              <div
                title="Branch A / continue"
                data-port="out_a"
                className="absolute -right-3 top-9 w-6 h-6 rounded-full bg-panel border-2 border-warn flex items-center justify-center hover:bg-warn hover:border-warn transition-colors cursor-crosshair z-20 group/port"
                onMouseDown={(e) => {
                  e.stopPropagation();
                  onStartConnection(
                    node.id,
                    node.type === 'loop' ? 'loop_continue' : 'out_a',
                    e
                  );
                }}
              >
                <span className="text-[9px] font-mono font-semibold text-warn group-hover/port:text-white">
                  {node.type === 'loop' ? '↻' : 'A'}
                </span>
              </div>

              <div
                title="Branch B / exit"
                data-port="out_b"
                className="absolute -right-3 top-22 w-6 h-6 rounded-full bg-panel border-2 border-warn flex items-center justify-center hover:bg-warn hover:border-warn transition-colors cursor-crosshair z-20 group/port"
                onMouseDown={(e) => {
                  e.stopPropagation();
                  onStartConnection(
                    node.id,
                    node.type === 'loop' ? 'loop_exit' : 'out_b',
                    e
                  );
                }}
              >
                <span className="text-[9px] font-mono font-semibold text-warn group-hover/port:text-white">
                  {node.type === 'loop' ? '→' : 'B'}
                </span>
              </div>
            </>
          ) : (
            <div
              title="Output port"
              data-port="out"
              className="absolute -right-3 top-11 w-6 h-6 rounded-full bg-panel border-2 border-line-strong flex items-center justify-center hover:bg-accent hover:border-accent transition-colors cursor-crosshair z-20"
              onMouseDown={(e) => {
                e.stopPropagation();
                onStartConnection(node.id, 'out', e);
              }}
            >
              <div className="w-1.5 h-1.5 rounded-full bg-line-strong pointer-events-none" />
            </div>
          )}
        </>
      )}
    </div>
  );
};
