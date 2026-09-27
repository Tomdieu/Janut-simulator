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

  // Default 'out'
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
  // If routing backward (Loop / Feedback structure)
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

  // Standard forward cubic bezier curve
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
    ? '#38BDF8' // bright cyan when active
    : isSelected
    ? '#A855F7' // purple when selected
    : isLoop
    ? '#EC4899' // pink for loop feedback
    : edge.isParallelBranch
    ? '#14B8A6' // teal for parallel branch
    : '#475569'; // slate-600

  const strokeWidth = isActive ? 3 : isSelected ? 2.5 : 2;

  return (
    <g className="cursor-pointer group" onClick={() => onSelectEdge?.(edge.id)}>
      {/* Invisible wider stroke for easier clicking */}
      <path
        d={d}
        fill="none"
        stroke="transparent"
        strokeWidth="20"
        className="pointer-events-auto"
      />

      {/* Background glow if active */}
      {isActive && (
        <path
          d={d}
          fill="none"
          stroke="#0EA5E9"
          strokeWidth="8"
          opacity="0.4"
          strokeLinecap="round"
          filter="blur(3px)"
        />
      )}

      {/* Main Edge Path */}
      <path
        d={d}
        fill="none"
        stroke={strokeColor}
        strokeWidth={strokeWidth}
        strokeDasharray={isLoop ? '6 4' : isActive ? '6 4' : undefined}
        strokeLinecap="round"
        className={isActive ? 'animate-[dash_1s_linear_infinite]' : 'transition-colors'}
      />

      {/* Target Arrow Marker Head */}
      <circle
        cx={targetPos.x - 3}
        cy={targetPos.y}
        r="3.5"
        fill={strokeColor}
      />

      {/* Edge Midpoint Label */}
      {edge.label && (
        <g transform={`translate(${midX}, ${midY})`}>
          <rect
            x={-edge.label.length * 3.5 - 10}
            y="-10"
            width={edge.label.length * 7 + 20}
            height="20"
            rx="5"
            fill="#0F172A"
            stroke={isActive ? '#38BDF8' : isLoop ? '#EC4899' : '#334155'}
            strokeWidth="1"
            className="transition-colors shadow-sm"
          />
          <text
            x="0"
            y="1"
            textAnchor="middle"
            dominantBaseline="central"
            fill={isActive ? '#38BDF8' : isLoop ? '#F472B6' : '#94A3B8'}
            fontSize="10"
            fontWeight="500"
            className="select-none font-mono"
          >
            {isLoop ? `↺ ${edge.label}` : edge.label}
          </text>
        </g>
      )}

      {/* Delete button when selected */}
      {isSelected && (
        <g
          transform={`translate(${midX + 25}, ${midY - 18})`}
          onClick={(e) => {
            e.stopPropagation();
            onDeleteEdge?.(edge.id);
          }}
          className="cursor-pointer hover:scale-110 transition-transform"
        >
          <circle r="8" fill="#EF4444" />
          <text
            x="0"
            y="1"
            textAnchor="middle"
            dominantBaseline="central"
            fill="#FFFFFF"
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
