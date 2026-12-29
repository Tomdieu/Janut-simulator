import React from 'react';
import { ArrowLeftRight, Trash2, X } from 'lucide-react';
import { FlowEdge, FlowNode } from '../../types/flow';
import { defaultOutputPortForNode } from '../../lib/edgeGeometry';
import { AvailableVariableInfo, VariableChips } from './VariableChips';

interface EdgeInspectorPanelProps {
  edge: FlowEdge;
  sourceNode?: FlowNode;
  targetNode?: FlowNode;
  availableVariables?: AvailableVariableInfo[];
  canModify?: boolean;
  onUpdateEdge: (updated: FlowEdge) => void;
  onDeleteEdge: (edgeId: string) => void;
  onClose: () => void;
  onForkScene?: () => void;
}

export const EdgeInspectorPanel: React.FC<EdgeInspectorPanelProps> = ({
  edge,
  sourceNode,
  targetNode,
  availableVariables = [],
  canModify = true,
  onUpdateEdge,
  onDeleteEdge,
  onClose,
  onForkScene,
}) => {
  const handleChange = (fields: Partial<FlowEdge>) => {
    if (!canModify) return;
    onUpdateEdge({ ...edge, ...fields });
  };

  const sourceIsDecision =
    sourceNode?.type === 'decision' || sourceNode?.type === 'condition';

  const routing = edge.routing === 'orthogonal' ? 'orthogonal' : 'curved';
  const waypointCount = edge.waypoints?.length || 0;

  const handleReverse = () => {
    if (!canModify || !sourceNode || !targetNode) return;
    onUpdateEdge({
      ...edge,
      sourceNodeId: edge.targetNodeId,
      sourcePort: defaultOutputPortForNode(targetNode),
      targetNodeId: edge.sourceNodeId,
      targetPort: 'in',
      waypoints:
        edge.waypoints && edge.waypoints.length > 0
          ? [...edge.waypoints].reverse()
          : undefined,
      isLoopBack: undefined,
    });
  };

  return (
    <div className="text-[13px]">
      <div className="flex items-center justify-between px-4 h-10 border-b border-line sticky top-0 bg-panel z-10">
        <span className="text-[13px] font-medium text-ink">Edge inspector</span>
        <button onClick={onClose} className="ds-icon-btn w-7 h-7" aria-label="Close inspector">
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="p-4 space-y-5">
        {!canModify && (
          <div className="p-3 rounded-md bg-warn-soft border border-[#ecd3a1] text-warn flex items-center justify-between gap-3">
            <div>
              <div className="text-[12px] font-medium">Read-only</div>
              <div className="text-[11px] text-warn/80">Fork this model to edit edges.</div>
            </div>
            {onForkScene && (
              <button onClick={onForkScene} className="ds-btn ds-btn-sm shrink-0">
                Fork &amp; edit
              </button>
            )}
          </div>
        )}

        <div className="rounded-md border border-line bg-subtle/60 px-3 py-2.5 text-[12px]">
          <div className="text-[11px] font-mono text-faint mb-0.5">From</div>
          <div className="text-ink truncate">{sourceNode?.title || edge.sourceNodeId}</div>
          <div className="text-[11px] font-mono text-faint mt-2 mb-0.5">To</div>
          <div className="text-ink truncate">{targetNode?.title || edge.targetNodeId}</div>
        </div>

        <div className="space-y-3">
          <div>
            <label className="ds-label">Direction</label>
            <div className="flex items-start justify-between gap-3">
              <p className="text-[11px] text-muted leading-snug">
                The arrow points at the target (end) node. Reverse swaps the start and end of this connector.
              </p>
              <button
                onClick={handleReverse}
                disabled={!canModify || !sourceNode || !targetNode}
                className="ds-btn ds-btn-sm shrink-0"
              >
                <ArrowLeftRight className="w-3.5 h-3.5" />
                <span>Reverse</span>
              </button>
            </div>
          </div>

          <div>
            <label className="ds-label">Connector path</label>
            <div className="ds-tabs w-full">
              {(
                [
                  { id: 'curved', label: 'Curved' },
                  { id: 'orthogonal', label: 'Orthogonal' },
                ] as const
              ).map((option) => (
                <button
                  key={option.id}
                  onClick={() =>
                    handleChange({ routing: option.id === 'curved' ? undefined : option.id })
                  }
                  disabled={!canModify}
                  data-active={routing === option.id}
                  className="ds-tab flex-1 justify-center"
                >
                  {option.label}
                </button>
              ))}
            </div>
            <p className="text-[11px] text-muted mt-1 leading-snug">
              Switch between smooth curves and draw.io-style right-angle connectors.
            </p>
          </div>

          <div>
            <div className="flex items-center justify-between gap-2">
              <label className="ds-label mb-0">Bends</label>
              {waypointCount > 0 && (
                <button
                  onClick={() => handleChange({ waypoints: undefined })}
                  disabled={!canModify}
                  className="text-[11px] text-muted hover:text-ink underline underline-offset-2 disabled:opacity-50"
                >
                  Clear bends
                </button>
              )}
            </div>
            <p className="text-[11px] text-muted mt-1 leading-snug">
              {waypointCount > 0
                ? `${waypointCount} custom bend${waypointCount === 1 ? '' : 's'} on this connector. Drag them on the canvas, or double-click a bend to remove it.`
                : 'Select this edge on the canvas, then drag the + handle to bend the connector around nodes. Drag the endpoint circles to reconnect it.'}
            </p>
          </div>

          <div>
            <label className="ds-label">Label</label>
            <input
              type="text"
              placeholder="e.g. approved, next step"
              value={edge.label || ''}
              onChange={(e) => handleChange({ label: e.target.value || undefined })}
              disabled={!canModify}
              className="ds-input"
            />
            <p className="text-[11px] text-muted mt-1 leading-snug">
              Shown on the edge and in the trace.
            </p>
          </div>

          <div>
            <label className="ds-label">Condition (optional)</label>
            <input
              type="text"
              placeholder="score >= 80 or store.count > 0"
              value={edge.condition || ''}
              onChange={(e) => handleChange({ condition: e.target.value || undefined })}
              disabled={!canModify}
              className="ds-input ds-input-mono"
            />
            <p className="text-[11px] text-muted mt-1 leading-snug">
              Used by multi-way decisions and guarded edges. Use variable names,{' '}
              <code>token.amount</code>, <code>iteration</code>, or <code>store-id.field</code>.
            </p>
            <div className="mt-2">
              <VariableChips variables={availableVariables} />
            </div>
          </div>

          <label className="flex items-center gap-2 text-[12px] text-ink cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(edge.isDefault)}
              onChange={(e) => handleChange({ isDefault: e.target.checked || undefined })}
              disabled={!canModify}
              className="accent-accent"
            />
            <span>Default edge (used when no condition matches)</span>
          </label>

          {!sourceIsDecision && (
            <label className="flex items-center gap-2 text-[12px] text-ink cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(edge.isLoopBack)}
                onChange={(e) => handleChange({ isLoopBack: e.target.checked || undefined })}
                disabled={!canModify}
                className="accent-accent"
              />
              <span>Loop-back edge</span>
            </label>
          )}
        </div>

        <div className="pt-4 border-t border-line flex justify-end">
          <button
            onClick={() => onDeleteEdge(edge.id)}
            disabled={!canModify}
            className="ds-btn ds-btn-ghost ds-btn-sm text-danger hover:bg-danger-soft hover:text-danger disabled:opacity-50"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Delete edge</span>
          </button>
        </div>
      </div>
    </div>
  );
};
