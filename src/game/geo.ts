import { country } from './countries.ts';
import type { LonLat } from './types.ts';

const EARTH_RADIUS_KM = 6371.0088;
/** Half the Earth's circumference: the furthest apart two places can be. */
export const MAX_DISTANCE_KM = 20_015;
export const KM_PER_MILE = 1.609344;

const rad = (deg: number) => (deg * Math.PI) / 180;

export function distanceKm([lon1, lat1]: LonLat, [lon2, lat2]: LonLat): number {
  const a =
    Math.sin(rad(lat2 - lat1) / 2) ** 2 +
    Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(rad(lon2 - lon1) / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(a)));
}

/** Initial bearing in degrees clockwise from north, 0–360. */
export function bearing([lon1, lat1]: LonLat, [lon2, lat2]: LonLat): number {
  const y = Math.sin(rad(lon2 - lon1)) * Math.cos(rad(lat2));
  const x =
    Math.cos(rad(lat1)) * Math.sin(rad(lat2)) -
    Math.sin(rad(lat1)) * Math.cos(rad(lat2)) * Math.cos(rad(lon2 - lon1));
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}

const COMPASS = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'] as const;
export type CompassPoint = (typeof COMPASS)[number];

export const compassPoint = (degrees: number): CompassPoint => COMPASS[Math.round(degrees / 45) % 8]!;

export function closeness(km: number): number {
  return Math.min(100, Math.max(0, Math.round(100 * (1 - km / MAX_DISTANCE_KM))));
}

export type Units = 'km' | 'mi';

export function formatDistance(km: number, units: Units): string {
  const value = Math.round(units === 'mi' ? km / KM_PER_MILE : km);
  return `${value.toLocaleString('en-GB')} ${units === 'mi' ? (value === 1 ? 'mile' : 'miles') : 'km'}`;
}

export interface Feedback {
  guess: string;
  km: number;
  bearing: number;
  compass: CompassPoint;
  closeness: number;
  border: boolean;
}

/** What a wrong guess tells the player. */
export function feedback(guessId: string, answerId: string): Feedback {
  const guess = country(guessId);
  const answer = country(answerId);
  const km = distanceKm(guess.centre, answer.centre);
  const degrees = bearing(guess.centre, answer.centre);
  return {
    guess: guessId,
    km,
    bearing: degrees,
    compass: compassPoint(degrees),
    closeness: closeness(km),
    border: guess.neighbours.includes(answerId),
  };
}
