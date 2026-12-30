import type { Feature, FeatureCollection, MultiPolygon } from 'geojson';
import { feature } from 'topojson-client';
import type { GeometryCollection, Topology } from 'topojson-specification';
import worldJson from '../src/data/world.json';
import { COUNTRIES } from '../src/game/countries.ts';
import { improvement, nextPractice, REVIEW_LENGTH, type Practised } from '../src/game/practice.ts';
import { describePoint, kmToCountry, placeOver, placePin, placeScore, placeTotal, startPlace } from '../src/game/place.ts';
import { createRng } from '../src/game/rng.ts';
import type { LonLat } from '../src/game/types.ts';
import { fromMap, toMap } from '../src/ui/mapProjection.ts';

const topology = worldJson as unknown as Topology<{ countries: GeometryCollection }>;
const world = (feature(topology, topology.objects.countries) as FeatureCollection).features as Feature<MultiPolygon>[];
const land = (id: string) => world.find((f) => f.id === id)!;

describe('Put It on the Map', () => {
  it('measures to the nearest land, not to the middle', () => {
    expect(kmToCountry([37.6, 55.7], land('RUS'))).toBe(0); // Moscow, far from Russia's middle.
    const calais: LonLat = [1.85, 50.95];
    expect(kmToCountry(calais, land('GBR'))).toBeGreaterThan(20);
    expect(kmToCountry(calais, land('GBR'))).toBeLessThan(60);
  });
  it('measures across 180° and to the middle of long straight borders', () => {
    expect(kmToCountry([-179, -17], land('FJI'))).toBeLessThan(400);
    // Just south of the 49th parallel, half way along the United States–Canada border.
    expect(kmToCountry([-108, 48.5], land('CAN'))).toBeLessThan(80);
  });
  it('can place every country exactly', () => {
    for (const c of COUNTRIES) expect(placeScore(kmToCountry(c.centre, land(c.id))), c.name).toBeGreaterThan(90);
  });
  it('scores less the further away the pin is', () => {
    expect([0, 50, 1000, 3000, 20000].map(placeScore)).toEqual([100, 100, 45, 9, 0]);
  });
  it('is the same for the same seed, and ends after ten different countries', () => {
    let game = startPlace('a', 'Easy');
    expect(startPlace('a', 'Easy').ids).toEqual(game.ids);
    expect(new Set(game.ids).size).toBe(10);
    expect(placePin(game, [0, 0], land(game.ids[1]!))).toBe(game); // Not the country asked for.
    for (const id of game.ids) game = placePin(game, COUNTRIES.find((c) => c.id === id)!.centre, land(id));
    expect(placeOver(game)).toBe(true);
    expect(placeTotal(game)).toBeGreaterThan(950);
    expect(placePin(game, [0, 0], land('FRA'))).toBe(game);
  });
  it('turns a tap into the place under it, and ignores taps off the world', () => {
    for (const c of COUNTRIES) {
      const back = fromMap(toMap(c.centre))!;
      expect(back[0]).toBeCloseTo(c.centre[0], 1);
      expect(back[1]).toBeCloseTo(c.centre[1], 1);
    }
    expect(fromMap([2, 5])).toBeUndefined();
    expect(fromMap([998, 5])).toBeUndefined();
  });
  it('says where the pin is', () => expect(describePoint([-45.2, 12])).toBe('12° north, 45° west'));
});

describe('Quick Review', () => {
  const p = (id: string, right: boolean, from: number, to: number) => ({ id, right, from, to }) as Practised;
  it('groups countries by what changed', () => {
    const { up, again, steady } = improvement([p('FRA', true, 0, 1), p('ESP', false, 2, 1), p('ITA', true, 3, 3)]);
    expect([up, again, steady].map((g) => g.map((x) => x.id))).toEqual([['FRA'], ['ESP'], ['ITA']]);
  });
  it('counts a country asked twice once, from first level to last', () => {
    expect(improvement([p('FRA', false, 2, 1), p('FRA', true, 1, 2)]).steady).toEqual([p('FRA', true, 2, 2)]);
  });
  it('asks ten different countries, even when every one is missed', () => {
    const pool = COUNTRIES.slice(0, 12).map((c) => c.id);
    const missed = { right: 0, wrong: 1, level: 1, days: [], box: 1, due: 0, missed: true } as const;
    const records: Record<string, typeof missed & { days: number[] }> = {};
    const seen: string[] = [];
    for (let i = 0; i < REVIEW_LENGTH; i++) {
      const id = nextPractice(pool, records, seen, 5, createRng(String(i)), REVIEW_LENGTH);
      records[id] = { ...missed, days: [] };
      seen.push(id);
    }
    expect(new Set(seen).size).toBe(REVIEW_LENGTH);
  });
});
