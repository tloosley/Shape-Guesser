/**
 * Generates everything in src/data/ and docs/contact-sheet.html.
 * Run with `npm run data`. The output is committed, so a normal build never needs this.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { gzipSync } from 'node:zlib';
import type { Feature, FeatureCollection, Geometry, Polygon } from 'geojson';
import { geoArea } from 'd3-geo';
import { geoStitch } from 'd3-geo-projection';
import { feature, quantize } from 'topojson-client';
import { topology } from 'topojson-server';
import * as topoSimplify from 'topojson-simplify';
import type { GeometryCollection, Topology } from 'topojson-specification';
import { normalise } from '../src/game/normalise.ts';
import { createRng, shuffle } from '../src/game/rng.ts';
import { CONTINENTS, TIERS, type Continent, type Country, type Shape, type Tier } from '../src/game/types.ts';
import { AMBIGUOUS, EXTRA_ANSWERS } from './data/answers.ts';
import { CONTINENT_OVERRIDES } from './data/continents.ts';
import { DIFFICULTY } from './data/difficulty.ts';
import { CAPITALS, DISPLAY_NAMES, REMOVED_BORDERS } from './data/facts.ts';
import { ABSORB } from './data/shape-overrides.ts';
import { buildShape, fixWinding, KEEP_ALL_POINTS_BELOW } from './lib/shapes.ts';
import { contactSheet } from './lib/contact-sheet.ts';

interface SourceCountry {
  cca2: string;
  cca3: string;
  ccn3: string;
  unMember: boolean;
  name: { common: string; official: string };
  capital: string[];
  region: string;
  subregion: string;
  borders: string[];
  area: number;
  landlocked: boolean;
}

const require = createRequire(import.meta.url);
const root = new URL('../', import.meta.url);
const output = (path: string) => new URL(path, root);

const atlas = require('world-atlas/countries-10m.json') as Topology<{
  countries: GeometryCollection<{ name: string }>;
}>;
const source = require('world-countries') as SourceCountry[];

// ---------------------------------------------------------------- members

// Vatican City is flagged as a UN member in the source, but it is an observer.
const members = source
  .filter((c) => c.unMember && c.cca3 !== 'VAT')
  .sort((a, b) => a.cca3.localeCompare(b.cca3));
if (members.length !== 193) throw new Error(`Expected 193 UN members, found ${members.length}`);
const memberIds = new Set(members.map((c) => c.cca3));

const tierOf = new Map<string, Tier>();
for (const tier of TIERS) {
  for (const id of DIFFICULTY[tier].split(/\s+/).filter(Boolean)) {
    if (!memberIds.has(id)) throw new Error(`difficulty.ts: ${id} is not a UN member`);
    if (tierOf.has(id)) throw new Error(`difficulty.ts: ${id} is listed twice`);
    tierOf.set(id, tier);
  }
}

// ---------------------------------------------------------------- join to boundaries

// Rings cut along the 180° meridian are stitched together here (Russia, Fiji).
const features = (feature(atlas, atlas.objects.countries) as FeatureCollection<Geometry, { name: string }>)
  .features.filter((f) => !(f.properties.name in ABSORB))
  .map((f) => ({ ...f, geometry: geoStitch(f.geometry) }));
for (const id of Object.values(ABSORB)) {
  const host = findFeature(members.find((c) => c.cca3 === id)!);
  const polygons = polygonsOf(host.geometry).map((p) => p.coordinates);
  // Every hole in the host is filled, so hosts must not also surround a real country.
  host.geometry = { type: 'MultiPolygon', coordinates: polygons.map((rings) => rings.slice(0, 1)) };
}

/** Numeric ID 036 is both Australia and Ashmore and Cartier Is., so the name decides ties. */
function findFeature(country: SourceCountry): Feature<Geometry, { name: string }> {
  const matches = features.filter((f) => f.id !== undefined && f.id === country.ccn3);
  const match = matches.length > 1 ? matches.find((f) => f.properties.name === country.name.common) : matches[0];
  if (!match) throw new Error(`No boundary found for ${country.name.common}`);
  return match;
}

function polygonsOf(geometry: Geometry): Polygon[] {
  if (geometry.type === 'Polygon') return [fixWinding(geometry)];
  if (geometry.type === 'MultiPolygon') {
    return geometry.coordinates.map((coordinates) => fixWinding({ type: 'Polygon', coordinates }));
  }
  throw new Error(`Unexpected geometry ${geometry.type}`);
}

