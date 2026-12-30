import { geoEqualEarth, geoPath } from 'd3-geo';
import type { LonLat } from '../game/types.ts';
import type { WorldFeature } from '../state/world.ts';

export const MAP_WIDTH = 1000;
export const MAP_HEIGHT = 452;

// Turned a little so that the edge of the map runs through the Bering Strait and not through Russia.
export const projection = geoEqualEarth().rotate([-11, 0]).fitWidth(MAP_WIDTH, { type: 'Sphere' });
projection.translate([MAP_WIDTH / 2, projection.translate()[1] - 12]);
const path = geoPath(projection).digits(1);

export interface Land {
  key: string;
  /** Missing for places that are not UN members. */
  id: string | undefined;
  d: string;
}

const cache = new WeakMap<WorldFeature[], Land[]>();

export function landPaths(world: WorldFeature[]): Land[] {
  const known = cache.get(world);
  if (known) return known;
  const land = world.map((f, i) => ({ key: f.id ? String(f.id) : `other-${i}`, id: f.id ? String(f.id) : undefined, d: path(f) ?? '' }));
  cache.set(world, land);
  return land;
}

export const toMap = (point: LonLat): [number, number] => projection(point)!;

/** The place under a point of the map, or nothing outside the edge of the world. */
export function fromMap(at: [number, number]): LonLat | undefined {
  const point = projection.invert?.(at);
  if (!point || !point.every(Number.isFinite) || Math.abs(point[1]) > 90) return undefined;
  const back = projection(point);
  return back && Math.hypot(back[0] - at[0], back[1] - at[1]) < 1 ? point : undefined;
}
