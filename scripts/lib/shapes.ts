import { geoArea, geoAzimuthalEqualArea, geoCentroid } from 'd3-geo';
import type { Polygon, Position } from 'geojson';
import type { LonLat, Shape } from '../../src/game/types.ts';
import { SHAPE_SIZE } from '../../src/game/types.ts';
import {
  LARGE_AREA_SHARE,
  LARGE_MAX_DIAMETERS,
  NEAR_DIAMETER_FRACTION,
  NEAR_KM,
  SHAPE_OVERRIDES,
  type Box,
} from '../data/shape-overrides.ts';

const EARTH_KM = 6371.0088;
const PADDING = 40;
/** Triangles smaller than this (square units of a 1000 × 1000 canvas) are simplified away. */
const SIMPLIFY_AREA = 4;
/** Shapes with fewer points than this are left exactly as supplied. */
export const KEEP_ALL_POINTS_BELOW = 150;
/** Pieces of land smaller than this area are invisible, and dropped. */
const MIN_PART_AREA = 14;

export type Point = [number, number];

export function insideBox([lon, lat]: LonLat, [w, s, e, n]: Box): boolean {
  const inLon = w <= e ? lon >= w && lon <= e : lon >= w || lon <= e;
  return inLon && lat >= s && lat <= n;
}

/** Undo rings wound the wrong way, which d3 reads as "everything except this island". */
export function fixWinding(polygon: Polygon): Polygon {
  if (geoArea(polygon) <= 2 * Math.PI) return polygon;
  return { type: 'Polygon', coordinates: polygon.coordinates.map((ring) => [...ring].reverse()) };
}

function thin(points: Position[], max: number): Position[] {
  const step = Math.max(1, Math.floor(points.length / max));
  return points.filter((_, i) => i % step === 0);
}

type Vector = [number, number, number];
const toVector = ([lon, lat]: LonLat): Vector => {
  const [l, p] = [(lon * Math.PI) / 180, (lat * Math.PI) / 180];
  return [Math.cos(p) * Math.cos(l), Math.cos(p) * Math.sin(l), Math.sin(p)];
};
const dot = (a: Vector, b: Vector) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const kmFromDot = (d: number) => Math.acos(Math.max(-1, Math.min(1, d))) * EARTH_KM;
const outline = (polygon: Polygon, max: number) => (thin(polygon.coordinates[0]!, max) as LonLat[]).map(toVector);

function diameterKm(polygon: Polygon): number {
  const points = outline(polygon, 100);
  let min = 1;
  for (const a of points) for (const b of points) min = Math.min(min, dot(a, b));
  return kmFromDot(min);
}

function gapKm(from: Vector[], polygon: Polygon): number {
  let max = -1;
  for (const q of outline(polygon, 40)) for (const p of from) max = Math.max(max, dot(p, q));
  return kmFromDot(max);
}

export function mainPolygons(id: string, polygons: Polygon[]): Polygon[] {
  const sorted = polygons
    .map((polygon) => ({ polygon, area: geoArea(polygon), centre: geoCentroid(polygon) }))
    .sort((a, b) => b.area - a.area);
  const override = SHAPE_OVERRIDES[id];
  let kept = sorted;
  if (override?.only) {
    const boxes = override.only;
    kept = sorted.filter((p) => boxes.some((box) => insideBox(p.centre, box)));
  } else if (!override?.all) {
    const largest = sorted[0]!;
    const diameter = diameterKm(largest.polygon);
    const coast = outline(largest.polygon, 1500);
    kept = sorted.filter((p) => {
      if (p === largest) return true;
      const gap = gapKm(coast, p.polygon);
      if (gap <= Math.max(NEAR_KM, NEAR_DIAMETER_FRACTION * diameter)) return true;
      return p.area >= LARGE_AREA_SHARE * largest.area && gap <= LARGE_MAX_DIAMETERS * diameter;
    });
  }
  if (override?.drop) {
    const boxes = override.drop;
    kept = kept.filter((p) => !boxes.some((box) => insideBox(p.centre, box)));
  }
  if (!kept.length) throw new Error(`${id}: the shape override removed every polygon`);
  return kept.map((p) => p.polygon);
}

const ringArea = (ring: Point[]) => {
  let sum = 0;
  for (let i = 0; i < ring.length; i++) {
    const [x1, y1] = ring[i]!;
    const [x2, y2] = ring[(i + 1) % ring.length]!;
    sum += x1 * y2 - x2 * y1;
  }
  return Math.abs(sum) / 2;
};

/** Visvalingam–Whyatt: repeatedly drop the point that makes the smallest triangle. */
export function simplifyRing(ring: Point[], minArea: number): Point[] {
  const points = ring.filter((p, i) => {
    const previous = ring[i - 1];
    return !previous || Math.hypot(p[0] - previous[0], p[1] - previous[1]) > 0;
  });
  const n = points.length;
  const prev = points.map((_, i) => (i + n - 1) % n);
  const next = points.map((_, i) => (i + 1) % n);
  const triangle = (i: number) => {
    const [a, b, c] = [points[prev[i]!]!, points[i]!, points[next[i]!]!];
    return Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])) / 2;
  };
  const heap: [number, number][] = [];
  const push = (item: [number, number]) => {
    let i = heap.push(item) - 1;
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (heap[parent]![0] <= item[0]) break;
      heap[i] = heap[parent]!;
      i = parent;
    }
    heap[i] = item;
  };
  const pop = () => {
    const top = heap[0]!;
    const last = heap.pop()!;
    if (heap.length) {
      let i = 0;
      for (;;) {
        let child = 2 * i + 1;
        if (child >= heap.length) break;
        if (child + 1 < heap.length && heap[child + 1]![0] < heap[child]![0]) child++;
        if (heap[child]![0] >= last[0]) break;
        heap[i] = heap[child]!;
        i = child;
      }
      heap[i] = last;
    }
    return top;
  };
  const current = points.map((_, i) => triangle(i));
  current.forEach((area, i) => push([area, i]));
  const removed = new Set<number>();
  let left = n;
  while (heap.length && left > 4) {
    const [area, i] = pop();
    if (removed.has(i) || current[i] !== area) continue;
    if (area >= minArea) break;
    removed.add(i);
    left--;
    next[prev[i]!] = next[i]!;
    prev[next[i]!] = prev[i]!;
    for (const j of [prev[i]!, next[i]!]) {
      current[j] = Math.max(area, triangle(j));
      push([current[j]!, j]);
    }
  }
  return points.filter((_, i) => !removed.has(i));
}

