import duelV1 from '../data/duel-v1.json' with { type: 'json' };
import { createRng, shuffle, type Rng } from './rng.ts';
import { newRound } from './round.ts';
import type { ContinentChoice } from './rounds.ts';
import type { Series } from './series.ts';
import { CONTINENTS, TIERS, type Tier } from './types.ts';

/**
 * A version, once links with it have been sent, must always give the same rounds.
 * So version 1 has its own frozen list of countries (src/data/duel-v1.json) and its
 * own picking code below, untouched by later edits to tiers. To change either, add
 * a version 2 beside it.
 */
export const DUEL_VERSION = 1;
export const DUEL_ROUNDS = 10;
export const DUEL_MAX_SCORE = DUEL_ROUNDS * 100;

export interface DuelSettings {
  tier: Tier;
  continent: ContinentChoice;
}
export interface Duel extends DuelSettings {
  seed: string;
  /** The score to beat. */
  score: number;
}

interface PoolEntry {
  id: string;
  tier: number;
  continent: number;
}
const POOL: PoolEntry[] = (duelV1 as [string, number, number][]).map(([id, tier, continent]) => ({ id, tier, continent }));
const PLACES: readonly ContinentChoice[] = ['World', ...CONTINENTS];

function choicesFor(target: PoolEntry, rng: Rng): string[] {
  const others = POOL.filter((c) => c.id !== target.id);
  const near = shuffle(others.filter((c) => c.continent === target.continent), rng).slice(0, 2);
  const far = shuffle(others.filter((c) => !near.includes(c)), rng).slice(0, 1);
  return shuffle([target, ...near, ...far], rng).map((c) => c.id);
}

export function duelSeries({ seed, tier, continent }: DuelSettings & { seed: string }): Series {
  const rng = createRng(`duel-1:${seed}:${tier}:${continent}`);
  const level = TIERS.indexOf(tier);
  const place = PLACES.indexOf(continent) - 1;
  const pool = POOL.filter((c) => place < 0 || c.continent === place);
  const away = (c: PoolEntry) => Math.abs(c.tier - level) + (c.tier > level ? 0.5 : 0);
  const nearest = shuffle(pool, rng).sort((a, b) => away(a) - away(b)).slice(0, DUEL_ROUNDS);
  const targets = shuffle(nearest, rng);
  return {
    rounds: targets.map((c) => newRound(c.id, tier === 'Easy' ? choicesFor(c, rng) : undefined)),
    scores: [],
    index: 0,
  };
}

/** Catches typing slips and casual edits. It is not a signature: scores cannot be verified. */
const checksum = (text: string) =>
  Math.floor(createRng(`check:${text}`)() * 36 ** 4).toString(36).padStart(4, '0');

export function encodeDuel({ seed, tier, continent, score }: Duel): string {
  const body = [DUEL_VERSION, seed, `${TIERS.indexOf(tier)}${PLACES.indexOf(continent)}`, score].join('-');
  return `${body}-${checksum(body)}`;
}

/** Undefined for anything that is not exactly what encodeDuel writes. */
export function decodeDuel(code: string): Duel | undefined {
  const match = /^1-([0-9a-z]{1,12})-([0-3])([0-6])-(0|[1-9]\d{0,3})-([0-9a-z]{4})$/.exec(code);
  if (!match) return undefined;
  const [, seed, tier, place, score, check] = match as unknown as [string, string, string, string, string, string];
  if (checksum(code.slice(0, code.lastIndexOf('-'))) !== check) return undefined;
  if (Number(score) > DUEL_MAX_SCORE) return undefined;
  return { seed, tier: TIERS[Number(tier)]!, continent: PLACES[Number(place)]!, score: Number(score) };
}
