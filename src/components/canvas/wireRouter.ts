import type { Point2D } from '../../utils/breadboardLayout';

export interface WireRouteResult {
  pathD: string;
  points: Point2D[];
  midPoint: Point2D;
}

/**
 * Generates clean orthogonal Manhattan SVG path between two points.
 * Uses a deterministic channel offset (based on wire index/hash) so parallel
 * wires remain visually distinguishable.
 */
export function routeOrthogonalWire(
  from: Point2D,
  to: Point2D,
  laneOffset = 0,
): WireRouteResult {
  const dx = to.x - from.x;
  const dy = to.y - from.y;

  if (Math.abs(dx) < 1 && Math.abs(dy) < 1) {
    return {
      pathD: `M ${from.x} ${from.y} L ${to.x} ${to.y}`,
      points: [from, to],
      midPoint: from,
    };
  }

  // Straight horizontal or vertical line
  if (Math.abs(dx) < 1 || Math.abs(dy) < 1) {
    const mid = { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 };
    return {
      pathD: `M ${from.x} ${from.y} L ${to.x} ${to.y}`,
      points: [from, to],
      midPoint: mid,
    };
  }

  const nudge = ((laneOffset % 5) - 2) * 5;
  let points: Point2D[];

  if (Math.abs(dx) >= Math.abs(dy)) {
    // Horizontal-first Z-bend through midpoint X
    const midX = Math.round((from.x + to.x) / 2) + nudge;
    points = [from, { x: midX, y: from.y }, { x: midX, y: to.y }, to];
  } else {
    // Vertical-first Z-bend through midpoint Y
    const midY = Math.round((from.y + to.y) / 2) + nudge;
    points = [from, { x: from.x, y: midY }, { x: to.x, y: midY }, to];
  }

  // Build rounded-corner SVG path for crisp jumper-wire aesthetics
  const radius = 5;
  const segments: string[] = [`M ${points[0]!.x} ${points[0]!.y}`];

  for (let i = 1; i < points.length - 1; i++) {
    const prev = points[i - 1]!;
    const curr = points[i]!;
    const next = points[i + 1]!;

    const v1x = curr.x - prev.x;
    const v1y = curr.y - prev.y;
    const v2x = next.x - curr.x;
    const v2y = next.y - curr.y;

    const len1 = Math.hypot(v1x, v1y);
    const len2 = Math.hypot(v2x, v2y);
    const r = Math.min(radius, len1 / 2, len2 / 2);

    if (r < 1) {
      segments.push(`L ${curr.x} ${curr.y}`);
      continue;
    }

    const pInX = curr.x - (v1x / len1) * r;
    const pInY = curr.y - (v1y / len1) * r;
    const pOutX = curr.x + (v2x / len2) * r;
    const pOutY = curr.y + (v2y / len2) * r;

    segments.push(`L ${pInX} ${pInY}`);
    segments.push(`Q ${curr.x} ${curr.y} ${pOutX} ${pOutY}`);
  }

  const last = points[points.length - 1]!;
  segments.push(`L ${last.x} ${last.y}`);

  const midIdx = Math.floor(points.length / 2);
  const pA = points[midIdx - 1]!;
  const pB = points[midIdx]!;
  const midPoint = { x: (pA.x + pB.x) / 2, y: (pA.y + pB.y) / 2 };

  return {
    pathD: segments.join(' '),
    points,
    midPoint,
  };
}
