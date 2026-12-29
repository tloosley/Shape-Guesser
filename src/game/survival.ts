import { COUNTRIES, country } from './countries.ts';
import { createRng, shuffle } from './rng.ts';
import { newRound, type Round } from './round.ts';
import { pickChoices } from './rounds.ts';
import { TIERS } from './types.ts';

export const LIVES = 3;
/** Countries taken from Easy, Medium and Hard before the next level begins. Then it is Expert, then the rest. */
const STEPS = [5, 8, 10] as const;

export interface Survival {
  seed: string;
  order: string[];
  index: number;
  lives: number;
  score: number;
  round: Round;
}

/** One guess for each country. Easy ones have four choices; the rest are typed. */
function roundFor(seed: string, order: string[], index: number): Round {
  const id = order[index]!;
  const choices = country(id).tier === 'Easy' ? pickChoices(id, createRng(`${seed}:${index}`)) : undefined;
  return newRound(id, choices, 1);
}

export function startSurvival(seed: string): Survival {
  const rng = createRng(seed);
  const groups = TIERS.map((tier) => shuffle(COUNTRIES.filter((c) => c.tier === tier).map((c) => c.id), rng));
  const climb = groups.flatMap((group, i) => group.slice(0, STEPS[i] ?? group.length));
  const rest = groups.flatMap((group, i) => group.slice(STEPS[i] ?? group.length));
  const order = [...climb, ...shuffle(rest, rng)];
  return { seed, order, index: 0, lives: LIVES, score: 0, round: roundFor(seed, order, 0) };
}

export function playSurvival(game: Survival, round: Round): Survival {
  if (game.round.status !== 'playing' || round.status === 'playing') return { ...game, round };
  return round.status === 'won' ? { ...game, round, score: game.score + 1 } : { ...game, round, lives: game.lives - 1 };
}

export const survivalOver = (game: Survival): boolean =>
  game.round.status !== 'playing' && (game.lives <= 0 || game.index === game.order.length - 1);

export function nextSurvival(game: Survival): Survival {
  if (game.round.status === 'playing' || survivalOver(game)) return game;
  const index = game.index + 1;
  return { ...game, index, round: roundFor(game.seed, game.order, index) };
}
