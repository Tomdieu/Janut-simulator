import type { FlowEdge, FlowNode, FlowPoint, FlowPort } from '../types/flow';

export interface CubicSegment {
  p0: FlowPoint;
  p1: FlowPoint;
  p2: FlowPoint;
  p3: FlowPoint;
}

export interface AddWaypointHandle {
  /** Index in the waypoint array where the new bend is inserted. */
  index: number;
  point: FlowPoint;
}

export interface EdgeGeometry {
  segments: CubicSegment[];
  d: string;
  source: FlowPoint;
  target: FlowPoint;
  labelPoint: FlowPoint;
  addHandles: AddWaypointHandle[];
  samples: FlowPoint[];
  cumulative: number[];
  totalLength: number;
}

/**
 * Keep connectors, arrowheads and drag handles outside the round port button
 * (the port circle is 24px wide, so its radius is 12px in canvas space).
 */
export const EDGE_PORT_CLEARANCE = 14;
export const EDGE_ORTHOGONAL_STUB = 18;
export const EDGE_ORTHOGONAL_RADIUS = 12;
export const EDGE_LOOP_DIP = 90;
export const EDGE_LABEL_OFFSET = 18;

export const EDGE_ARROW_COLORS = {
  active: '#0b6cf0',
  selected: '#18181b',
  loop: '#9a5b00',
  parallel: '#0f766e',
  default: '#71717a',
} as const;

export type EdgeMarkerKey = keyof typeof EDGE_ARROW_COLORS;

export function getEdgeMarkerKey(
  edge: FlowEdge,
  isActive: boolean,
  isSelected: boolean,
  isLoop: boolean
): EdgeMarkerKey {
  if (isActive) return 'active';
  if (isSelected) return 'selected';
  if (isLoop) return 'loop';
  if (edge.isParallelBranch) return 'parallel';
  return 'default';
}

