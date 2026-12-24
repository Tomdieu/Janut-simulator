import React from 'react';
import { FlowEdge, FlowNode } from '../../types/flow';

interface FlowEdgeComponentProps {
  edge: FlowEdge;
  sourceNode?: FlowNode;
  targetNode?: FlowNode;
  isActive: boolean;
  onDeleteEdge?: (edgeId: string) => void;
  onSelectEdge?: (edgeId: string) => void;
  isSelected?: boolean;
}

export function getNodePortCoords(node: FlowNode, port: string): { x: number; y: number } {
  const width = 230;

  if (port === 'in') {
    return {
      x: node.position.x,
      y: node.position.y + 45,
    };
  }

  if (port === 'out_a' || port === 'out_true' || port === 'loop_continue') {
    return {
      x: node.position.x + width,
      y: node.position.y + 38,
    };
  }

  if (port === 'out_b' || port === 'out_false' || port === 'loop_exit') {
    return {
      x: node.position.x + width,
      y: node.position.y + 88,
    };
  }

  return {
    x: node.position.x + width,
    y: node.position.y + 45,
  };
}

export function calculateBezierPath(
  source: { x: number; y: number },
  target: { x: number; y: number },
  isLoopBack: boolean = false
): { d: string; midX: number; midY: number } {
  if (isLoopBack || target.x < source.x) {
    const loopDip = Math.max(source.y, target.y) + 90;
    const cx1 = source.x + 80;
    const cy1 = loopDip;
    const cx2 = target.x - 80;
    const cy2 = loopDip;

    const d = `M ${source.x} ${source.y} C ${cx1} ${cy1}, ${cx2} ${cy2}, ${target.x} ${target.y}`;
    const midX = (source.x + target.x) / 2;
    const midY = loopDip - 10;
    return { d, midX, midY };
  }

  const dx = Math.abs(target.x - source.x);
  const curvature = Math.max(60, dx * 0.45);

  const cx1 = source.x + curvature;
  const cy1 = source.y;
  const cx2 = target.x - curvature;
  const cy2 = target.y;

  const d = `M ${source.x} ${source.y} C ${cx1} ${cy1}, ${cx2} ${cy2}, ${target.x} ${target.y}`;
  const midX = (source.x + target.x) / 2;
  const midY = (source.y + target.y) / 2;

  return { d, midX, midY };
}

export const FlowEdgeComponent: React.FC<FlowEdgeComponentProps> = ({
  edge,
  sourceNode,
  targetNode,
  isActive,
  onDeleteEdge,
  onSelectEdge,
  isSelected,
}) => {
  if (!sourceNode || !targetNode) return null;

  const sourcePos = getNodePortCoords(sourceNode, edge.sourcePort);
  const targetPos = getNodePortCoords(targetNode, edge.targetPort);

  const isLoop = edge.isLoopBack || targetPos.x < sourcePos.x;
  const { d, midX, midY } = calculateBezierPath(sourcePos, targetPos, isLoop);

  const strokeColor = isActive
    ? '#0b6cf0'
    : isSelected
    ? '#18181b'
    : isLoop
    ? '#9a5b00'
    : edge.isParallelBranch
    ? '#0f766e'
    : '#a1a1aa';

  const strokeWidth = isActive ? 2.5 : isSelected ? 2 : 1.5;

  return (
    <g className="cursor-pointer group" onClick={() => onSelectEdge?.(edge.id)}>
      {/* Hit area */}
      <path d={d} fill="none" stroke="transparent" strokeWidth="20" className="pointer-events-auto" />

      {/* Main edge */}
      <path
        d={d}
        fill="none"
        stroke={strokeColor}
        strokeWidth={strokeWidth}
        strokeDasharray={isLoop ? '5 4' : isActive ? '6 4' : undefined}
        strokeLinecap="round"
        className={isActive ? 'animate-[dash_1s_linear_infinite]' : 'transition-colors'}
      />

      {/* Target end cap */}
      <circle cx={targetPos.x - 2.5} cy={targetPos.y} r="2.5" fill={strokeColor} />

      {/* Label */}
      {edge.label && (
        <g transform={`translate(${midX}, ${midY})`}>
          <rect
            x={-edge.label.length * 3.3 - 8}
            y="-10"
            width={edge.label.length * 6.6 + 16}
            height="20"
            rx="4"
            fill="#ffffff"
            stroke={isActive ? '#0b6cf0' : '#e7e7e8'}
            strokeWidth="1"
          />
          <text
            x="0"
            y="0.5"
            textAnchor="middle"
            dominantBaseline="central"
            fill={isActive ? '#0b6cf0' : '#66666e'}
            fontSize="10"
            fontWeight="500"
            className="select-none font-mono"
          >
            {isLoop ? `↺ ${edge.label}` : edge.label}
          </text>
        </g>
      )}

      {/* Delete control when selected */}
      {isSelected && (
        <g
          transform={`translate(${midX + 25}, ${midY - 18})`}
          onClick={(e) => {
            e.stopPropagation();
            onDeleteEdge?.(edge.id);
          }}
          className="cursor-pointer"
        >
          <circle r="8" fill="#c8251a" />
          <text
            x="0"
            y="0.5"
            textAnchor="middle"
            dominantBaseline="central"
            fill="#ffffff"
            fontSize="11"
            fontWeight="bold"
          >
            ×
          </text>
        </g>
      )}
    </g>
  );
};
