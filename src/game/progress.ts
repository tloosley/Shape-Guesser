import { recordOutcome, type CountryRecord, type Outcome } from './mastery.ts';
import { wrongGuesses, type Round } from './round.ts';

export const MODES = ['classic', 'timeAttack', 'survival', 'practice', 'duel', 'place'] as const;
export type Mode = (typeof MODES)[number];

export interface ModeRecord {
  played: number;
  best: number;
}

export interface Progress {
  countries: Record<string, CountryRecord>;
  modes: Partial<Record<Mode, ModeRecord>>;
  /** Mix-ups between two countries, keyed "AAA-BBB" in alphabetical order. */
  confusions: Record<string, number>;
}

export const confusionKey = (a: string, b: string): string => (a < b ? `${a}-${b}` : `${b}-${a}`);

export function addResult<P extends Progress>(
  progress: P,
  id: string,
  outcome: Outcome,
  wrong: readonly string[],
  today: number,
): P {
  const confusions = { ...progress.confusions };
  for (const guess of wrong) {
    const key = confusionKey(id, guess);
    confusions[key] = (confusions[key] ?? 0) + 1;
  }
  return {
    ...progress,
    confusions,
    countries: { ...progress.countries, [id]: recordOutcome(progress.countries[id], outcome, today) },
  };
}

/** Adds a finished round. A round still being played changes nothing. */
export function addRound<P extends Progress>(progress: P, round: Round, today: number): P {
  if (round.status === 'playing') return progress;
  const outcome = round.status === 'lost' ? 'wrong' : round.hints ? 'hinted' : 'right';
  return addResult(progress, round.answer, outcome, wrongGuesses(round), today);
}

export function addGame<P extends Progress>(progress: P, mode: Mode, score: number): P {
  const before = progress.modes[mode] ?? { played: 0, best: 0 };
  return {
    ...progress,
    modes: { ...progress.modes, [mode]: { played: before.played + 1, best: Math.max(before.best, score) } },
  };
}
