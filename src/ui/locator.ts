import { geoAzimuthalEqualArea, geoDistance, geoPath, type GeoProjection } from 'd3-geo';
import { COUNTRIES, country } from '../game/countries.ts';
import { shapeOf } from '../game/shapes.ts';
import { SHAPE_SIZE, type LonLat } from '../game/types.ts';
import type { WorldFeature } from '../state/world.ts';

const EARTH_KM = 6371;
const MIDDLE = SHAPE_SIZE / 2;

export interface MapPiece {
  id: string;
  path: string;
  kind: 'answer' | 'neighbour' | 'other';
}
export interface MapLabel {
  id: string;
  x: number;
  y: number;
  /** Width available for the name, in units of the 1000-unit square. */
  room: number;
}
export interface Locator {
  pieces: MapPiece[];
  labels: MapLabel[];
  /** Places the detailed outline (drawn in its own square) on this map. */
  toMap: { scale: number; x: number; y: number };
  /** Size of the outline on the map, in units of the 1000-unit square. */
  drawnSize: number;
}

/** How far from the centre the map should reach, in km. */
export function mapRadius(id: string, closeUp = false): number {
  const shape = shapeOf(id);
  const own = (MIDDLE / shape.k) * EARTH_KM;
  const target = country(id);
  const away = (other: LonLat) => geoDistance(shape.centre, other) * EARTH_KM;
  if (closeUp) return own * 1.75;
  const nearest = COUNTRIES.filter((c) => c.id !== id)
    .map((c) => away(c.centre))
    .sort((a, b) => a - b);
  const bordering = Math.max(0, ...target.neighbours.map((n) => away(country(n).centre)));
  let radius = Math.max(nearest[3]! * 1.15, Math.min(bordering, own * 3), own * 1.6);
  radius = Math.min(radius, Math.max(3500, own * 1.6));
  for (const [w, s, e, n] of shape.reveal ?? []) {
    for (const corner of [[w, s], [w, n], [e, s], [e, n]] as LonLat[]) radius = Math.max(radius, away(corner) * 1.02);
  }
  return radius;
}

const cache = new Map<string, Locator>();

/** The country among its neighbours, on the same projection centre as its outline. */
export function locate(id: string, world: WorldFeature[], closeUp = false): Locator {
  const key = `${id}${closeUp}`;
  const known = cache.get(key);
  if (known) return known;
  const shape = shapeOf(id);
  const angle = mapRadius(id, closeUp) / EARTH_KM;
  const scale = MIDDLE / (2 * Math.sin(Math.min(angle, Math.PI) / 2));
  const projection: GeoProjection = geoAzimuthalEqualArea()
    .rotate([-shape.centre[0], -shape.centre[1]])
    .scale(scale)
    .translate([MIDDLE, MIDDLE])
    .clipAngle(Math.min(178, ((angle * 180) / Math.PI) * 2.1))
    .precision(0.5);
  const path = geoPath(projection).digits(1);
  const neighbours = new Set(country(id).neighbours);
  const pieces: MapPiece[] = [];
  const labels: MapLabel[] = [];
  world.forEach((f, index) => {
    const d = path(f);
    if (!d) return;
    const code = f.id ? String(f.id) : '';
    pieces.push({ id: code || `other-${index}`, path: d, kind: code === id ? 'answer' : neighbours.has(code) ? 'neighbour' : 'other' });
    if (!code || code === id) return;
    const [x, y] = path.centroid(f);
    const [[x0], [x1]] = path.bounds(f);
    const room = Math.min(x1 - x0, Math.sqrt(path.area(f)) * 1.35, 2 * x, 2 * (SHAPE_SIZE - x));
    if (room > 0 && y > 40 && y < SHAPE_SIZE - 30) labels.push({ id: code, x, y, room });
  });
  const ratio = scale / shape.k;
  const result: Locator = {
    pieces,
    labels,
    toMap: { scale: ratio, x: MIDDLE - shape.t[0] * ratio, y: MIDDLE - shape.t[1] * ratio },
    drawnSize: Math.max(...shape.size) * ratio,
  };
  if (cache.size > 40) cache.clear();
  cache.set(key, result);
  return result;
}
