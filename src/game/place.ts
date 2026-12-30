import { geoContains } from 'd3-geo';
import type { Feature, MultiPolygon } from 'geojson';
import { country } from './countries.ts';
import { distanceKm } from './geo.ts';
import { createRng } from './rng.ts';
import { CLASSIC_ROUNDS, pickCountries } from './rounds.ts';
import type { LonLat, Tier } from './types.ts';

export const PLACE_MAX = 100;
/** Within this distance counts as on the country: about the width of a fingertip on a zoomed-in map. */
const ON_IT_KM = 50;
const FALL_OFF_KM = 1200;
const STEP_KM = 50;

export interface Placed {
  id: string;
  pin: LonLat;
  /** From the pin to the nearest edge of the country; 0 inside it. */
  km: number;
  score: number;
}

export interface PlaceGame {
  tier: Tier;
  ids: string[];
  placed: Placed[];
}

export function startPlace(seed: string, tier: Tier): PlaceGame {
  return { tier, ids: pickCountries(CLASSIC_ROUNDS, tier, 'World', createRng(seed)), placed: [] };
}

/** Full marks on the country, then falling smoothly: about 45 at 1,000 km and 8 at 3,000 km. */
export const placeScore = (km: number): number =>
  km <= ON_IT_KM ? PLACE_MAX : Math.round(PLACE_MAX * Math.exp(-(km - ON_IT_KM) / FALL_OFF_KM));

export const placeTotal = (game: PlaceGame): number => game.placed.reduce((sum, p) => sum + p.score, 0);
export const placeOver = (game: PlaceGame): boolean => game.placed.length >= game.ids.length;

/** Distance to the country's land (or its middle, if nearer), so that a big country is not judged by its middle. */
export function kmToCountry(pin: LonLat, land: Feature<MultiPolygon>): number {
  if (geoContains(land, pin)) return 0;
  // The middle counts too: for a country of scattered islands it is open sea.
  let best = distanceKm(pin, country(String(land.id)).centre);
  for (const polygon of land.geometry.coordinates) {
    for (const ring of polygon) {
      for (let i = 1; i < ring.length; i++) {
        const a = ring[i - 1] as LonLat;
        const b = ring[i] as LonLat;
        // Long straight borders have few corners, so points are added along them.
        const steps = Math.max(1, Math.ceil(distanceKm(a, b) / STEP_KM));
        const across = ((b[0] - a[0] + 540) % 360) - 180;
        for (let s = 0; s < steps; s++) {
          best = Math.min(best, distanceKm(pin, [a[0] + (across * s) / steps, a[1] + ((b[1] - a[1]) * s) / steps]));
        }
      }
    }
  }
  return best;
}

export function placePin(game: PlaceGame, pin: LonLat, land: Feature<MultiPolygon>): PlaceGame {
  const id = game.ids[game.placed.length];
  if (!id || land.id !== id) return game;
  const km = kmToCountry(pin, land);
  return { ...game, placed: [...game.placed, { id, pin, km, score: placeScore(km) }] };
}

/** "12° north, 45° west", for players who cannot see the pin. */
export function describePoint([lon, lat]: LonLat): string {
  const part = (value: number, plus: string, minus: string) => `${Math.abs(Math.round(value))}° ${value < 0 ? minus : plus}`;
  return `${part(lat, 'north', 'south')}, ${part(lon, 'east', 'west')}`;
}
