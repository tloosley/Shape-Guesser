import { COUNTRIES } from './countries.ts';
import { createRng, shuffle } from './rng.ts';
import { pickChoices } from './rounds.ts';

export const TIME_ATTACK_MS = 60_000;
export const RIGHT_BONUS_MS = 2000;
export const WRONG_PENALTY_MS = 3000;

export interface TimeAttack {
  seed: string;
  order: string[];
  answers: { id: string; guess: string }[];
  endsAt: number;
}

export function startTimeAttack(seed: string, now: number): TimeAttack {
  // Expert countries are left out: at this speed, most are only a few dots.
  const pool = COUNTRIES.filter((c) => c.tier !== 'Expert').map((c) => c.id);
  return { seed, order: shuffle(pool, createRng(seed)), answers: [], endsAt: now + TIME_ATTACK_MS };
}

export const currentTarget = (game: TimeAttack): string => game.order[game.answers.length % game.order.length]!;

/** The same four choices each time it is asked, for the same position. */
export const currentChoices = (game: TimeAttack): string[] =>
  pickChoices(currentTarget(game), createRng(`${game.seed}:${game.answers.length}`));

export const timeLeft = (game: TimeAttack, now: number): number => Math.max(0, game.endsAt - now);

/** An answer after the time has run out does not count. */
export function answerTimeAttack(game: TimeAttack, guess: string, now: number): TimeAttack {
  if (timeLeft(game, now) === 0) return game;
  const id = currentTarget(game);
  const change = guess === id ? RIGHT_BONUS_MS : -WRONG_PENALTY_MS;
  return { ...game, answers: [...game.answers, { id, guess }], endsAt: game.endsAt + change };
}

export const timeAttackScore = (game: TimeAttack): number => game.answers.filter((a) => a.id === a.guess).length;