// ---------------------------------------------------------------- records

function continentOf(c: SourceCountry): Continent {
  const override = CONTINENT_OVERRIDES[c.cca3]?.continent;
  const value =
    override ?? (c.region === 'Americas' ? (c.subregion === 'South America' ? c.subregion : 'North America') : c.region);
  const continent = CONTINENTS.find((name) => name === value);
  if (!continent) throw new Error(`${c.cca3}: unknown continent ${value}`);
  return continent;
}

function answersOf(c: SourceCountry, name: string): string[] {
  const seen = new Set<string>();
  return [name, c.name.common, c.name.official, ...(EXTRA_ANSWERS[c.cca3] ?? [])].filter((answer) => {
    const key = normalise(answer);
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

const neighbours = new Map(members.map((c) => [c.cca3, new Set(c.borders.filter((b) => memberIds.has(b)))]));
for (const [a, b] of REMOVED_BORDERS) {
  neighbours.get(a)!.delete(b);
  neighbours.get(b)!.delete(a);
}
for (const [id, set] of neighbours) {
  for (const other of set) {
    if (!neighbours.get(other)!.has(id)) throw new Error(`Border ${id}–${other} is only listed one way`);
  }
}

const countries: Country[] = [];
const shapes: Record<string, Shape> = {};
const report: string[] = [];
for (const c of members) {
  const polygons = polygonsOf(findFeature(c).geometry);
  const built = buildShape(c.cca3, polygons);
  shapes[c.cca3] = built.shape;
  const tier = tierOf.get(c.cca3);
  if (!tier) throw new Error(`difficulty.ts: ${c.cca3} (${c.name.common}) has no tier`);
  if (built.sourcePoints < KEEP_ALL_POINTS_BELOW) {
    report.push(`${c.cca3} ${built.sourcePoints}pts ${tier}`);
  }
  const name = DISPLAY_NAMES[c.cca3] ?? c.name.common;
  const capital = CAPITALS[c.cca3];
  countries.push({
    id: c.cca3,
    iso2: c.cca2,
    isoNumeric: c.ccn3,
    name,
    answers: answersOf(c, name),
    continent: continentOf(c),
    subregion: c.subregion,
    capitals: capital?.capitals ?? c.capital,
    ...(capital?.note ? { capitalNote: capital.note } : {}),
    neighbours: [...neighbours.get(c.cca3)!].sort(),
    area: c.area,
    landlocked: c.landlocked,
    centre: built.middle,
    tier,
  });
}

const owners = new Map<string, string>();
for (const [phrase] of Object.entries(AMBIGUOUS)) owners.set(normalise(phrase), 'the ambiguous list');
for (const c of countries) {
  for (const answer of c.answers) {
    const key = normalise(answer);
    if (owners.has(key)) throw new Error(`"${answer}" is claimed by ${c.id} and ${owners.get(key)}`);
    owners.set(key, c.id);
  }
}

// ---------------------------------------------------------------- world map

const idByFeature = new Map(members.map((c) => [findFeature(c), c.cca3]));
/** Steradians. Larger means fewer points in the world map used by the reveal, atlas and globe. */
const WORLD_DETAIL = 9e-7;
/** Smallest island kept, in steradians (about 50 km²)... */
const WORLD_MIN_ISLAND = 1.2e-6;
/** ...but every UN member keeps at least this many of its largest pieces, with this many corners. */
const WORLD_MIN_PIECES = 4;
const WORLD_MIN_CORNERS = 7;

function worldPolygons(geometry: Geometry, isMember: boolean) {
  return polygonsOf(geometry)
    .map((polygon) => ({ polygon, area: geoArea(polygon) }))
    .sort((a, b) => b.area - a.area)
    .filter(({ area }, i) => area >= WORLD_MIN_ISLAND || (isMember && i < WORLD_MIN_PIECES))
    .map(({ polygon }) => polygon.coordinates);
}
const worldFeatures: FeatureCollection = {
  type: 'FeatureCollection',
  features: features
    .map((f) => {
      const id = idByFeature.get(f) ?? '';
      return {
        type: 'Feature' as const,
        id,
        properties: {},
        geometry: { type: 'MultiPolygon' as const, coordinates: worldPolygons(f.geometry, id !== '') },
      };
    })
    .filter((f) => f.geometry.coordinates.length > 0),
};
const { presimplify, simplify, sphericalTriangleArea } = topoSimplify;
let world = topology({ countries: worldFeatures }) as unknown as Topology;
world = presimplify(world as never, sphericalTriangleArea) as unknown as Topology;
for (const arc of world.arcs as unknown as [number, number, number][][]) {
  const [first, last] = [arc[0]!, arc.at(-1)!];
  if (first[0] !== last[0] || first[1] !== last[1]) continue;
  // An island on its own arc: protect its main corners so that it cannot collapse to nothing.
  const corners = [...arc].sort((a, b) => b[2] - a[2]).slice(0, WORLD_MIN_CORNERS);
  for (const corner of corners) corner[2] = Infinity;
}
world = simplify(world as never, WORLD_DETAIL) as unknown as Topology;
world = quantize(world as never, 5e4) as unknown as Topology;
for (const g of (world.objects.countries as GeometryCollection).geometries) {
  delete g.properties;
  if (!g.id) delete g.id;
}

// ---------------------------------------------------------------- write

mkdirSync(output('src/data/'), { recursive: true });
mkdirSync(output('docs/'), { recursive: true });
const write = (path: string, text: string) => {
  writeFileSync(output(path), text);
  console.log(`${path}: ${(text.length / 1024).toFixed(0)} KB, ${(gzipSync(text).length / 1024).toFixed(0)} KB gzipped`);
};
write('src/data/countries.json', `[\n${countries.map((c) => JSON.stringify(c)).join(',\n')}\n]\n`);
write(
  'src/data/shapes.json',
  `{\n${Object.entries(shapes).map(([id, s]) => `"${id}":${JSON.stringify(s)}`).join(',\n')}\n}\n`,
);
write('src/data/ambiguous.json', `${JSON.stringify(AMBIGUOUS)}\n`);
write('src/data/world.json', `${JSON.stringify(world)}\n`);
write('docs/contact-sheet.html', contactSheet(countries, shapes));

/** Days from launch with no Expert country. */
const GENTLE_DAYS = 60;
// Published lists. These are written once and then never touched, because changing
// them would change past and future Daily puzzles, or break Duel links already sent.
const dailyPath = output('src/data/daily-order.json');
if (existsSync(dailyPath)) {
  const order = JSON.parse(readFileSync(dailyPath, 'utf8')) as string[];
  if (order.length !== 193 || order.some((id) => !memberIds.has(id))) throw new Error('daily-order.json is damaged');
  console.log('src/data/daily-order.json: already published, left alone');
} else {
  const isExpert = (id: string) => tierOf.get(id) === 'Expert';
  const ids = countries.map((c) => c.id);
  let order: string[] = [];
  for (let seed = 1; ; seed++) {
    const rng = createRng(`daily-order-${seed}`);
    const experts = shuffle(ids.filter(isExpert), rng);
    order = shuffle(ids.filter((id) => !isExpert(id)), rng);
    // Drop each Expert into its own gap, so two can never be neighbours (or meet at the wrap).
    // The first weeks have none, so that new players meet countries they have a chance with.
    const gaps = shuffle(order.map((_, i) => i + 1).slice(GENTLE_DAYS), rng).slice(0, experts.length).sort((a, b) => b - a);
    gaps.forEach((gap, i) => order.splice(gap, 0, experts[i]!));
    if (order.every((id, i) => !isExpert(id) || !isExpert(order[(i + 1) % order.length]!))) break;
  }
  write('src/data/daily-order.json', `${JSON.stringify(order)}\n`);
}
const duelPath = output('src/data/duel-v1.json');
if (existsSync(duelPath)) {
  console.log('src/data/duel-v1.json: already published, left alone');
} else {
  const rows = countries.map((c) => [c.id, TIERS.indexOf(c.tier), CONTINENTS.indexOf(c.continent)]);
  write('src/data/duel-v1.json', `[\n${rows.map((r) => JSON.stringify(r)).join(',\n')}\n]\n`);
}
console.log(`Not simplified (few source points): ${report.join(', ')}`);
console.log(TIERS.map((t) => `${t} ${countries.filter((c) => c.tier === t).length}`).join(', '));
