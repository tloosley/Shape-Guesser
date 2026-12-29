import { geoArea, geoContains, geoDistance } from 'd3-geo';
import { feature } from 'topojson-client';
import type { FeatureCollection, MultiPolygon } from 'geojson';
import type { GeometryCollection, Topology } from 'topojson-specification';
import { describe, expect, it } from 'vitest';
import { CONTINENT_OVERRIDES } from '../scripts/data/continents.ts';
import { COUNTRIES, country } from '../src/game/countries.ts';
import { SHAPES, shapeOf } from '../src/game/shapes.ts';
import { CONTINENTS, SHAPE_SIZE, TIERS, type LonLat } from '../src/game/types.ts';
import world from '../src/data/world.json';

const EARTH = 6371.0088;

/** Undo the azimuthal equal-area projection, to test where a drawn point really is. */
function toLonLat(id: string, [x, y]: [number, number]): LonLat {
  const { centre, k, t } = shapeOf(id);
  const [u, v] = [(x - t[0]) / k, -(y - t[1]) / k];
  const rho = Math.hypot(u, v);
  const c = 2 * Math.asin(rho / 2);
  const [l0, p0] = [(centre[0] * Math.PI) / 180, (centre[1] * Math.PI) / 180];
  if (rho === 0) return centre;
  const lat = Math.asin(Math.cos(c) * Math.sin(p0) + (v * Math.sin(c) * Math.cos(p0)) / rho);
  const lon = l0 + Math.atan2(u * Math.sin(c), rho * Math.cos(p0) * Math.cos(c) - v * Math.sin(p0) * Math.sin(c));
  return [(((lon * 180) / Math.PI + 540) % 360) - 180, (lat * 180) / Math.PI];
}

/** Absolute points of a path made of M, relative l, a and z commands. */
function points(path: string): [number, number][] {
  const result: [number, number][] = [];
  for (const sub of path.split('M').filter(Boolean)) {
    const [move, rest = ''] = sub.split(/[la]/);
    let [x, y] = move!.trim().split(' ').map(Number) as [number, number];
    result.push([x, y]);
    if (!sub.includes('l')) continue;
    const numbers = rest.match(/-?\d+/g)!.map(Number);
    for (let i = 0; i < numbers.length; i += 2) {
      x += numbers[i]!;
      y += numbers[i + 1]!;
      result.push([x, y]);
    }
  }
  return result;
}

describe('country records', () => {
  it('has exactly 193 UN members with unique IDs', () => {
    expect(COUNTRIES).toHaveLength(193);
    for (const key of ['id', 'iso2', 'isoNumeric', 'name'] as const) {
      expect(new Set(COUNTRIES.map((c) => c[key])).size).toBe(193);
    }
  });

  it('excludes Vatican City', () => {
    expect(COUNTRIES.some((c) => c.id === 'VAT' || c.name.includes('Vatican'))).toBe(false);
  });

  it.each(COUNTRIES.map((c) => [c.name, c] as const))('%s is complete', (_, c) => {
    expect(CONTINENTS).toContain(c.continent);
    expect(TIERS).toContain(c.tier);
    expect(c.capitals.length).toBeGreaterThan(0);
    expect(c.capitals.every((name) => name.length > 1)).toBe(true);
    expect(c.area).toBeGreaterThan(0);
    expect(c.answers).toContain(c.name);
    expect(SHAPES[c.id]?.path.length).toBeGreaterThan(20);
  });

  it('shows Yaren as the seat of government of Nauru', () => {
    expect(country('NRU').capitals).toEqual(['Yaren']);
    expect(country('NRU').capitalNote).toMatch(/no official capital/);
  });

  it('lists every land border in both directions, between members only', () => {
    for (const c of COUNTRIES) {
      for (const n of c.neighbours) expect(country(n).neighbours, `${n}–${c.id}`).toContain(c.id);
    }
    expect(country('LKA').neighbours).toEqual([]);
    expect(country('GBR').neighbours).toEqual(['IRL']);
  });

  it('marks no landlocked country without neighbours', () => {
    for (const c of COUNTRIES.filter((x) => x.landlocked)) expect(c.neighbours.length).toBeGreaterThan(0);
  });

  it('puts Central America and the Caribbean in North America', () => {
    for (const id of ['PAN', 'CRI', 'CUB', 'TTO', 'MEX']) expect(country(id).continent).toBe('North America');
    expect(country('COL').continent).toBe('South America');
    for (const [id, { continent }] of Object.entries(CONTINENT_OVERRIDES)) expect(country(id).continent).toBe(continent);
  });
});

