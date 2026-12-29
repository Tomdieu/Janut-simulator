import React from 'react';
import { FlowEdge, FlowNode, FlowPoint } from '../../types/flow';
import {
  EDGE_ARROW_COLORS,
  buildEdgeGeometry,
  getEdgeMarkerKey,
} from '../../lib/edgeGeometry';

interface FlowEdgeComponentProps {
  edge: FlowEdge;
  sourceNode?: FlowNode;
  targetNode?: FlowNode;
  isActive: boolean;
  canModify?: boolean;
  onDeleteEdge?: (edgeId: string) => void;
  onSelectEdge?: (edgeId: string) => void;
  isSelected?: boolean;
  onStartWaypointDrag?: (edgeId: string, index: number, e: React.MouseEvent) => void;
  onStartAddWaypoint?: (
    edgeId: string,
    insertIndex: number,
    point: FlowPoint,
    e: React.MouseEvent
  ) => void;
  onRemoveWaypoint?: (edgeId: string, index: number) => void;
  onStartReconnect?: (
    edgeId: string,
    endpoint: 'source' | 'target',
    e: React.MouseEvent
  ) => void;
}

export const FlowEdgeComponent: React.FC<FlowEdgeComponentProps> = ({
  edge,
  sourceNode,
  targetNode,
  isActive,
  canModify = true,
  onDeleteEdge,
  onSelectEdge,
  isSelected,
  onStartWaypointDrag,
  onStartAddWaypoint,
  onRemoveWaypoint,
  onStartReconnect,
}) => {
  if (!sourceNode || !targetNode) return null;

  const geometry = buildEdgeGeometry(edge, sourceNode, targetNode);
  const { d, source, target, labelPoint, addHandles } = geometry;
  const midX = labelPoint.x;
  const midY = labelPoint.y;

  const isLoop = Boolean(edge.isLoopBack || target.x < source.x);
  const markerKey = getEdgeMarkerKey(edge, isActive, isSelected ?? false, isLoop);
  const strokeColor = EDGE_ARROW_COLORS[markerKey];
  const strokeWidth = isActive ? 2.5 : isSelected ? 2 : 1.5;
  const waypoints = edge.waypoints || [];
  const interactive = isSelected && canModify;
  const displayLabel = edge.label ? (isLoop ? `↺ ${edge.label}` : edge.label) : '';
  const labelWidth = displayLabel ? Math.max(28, displayLabel.length * 6.6 + 16) : 0;
  const deletePoint = {
    x: displayLabel ? midX + labelWidth / 2 + 15 : midX + 22,
    y: displayLabel ? midY : midY - 18,
  };

  return (
    <g
      className="cursor-pointer group"
      onClick={(e) => {
        e.stopPropagation();
        onSelectEdge?.(edge.id);
      }}
    >
      {/* Hit area */}
      <path
        d={d}
        fill="none"
        stroke="transparent"
        strokeWidth="20"
        className="pointer-events-auto"
      />

      {/* Main edge with direction arrow at the target end */}
      <path
        d={d}
        fill="none"
        stroke={strokeColor}
        strokeWidth={strokeWidth}
        strokeDasharray={isLoop ? '5 4' : isActive ? '6 4' : undefined}
        strokeLinecap="round"
        markerEnd={`url(#edge-arrow-${markerKey})`}
        className={isActive ? 'animate-[dash_1s_linear_infinite]' : 'transition-colors'}
      />

      {/* Start end cap */}
      <circle cx={source.x} cy={source.y} r="3" fill={strokeColor} />

      {/* Label */}
      {displayLabel && (
        <g transform={`translate(${midX}, ${midY})`}>
          <rect
            x={-labelWidth / 2}
            y="-10"
            width={labelWidth}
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
            fill={isActive ? '#0b6cf0' : '#52525b'}
            fontSize="10"
            fontWeight="500"
            className="select-none font-mono"
          >
            {displayLabel}
          </text>
        </g>
      )}

      {/* Delete control when selected */}
      {isSelected && (
        <g
          transform={`translate(${deletePoint.x}, ${deletePoint.y})`}
          onClick={(e) => {
            e.stopPropagation();
            onDeleteEdge?.(edge.id);
          }}
          className="cursor-pointer"
          style={{ pointerEvents: 'auto' }}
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

      {/* Draw.io-style routing handles for the selected edge */}
      {interactive && (
        <>
          {/* Endpoint reconnect handles */}
          <g
            transform={`translate(${source.x}, ${source.y})`}
            className="cursor-crosshair"
            style={{ pointerEvents: 'auto' }}
            onMouseDown={(e) => {
              e.stopPropagation();
              e.preventDefault();
              onStartReconnect?.(edge.id, 'source', e);
            }}
          >
            <title>Drag to reconnect the start of this edge</title>
            <circle r="5.5" fill="#ffffff" stroke="#0b6cf0" strokeWidth="2" />
          </g>
          <g
            transform={`translate(${target.x}, ${target.y})`}
            className="cursor-crosshair"
            style={{ pointerEvents: 'auto' }}
            onMouseDown={(e) => {
              e.stopPropagation();
              e.preventDefault();
              onStartReconnect?.(edge.id, 'target', e);
            }}
          >
            <title>Drag to reconnect the end of this edge</title>
            <circle r="5.5" fill="#ffffff" stroke="#0b6cf0" strokeWidth="2" />
          </g>

          {/* Existing bend points */}
          {waypoints.map((waypoint, index) => (
            <g
              key={`waypoint-${index}`}
              transform={`translate(${waypoint.x}, ${waypoint.y})`}
              className="cursor-move"
              style={{ pointerEvents: 'auto' }}
              onMouseDown={(e) => {
                e.stopPropagation();
                e.preventDefault();
                onStartWaypointDrag?.(edge.id, index, e);
              }}
              onDoubleClick={(e) => {
                e.stopPropagation();
                onRemoveWaypoint?.(edge.id, index);
              }}
            >
              <title>Drag to move · Double-click to remove bend</title>
              <circle r="6" fill="#ffffff" stroke="#0b6cf0" strokeWidth="2" />
              <circle r="2" fill="#0b6cf0" />
            </g>
          ))}

          {/* Add-bend handles: drag one to create a new bend */}
          {addHandles.map((handle) => (
            <g
              key={`add-waypoint-${handle.index}`}
              transform={`translate(${handle.point.x}, ${handle.point.y})`}
              className="cursor-copy"
              style={{ pointerEvents: 'auto' }}
              onMouseDown={(e) => {
                e.stopPropagation();
                e.preventDefault();
                onStartAddWaypoint?.(edge.id, handle.index, handle.point, e);
              }}
            >
              <title>Drag to add a bend in the connector</title>
              <circle
                r="6"
                fill="#ffffff"
                stroke="#0b6cf0"
                strokeWidth="1.25"
                strokeDasharray="2 1.5"
              />
              <text
                x="0"
                y="0.5"
                textAnchor="middle"
                dominantBaseline="central"
                fill="#0b6cf0"
                fontSize="11"
                fontWeight="600"
                className="select-none"
              >
                +
              </text>
            </g>
          ))}
        </>
      )}
    </g>
  );
};
