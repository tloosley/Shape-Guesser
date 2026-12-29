import { HINT_COUNT } from './facts.ts';
import { baseScore, MAX_GUESSES } from './score.ts';

export type RoundStatus = 'playing' | 'won' | 'lost';

/** One country being guessed. Plain data, so it can be saved after every guess. */
export interface Round {
  answer: string;
  /** Country IDs in the order guessed, including the right one. */
  guesses: string[];
  hints: number;
  status: RoundStatus;
  maxGuesses: number;
  /** How long it took, for twists that score by time. */
  elapsedMs?: number;
  /** Present for four-choice rounds. */
  choices?: string[];
}

/** With four choices, a third wrong guess leaves only the answer, so the round ends there. */
export const CHOICE_GUESSES = 3;

export function newRound(answer: string, choices?: string[], maxGuesses = choices ? CHOICE_GUESSES : MAX_GUESSES): Round {
  return {
    answer,
    guesses: [],
    hints: 0,
    status: 'playing',
    maxGuesses,
    ...(choices ? { choices } : {}),
  };
}

export const wrongGuesses = (round: Round): string[] => round.guesses.filter((id) => id !== round.answer);

/** A repeated guess, or a guess after the end, changes nothing. */
export function guess(round: Round, id: string): Round {
  if (round.status !== 'playing' || round.guesses.includes(id)) return round;
  const guesses = [...round.guesses, id];
  const status = id === round.answer ? 'won' : guesses.length >= round.maxGuesses ? 'lost' : 'playing';
  return { ...round, guesses, status };
}

export function takeHint(round: Round): Round {
  if (round.status !== 'playing' || round.hints >= HINT_COUNT) return round;
  return { ...round, hints: round.hints + 1 };
}

export function giveUp(round: Round): Round {
  return round.status === 'playing' ? { ...round, status: 'lost' } : round;
}

export function roundScore(round: Round): number {
  return round.status === 'won' ? baseScore(wrongGuesses(round).length, round.hints) : 0;
}