describe('shapes', () => {
  it.each(COUNTRIES.map((c) => [c.name, c.id] as const))('%s fits its square', (_, id) => {
    const shape = shapeOf(id);
    for (const [x, y] of points(shape.path)) {
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThanOrEqual(SHAPE_SIZE);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(y).toBeLessThanOrEqual(SHAPE_SIZE);
    }
    expect(Math.max(...shape.size)).toBeGreaterThan(850);
    expect(shape.parts).toBeGreaterThan(0);
  });

  const everyPoint = (id: string) => points(shapeOf(id).path).map((p) => toLonLat(id, p));

  it('uses the right feature for Australia, not Ashmore and Cartier Islands', () => {
    const lons = everyPoint('AUS').map((p) => p[0]);
    expect(Math.max(...lons) - Math.min(...lons)).toBeGreaterThan(35);
  });

  it('shows France as the mainland and Corsica only', () => {
    const all = everyPoint('FRA');
    expect(all.every(([lon, lat]) => lon > -6 && lon < 10 && lat > 41 && lat < 52)).toBe(true);
    expect(all.some(([lon, lat]) => lon > 8.4 && lat < 43.1)).toBe(true); // Corsica
  });

  it('shows the contiguous United States only', () => {
    expect(everyPoint('USA').every(([lon, lat]) => lon > -126 && lon < -66 && lat > 24 && lat < 50)).toBe(true);
    expect(shapeOf('USA').reveal).toHaveLength(2);
  });

  it.each([['FJI', 600], ['RUS', 9000], ['KIR', 900], ['NZL', 1700]])(
    'does not stretch %s across the canvas',
    (id, maxKm) => {
      const { centre, k } = shapeOf(id);
      // Width of the whole square in km. A shape torn at 180° would need tens of thousands.
      expect((SHAPE_SIZE / k) * EARTH).toBeLessThan(maxKm * 1.2);
      for (const p of everyPoint(id)) expect(geoDistance(centre, p) * EARTH).toBeLessThan(maxKm);
    },
  );

  it('keeps Russia whole on both sides of 180°', () => {
    const lons = everyPoint('RUS').map((p) => p[0]);
    expect(lons.some((lon) => lon < -170)).toBe(true);
    expect(lons.some((lon) => lon > 170)).toBe(true);
    expect(shapeOf('RUS').size[0]).toBeGreaterThan(shapeOf('RUS').size[1] * 1.3);
  });

  it('puts the least detailed shapes in the hardest tier', () => {
    for (const id of ['MCO', 'NRU', 'SMR', 'LIE', 'MLT', 'SGP', 'TUV']) expect(country(id).tier).toBe('Expert');
  });
});

describe('world map', () => {
  const topology = world as unknown as Topology<{ countries: GeometryCollection }>;
  const collection = feature(topology, topology.objects.countries) as FeatureCollection<MultiPolygon>;

  it('has a boundary for all 193 members', () => {
    const ids = collection.features.map((f) => f.id).filter(Boolean);
    expect(ids).toHaveLength(193);
    expect(new Set(ids)).toEqual(new Set(COUNTRIES.map((c) => c.id)));
  });

  it('has sane geometry: nothing is inside out', () => {
    for (const f of collection.features) {
      expect(f.geometry.coordinates.length, String(f.id)).toBeGreaterThan(0);
      expect(geoArea(f), String(f.id)).toBeLessThan(0.5);
    }
  });

  it('contains the centre of large compact countries', () => {
    for (const id of ['BRA', 'AUS', 'DZA', 'KAZ', 'FRA', 'MNG']) {
      const f = collection.features.find((x) => x.id === id)!;
      expect(geoContains(f, country(id).centre)).toBe(true);
    }
  });
});