function ringPath(ring: Point[]): string {
  const points = ring
    .map(([x, y]): Point => [Math.round(x), Math.round(y)])
    .filter((p, i, all) => {
      const q = all[(i + all.length - 1) % all.length]!;
      return p[0] !== q[0] || p[1] !== q[1];
    });
  if (points.length < 3) return '';
  let path = `M${points[0]![0]} ${points[0]![1]}l`;
  for (let i = 1; i < points.length; i++) {
    const dx = points[i]![0] - points[i - 1]![0];
    const dy = points[i]![1] - points[i - 1]![1];
    path += `${i > 1 && dx >= 0 ? ' ' : ''}${dx}${dy >= 0 ? ' ' : ''}${dy}`;
  }
  return `${path}z`;
}

const dotPath = ([x, y]: Point, r: number) =>
  `M${Math.round(x - r)} ${Math.round(y)}a${r} ${r} 0 1 1 ${2 * r} 0a${r} ${r} 0 1 1 ${-2 * r} 0z`;

const bounds = (points: Point[]) => {
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  const min = (v: number[]) => v.reduce((a, b) => Math.min(a, b), Infinity);
  const max = (v: number[]) => v.reduce((a, b) => Math.max(a, b), -Infinity);
  return { x0: min(xs), x1: max(xs), y0: min(ys), y1: max(ys) };
};

export interface BuiltShape {
  shape: Shape;
  /** Area-weighted centre of the main shape: the "centre point" used for distances. */
  middle: LonLat;
  sourcePoints: number;
  points: number;
}

export function buildShape(id: string, polygons: Polygon[]): BuiltShape {
  const kept = mainPolygons(id, polygons);
  const override = SHAPE_OVERRIDES[id];
  const everyPoint = kept.flatMap((p) => p.coordinates.flat()) as LonLat[];

  // Turn the globe so the shape is central *before* fitting. This is what stops
  // countries on the 180° meridian from being torn across the whole canvas.
  const middle = geoCentroid({ type: 'MultiPolygon', coordinates: kept.map((p) => p.coordinates) });
  let centre = middle;
  const project = (c: LonLat) => geoAzimuthalEqualArea().rotate([-c[0], -c[1]]).scale(1).translate([0, 0]);
  for (let i = 0; i < 4; i++) {
    const projection = project(centre);
    const box = bounds(everyPoint.map((p) => projection(p) as Point));
    centre = projection.invert!([(box.x0 + box.x1) / 2, (box.y0 + box.y1) / 2]) as LonLat;
  }
  centre = [Number(centre[0].toFixed(3)), Number(centre[1].toFixed(3))];
  const unit = project(centre);
  const box = bounds(everyPoint.map((p) => unit(p) as Point));
  const k = (SHAPE_SIZE - 2 * PADDING) / Math.max(box.x1 - box.x0, box.y1 - box.y0);
  const t: Point = [
    SHAPE_SIZE / 2 - (k * (box.x0 + box.x1)) / 2,
    SHAPE_SIZE / 2 - (k * (box.y0 + box.y1)) / 2,
  ];
  const place = (p: Position): Point => {
    const [x, y] = unit(p as LonLat) as Point;
    return [x * k + t[0], y * k + t[1]];
  };

  const sourcePoints = everyPoint.length;
  const simplify = sourcePoints >= KEEP_ALL_POINTS_BELOW;
  let path = '';
  let parts = 0;
  let points = 0;
  const drawn: Point[] = [];
  kept.forEach((polygon, index) => {
    const rings = polygon.coordinates.map((ring) => ring.slice(0, -1).map(place));
    const outer = rings[0]!;
    const b = bounds(outer);
    const dots = override?.dots;
    if (dots && Math.max(b.x1 - b.x0, b.y1 - b.y0) < dots) {
      const middle: Point = [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2];
      path += dotPath(middle, dots / 2);
      parts++;
      points++;
      drawn.push(middle);
      return;
    }
    if (index > 0 && ringArea(outer) < MIN_PART_AREA) return;
    let added = false;
    rings.forEach((ring, r) => {
      if (r > 0 && ringArea(ring) < MIN_PART_AREA) return;
      const simple = simplify ? simplifyRing(ring, SIMPLIFY_AREA) : ring;
      const d = ringPath(simple);
      if (!d) return;
      path += d;
      points += simple.length;
      drawn.push(...simple);
      if (r === 0) added = true;
    });
    if (added) parts++;
  });

  const size = bounds(drawn);
  const shape: Shape = {
    path,
    centre,
    k: Number(k.toFixed(2)),
    t: [Number(t[0].toFixed(2)), Number(t[1].toFixed(2))],
    parts,
    size: [Math.round(size.x1 - size.x0), Math.round(size.y1 - size.y0)],
  };
  if (override?.revealBoxes) shape.reveal = override.revealBoxes;
  return {
    shape,
    middle: [Number(middle[0].toFixed(2)), Number(middle[1].toFixed(2))],
    sourcePoints,
    points,
  };
}
