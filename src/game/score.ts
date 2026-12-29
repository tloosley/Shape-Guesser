import type { Tier } from './types.ts';

export const MAX_GUESSES = 6;
export const MIN_CORRECT_SCORE = 10;

export function baseScore(wrongGuesses: number, hintsUsed: number): number {
  return Math.max(MIN_CORRECT_SCORE, 100 - 15 * wrongGuesses - 10 * hintsUsed);
}

/** Used in Classic only. */
export const TIER_MULTIPLIER: Record<Tier, number> = { Easy: 1, Medium: 1.25, Hard: 1.5, Expert: 2 };

export function classicScore(base: number, tier: Tier, twistMultiplier = 1): number {
  // toFixed first, so that 57.4999999 from floating point still rounds like 57.5.
  return Math.round(Number((base * TIER_MULTIPLIER[tier] * twistMultiplier).toFixed(6)));
}