export function getNodePortCoords(node: FlowNode, port: string): FlowPoint {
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

/** Default output port when an endpoint is dropped on a node body. */
export function defaultOutputPortForNode(node?: FlowNode): FlowPort {
  if (!node) return 'out';
  if (node.type === 'decision' || node.type === 'condition') return 'out_true';
  if (node.type === 'loop') return 'loop_continue';
  if (node.type === 'fork_join' && (node as any).subType !== 'join') return 'out_a';
  return 'out';
}

export function getDefaultControlPoints(
  source: FlowPoint,
  target: FlowPoint,
  isLoopBack: boolean = false
): { p1: FlowPoint; p2: FlowPoint } {
  if (isLoopBack || target.x < source.x) {
    const loopDip = Math.max(source.y, target.y) + EDGE_LOOP_DIP;
    return {
      p1: { x: source.x + 80, y: loopDip },
      p2: { x: target.x - 80, y: loopDip },
    };
  }

  const dx = Math.abs(target.x - source.x);
  const curvature = Math.max(60, dx * 0.45);

  return {
    p1: { x: source.x + curvature, y: source.y },
    p2: { x: target.x - curvature, y: target.y },
  };
}

export function calculateBezierPath(
  source: FlowPoint,
  target: FlowPoint,
  isLoopBack: boolean = false
): { d: string; midX: number; midY: number } {
  const { p1, p2 } = getDefaultControlPoints(source, target, isLoopBack);
  const d = `M ${source.x} ${source.y} C ${p1.x} ${p1.y}, ${p2.x} ${p2.y}, ${target.x} ${target.y}`;

  if (isLoopBack || target.x < source.x) {
    const loopDip = Math.max(source.y, target.y) + EDGE_LOOP_DIP;
    return {
      d,
      midX: (source.x + target.x) / 2,
      midY: loopDip - 10,
    };
  }

  return {
    d,
    midX: (source.x + target.x) / 2,
    midY: (source.y + target.y) / 2,
  };
}

function dist(a: FlowPoint, b: FlowPoint): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

function lerp(a: FlowPoint, b: FlowPoint, t: number): FlowPoint {
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}

function samePoint(a: FlowPoint, b: FlowPoint, tolerance = 0.5): boolean {
  return Math.abs(a.x - b.x) <= tolerance && Math.abs(a.y - b.y) <= tolerance;
}

function cleanPolyline(points: FlowPoint[]): FlowPoint[] {
  const deduped: FlowPoint[] = [];
  points.forEach((point) => {
    if (!Number.isFinite(point.x) || !Number.isFinite(point.y)) return;
    const previous = deduped[deduped.length - 1];
    if (!previous || !samePoint(previous, point)) deduped.push(point);
  });

  if (deduped.length <= 2) return deduped;

  const cleaned: FlowPoint[] = [deduped[0]];
  for (let i = 1; i < deduped.length - 1; i += 1) {
    const prev = cleaned[cleaned.length - 1];
    const current = deduped[i];
    const next = deduped[i + 1];
    const cross = (current.x - prev.x) * (next.y - current.y) - (current.y - prev.y) * (next.x - current.x);
    if (Math.abs(cross) > 0.001) cleaned.push(current);
  }
  cleaned.push(deduped[deduped.length - 1]);
  return cleaned;
}

type LegRoute = {
  elbow: FlowPoint | null;
  firstAxis: 'h' | 'v';
};

function directionBetween(a: FlowPoint, b: FlowPoint): 'h' | 'v' {
  return Math.abs(b.x - a.x) >= Math.abs(b.y - a.y) ? 'h' : 'v';
}

function reversesSegment(a: FlowPoint, b: FlowPoint, c: FlowPoint): boolean {
  // A -> B then B -> C retraces the same line in the opposite direction.
  const abx = b.x - a.x;
  const aby = b.y - a.y;
  const bcx = c.x - b.x;
  const bcy = c.y - b.y;
  const dot = abx * bcx + aby * bcy;
  if (dot >= -0.001) return false;
  const cross = abx * bcy - aby * bcx;
  return Math.abs(cross) < 0.001;
}

function buildLegCandidates(a: FlowPoint, b: FlowPoint): LegRoute[] {
  const dx = Math.abs(b.x - a.x);
  const dy = Math.abs(b.y - a.y);
  if (dx <= 0.5 && dy <= 0.5) return [];
  if (dx <= 0.5) return [{ elbow: null, firstAxis: 'v' }];
  if (dy <= 0.5) return [{ elbow: null, firstAxis: 'h' }];

  const horizontalFirst: LegRoute = {
    elbow: { x: b.x, y: a.y },
    firstAxis: 'h',
  };
  const verticalFirst: LegRoute = {
    elbow: { x: a.x, y: b.y },
    firstAxis: 'v',
  };
  return [horizontalFirst, verticalFirst];
}

function routeIsClean(
  previous: FlowPoint | undefined,
  a: FlowPoint,
  route: LegRoute,
  b: FlowPoint,
  next: FlowPoint | undefined
): boolean {
  const via = route.elbow ? [a, route.elbow, b] : [a, b];
  if (previous && reversesSegment(previous, via[0], via[1])) return false;
  if (next && reversesSegment(via[via.length - 2], b, next)) return false;
  return true;
}

function appendOrthogonalLeg(
  points: FlowPoint[],
  targetPoint: FlowPoint,
  preferredAxis: 'h' | 'v' | null,
  nextPoint?: FlowPoint
): void {
  const a = points[points.length - 1];
  const candidates = buildLegCandidates(a, targetPoint);
  if (candidates.length === 0) return;

  const previous = points.length >= 2 ? points[points.length - 2] : undefined;
  const ordered =
    preferredAxis === 'v'
      ? [...candidates].reverse()
      : preferredAxis === 'h'
      ? candidates
      : candidates;

  let chosen = ordered.find((route) =>
    routeIsClean(previous, a, route, targetPoint, nextPoint)
  );

  if (!chosen) {
    // Fall back to a dogleg that sidesteps the colliding line instead of
    // retracing it. This is what keeps a single dragged bend visible in
    // orthogonal routing.
    const axis = previous ? directionBetween(previous, a) : 'h';
    const existing = new Set(points.map((point) => `${Math.round(point.x)},${Math.round(point.y)}`));
    const offset = 48;
    const fallbackElbow =
      axis === 'v'
        ? {
            x:
              a.x < targetPoint.x
                ? Math.min(targetPoint.x, a.x + offset)
                : Math.max(targetPoint.x, a.x - offset),
            y: a.y,
          }
        : {
            x: a.x,
            y:
              a.y < targetPoint.y
                ? Math.min(targetPoint.y, a.y + offset)
                : Math.max(targetPoint.y, a.y - offset),
          };
    const fallback: LegRoute = {
      elbow: fallbackElbow,
      firstAxis: axis,
    };
    if (routeIsClean(previous, a, fallback, targetPoint, nextPoint)) {
      chosen = fallback;
    } else if (fallbackElbow) {
      // If even the offset dogleg fails, route through a second point on the
      // opposite side to guarantee a non-overlapping path.
      const x = (a.x + targetPoint.x) / 2;
      const y = (a.y + targetPoint.y) / 2;
      const safeElbow = existing.has(`${Math.round(x)},${Math.round(y)}`)
        ? { x: x + offset, y: y + offset }
        : { x, y };
      chosen = { elbow: safeElbow, firstAxis: axis };
    } else {
      chosen = ordered[0];
    }
  }

  if (!chosen) return;
  if (chosen.elbow) points.push(chosen.elbow);
  points.push(targetPoint);
}

export function buildOrthogonalPolyline(
  source: FlowPoint,
  waypoints: FlowPoint[],
  target: FlowPoint,
  isLoopBack: boolean
): FlowPoint[] {
  const stub = EDGE_ORTHOGONAL_STUB;
  const sourceStub = { x: source.x + stub, y: source.y };
  const targetStub = { x: target.x - stub, y: target.y };
  const filteredWaypoints = waypoints.filter(
    (point) => !samePoint(point, source) && !samePoint(point, target)
  );

  if (filteredWaypoints.length === 0) {
    if (isLoopBack || targetStub.x < sourceStub.x) {
      const loopY = Math.max(source.y, target.y) + EDGE_LOOP_DIP;
      return cleanPolyline([
        source,
        sourceStub,
        { x: sourceStub.x, y: loopY },
        { x: targetStub.x, y: loopY },
        targetStub,
        target,
      ]);
    }

    if (Math.abs(source.y - target.y) < 0.5) {
      return cleanPolyline([source, sourceStub, targetStub, target]);
    }
  }

  const points: FlowPoint[] = [source, sourceStub];
  filteredWaypoints.forEach((waypoint, index) => {
    const isLastWaypoint = index === filteredWaypoints.length - 1;
    const nextAnchor = isLastWaypoint ? targetStub : filteredWaypoints[index + 1];
    appendOrthogonalLeg(
      points,
      waypoint,
      null,
      isLastWaypoint ? target : nextAnchor
    );
  });

  // Ensure the final stub into the input port always approaches horizontally
  // from the left and does not double back into the target.
  appendOrthogonalLeg(points, targetStub, null, target);
  points.push(target);
  return cleanPolyline(points);
}

function straightSegment(a: FlowPoint, b: FlowPoint): CubicSegment {
  return {
    p0: a,
    p1: lerp(a, b, 1 / 3),
    p2: lerp(a, b, 2 / 3),
    p3: b,
  };
}

export function roundedPolylineSegments(
  polyline: FlowPoint[],
  radius: number = EDGE_ORTHOGONAL_RADIUS
): CubicSegment[] {
  const points = cleanPolyline(polyline);
  if (points.length < 2) return [];
  if (points.length === 2) return [straightSegment(points[0], points[1])];

  const segments: CubicSegment[] = [];
  let current = points[0];

  for (let i = 1; i < points.length - 1; i += 1) {
    const previous = points[i - 1];
    const corner = points[i];
    const next = points[i + 1];
    const incomingLength = dist(previous, corner);
    const outgoingLength = dist(corner, next);
    if (incomingLength < 0.5 || outgoingLength < 0.5) continue;

    const cut = Math.min(radius, incomingLength / 2, outgoingLength / 2);
    const incomingUnit = {
      x: (corner.x - previous.x) / incomingLength,
      y: (corner.y - previous.y) / incomingLength,
    };
    const outgoingUnit = {
      x: (next.x - corner.x) / outgoingLength,
      y: (next.y - corner.y) / outgoingLength,
    };
    const enter = {
      x: corner.x - incomingUnit.x * cut,
      y: corner.y - incomingUnit.y * cut,
    };
    const exit = {
      x: corner.x + outgoingUnit.x * cut,
      y: corner.y + outgoingUnit.y * cut,
    };

    if (dist(current, enter) > 0.05) {
      segments.push(straightSegment(current, enter));
    }

    segments.push({
      p0: enter,
      p1: { x: enter.x + (2 / 3) * (corner.x - enter.x), y: enter.y + (2 / 3) * (corner.y - enter.y) },
      p2: { x: exit.x + (2 / 3) * (corner.x - exit.x), y: exit.y + (2 / 3) * (corner.y - exit.y) },
      p3: exit,
    });
    current = exit;
  }

  const last = points[points.length - 1];
  if (dist(current, last) > 0.05) {
    segments.push(straightSegment(current, last));
  }
  return segments;
}

function smoothCurveSegments(anchors: FlowPoint[]): CubicSegment[] {
  const count = anchors.length;
  const segments: CubicSegment[] = [];

  for (let i = 0; i < count - 1; i += 1) {
    const start = anchors[i];
    const end = anchors[i + 1];
    const previous = i > 0 ? anchors[i - 1] : null;
    const next = i < count - 2 ? anchors[i + 2] : null;
    const horizontalReach = Math.max(40, Math.abs(end.x - start.x) * 0.35);

    const control1 =
      i === 0
        ? { x: start.x + horizontalReach, y: start.y }
        : {
            x: start.x + (end.x - previous!.x) / 6,
            y: start.y + (end.y - previous!.y) / 6,
          };
    const control2 =
      i === count - 2
        ? { x: end.x - horizontalReach, y: end.y }
        : {
            x: end.x - (next!.x - start.x) / 6,
            y: end.y - (next!.y - start.y) / 6,
          };

    segments.push({ p0: start, p1: control1, p2: control2, p3: end });
  }

  return segments;
}

function segmentPoint(segment: CubicSegment, t: number): FlowPoint {
  const mt = 1 - t;
  const mt2 = mt * mt;
  const mt3 = mt2 * mt;
  const t2 = t * t;
  const t3 = t2 * t;
  return {
    x:
      mt3 * segment.p0.x +
      3 * mt2 * t * segment.p1.x +
      3 * mt * t2 * segment.p2.x +
      t3 * segment.p3.x,
    y:
      mt3 * segment.p0.y +
      3 * mt2 * t * segment.p1.y +
      3 * mt * t2 * segment.p2.y +
      t3 * segment.p3.y,
  };
}

function sampleSegments(segments: CubicSegment[]): {
  samples: FlowPoint[];
  cumulative: number[];
  totalLength: number;
} {
  const samples: FlowPoint[] = [];
  const cumulative: number[] = [];
  let totalLength = 0;

  segments.forEach((segment, segmentIndex) => {
    const steps = 28;
    for (let step = segmentIndex === 0 ? 0 : 1; step <= steps; step += 1) {
      const point = segmentPoint(segment, step / steps);
      const previous = samples[samples.length - 1];
      if (previous) totalLength += dist(previous, point);
      samples.push(point);
      cumulative.push(totalLength);
    }
  });

  return { samples, cumulative, totalLength };
}

function pointAtProgressFromSamples(
  samples: FlowPoint[],
  cumulative: number[],
  totalLength: number,
  progress: number
): FlowPoint {
  if (samples.length === 0) return { x: 0, y: 0 };
  if (samples.length === 1 || totalLength <= 0) return samples[0];

  const targetLength = Math.max(0, Math.min(1, progress)) * totalLength;
  let low = 0;
  let high = cumulative.length - 1;
  while (low < high) {
    const mid = Math.floor((low + high) / 2);
    if (cumulative[mid] < targetLength) low = mid + 1;
    else high = mid;
  }
  if (low === 0) return samples[0];
  const previousLength = cumulative[low - 1];
  const currentLength = cumulative[low];
  const span = currentLength - previousLength;
  const ratio = span > 0 ? (targetLength - previousLength) / span : 0;
  return lerp(samples[low - 1], samples[low], Math.max(0, Math.min(1, ratio)));
}

export function getGeometryPointAtProgress(geometry: EdgeGeometry, progress: number): FlowPoint {
  return pointAtProgressFromSamples(
    geometry.samples,
    geometry.cumulative,
    geometry.totalLength,
    progress
  );
}

export function getSegmentsPointAtProgress(
  segments: CubicSegment[],
  progress: number
): FlowPoint {
  const sampled = sampleSegments(segments);
  return pointAtProgressFromSamples(
    sampled.samples,
    sampled.cumulative,
    sampled.totalLength,
    progress
  );
}

function toPathD(segments: CubicSegment[]): string {
  if (segments.length === 0) return '';
  const first = segments[0].p0;
  const commands = [`M ${first.x} ${first.y}`];
  segments.forEach((segment) => {
    commands.push(
      `C ${segment.p1.x} ${segment.p1.y}, ${segment.p2.x} ${segment.p2.y}, ${segment.p3.x} ${segment.p3.y}`
    );
  });
  return commands.join(' ');
}

export function buildEdgeGeometry(
  edge: FlowEdge,
  sourceNode: FlowNode,
  targetNode: FlowNode
): EdgeGeometry {
  const portSource = getNodePortCoords(sourceNode, edge.sourcePort);
  const portTarget = getNodePortCoords(targetNode, edge.targetPort);
  const isLoop = Boolean(edge.isLoopBack || portTarget.x < portSource.x);
  // Leave a small gap after the output port and before the input port so the
  // arrowhead and handles are visible instead of sitting under the port dot.
  const source = {
    x: portSource.x + EDGE_PORT_CLEARANCE,
    y: portSource.y,
  };
  const target = {
    x: portTarget.x - EDGE_PORT_CLEARANCE,
    y: portTarget.y,
  };
  const waypoints = (edge.waypoints || [])
    .filter(
      (point) =>
        point &&
        Number.isFinite(point.x) &&
        Number.isFinite(point.y)
    )
    .map((point) => ({ x: point.x, y: point.y }));
  const isOrthogonal = edge.routing === 'orthogonal';

  let segments: CubicSegment[];
  let explicitLabelPoint: FlowPoint | null = null;

  if (waypoints.length === 0 && !isOrthogonal) {
    const controlPoints = getDefaultControlPoints(source, target, isLoop);
    const legacyLabel = calculateBezierPath(source, target, isLoop);
    segments = [
      {
        p0: source,
        p1: controlPoints.p1,
        p2: controlPoints.p2,
        p3: target,
      },
    ];
    explicitLabelPoint = { x: legacyLabel.midX, y: legacyLabel.midY };
  } else if (isOrthogonal) {
    const polyline = buildOrthogonalPolyline(source, waypoints, target, isLoop);
    segments = roundedPolylineSegments(polyline);
  } else {
    segments = smoothCurveSegments([source, ...waypoints, target]);
  }

  const sampled = sampleSegments(segments);
  const centeredLabelPoint = pointAtProgressFromSamples(
    sampled.samples,
    sampled.cumulative,
    sampled.totalLength,
    0.5
  );

  // Place the label slightly off the connector so the line, arrow and bend
  // handles stay visible underneath it.
  let labelPoint: FlowPoint = explicitLabelPoint || centeredLabelPoint;
  if (!explicitLabelPoint) {
    const before = pointAtProgressFromSamples(
      sampled.samples,
      sampled.cumulative,
      sampled.totalLength,
      0.47
    );
    const after = pointAtProgressFromSamples(
      sampled.samples,
      sampled.cumulative,
      sampled.totalLength,
      0.53
    );
    const tx = after.x - before.x;
    const ty = after.y - before.y;
    const tangentLength = Math.hypot(tx, ty);
    if (tangentLength > 0.001) {
      let nx = -ty / tangentLength;
      let ny = tx / tangentLength;
      if (Math.abs(tx) >= Math.abs(ty)) {
        if (ny > 0) {
          nx = -nx;
          ny = -ny;
        }
      } else if (nx < 0) {
        nx = -nx;
        ny = -ny;
      }
      labelPoint = {
        x: centeredLabelPoint.x + nx * EDGE_LABEL_OFFSET,
        y: centeredLabelPoint.y + ny * EDGE_LABEL_OFFSET,
      };
    }
  } else {
    labelPoint = {
      x: explicitLabelPoint.x,
      y: explicitLabelPoint.y - EDGE_LABEL_OFFSET,
    };
  }

  const addHandles: AddWaypointHandle[] = [];
  const spans = waypoints.length + 1;
  for (let index = 0; index < spans; index += 1) {
    const fraction = (index + 0.5) / spans;
    addHandles.push({
      index,
      point: pointAtProgressFromSamples(
        sampled.samples,
        sampled.cumulative,
        sampled.totalLength,
        fraction
      ),
    });
  }

  return {
    segments,
    d: toPathD(segments),
    source,
    target,
    labelPoint,
    addHandles,
    samples: sampled.samples,
    cumulative: sampled.cumulative,
    totalLength: sampled.totalLength,
  };
}
