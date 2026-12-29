import orderJson from '../data/daily-order.json' with { type: 'json' };
import { newRound, type Round } from './round.ts';

/** Published order. Never edit it: that would change past and future puzzles. */
export const DAILY_ORDER: readonly string[] = orderJson;

const DAY_MS = 86_400_000;
/** 1 December 2026 is puzzle number 1. */
const LAUNCH = Date.UTC(2026, 11, 1);

/**
 * Whole calendar days since a fixed point, from the *local* date. Counting between
 * UTC midnights of the local year, month and day means that the 23- and 25-hour days
 * when the clocks change still count as one day each.
 */
export const calendarDay = (now: Date): number =>
  Math.round(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / DAY_MS);

/** Today's puzzle. A device clock set before the launch gets the first one. */
export const puzzleNumber = (now: Date): number => Math.max(1, calendarDay(now) - LAUNCH / DAY_MS + 1);

export function dailyCountry(puzzle: number): string {
  return DAILY_ORDER[(puzzle - 1) % DAILY_ORDER.length]!;
}

/** The date of a puzzle, as UTC midnight. Format it with timeZone: 'UTC'. */
export const puzzleDate = (puzzle: number): Date => new Date(LAUNCH + (puzzle - 1) * DAY_MS);

export function formatPuzzleDate(puzzle: number, style: 'long' | 'short' = 'long'): string {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: 'UTC',
    day: 'numeric',
    month: style,
    ...(style === 'long' ? { weekday: 'long' } : {}),
  }).format(puzzleDate(puzzle));
}

export interface DailyEntry {
  guesses: string[];
  hints: number;
  status: Round['status'];
  /** The puzzle number of the day it was started on. Anything later than the puzzle is archive play. */
  startedOn: number;
  finishedOn?: number;
}
/** Keyed by puzzle number. */
export type DailyLog = Record<string, DailyEntry>;

export function dailyRound(puzzle: number, entry: DailyEntry | undefined): Round {
  const round = newRound(dailyCountry(puzzle));
  return entry ? { ...round, guesses: entry.guesses, hints: entry.hints, status: entry.status } : round;
}

export function recordDaily(log: DailyLog, puzzle: number, round: Round, today: number): DailyLog {
  const before = log[puzzle];
  const entry: DailyEntry = {
    guesses: round.guesses,
    hints: round.hints,
    status: round.status,
    startedOn: before?.startedOn ?? today,
  };
  if (round.status !== 'playing') entry.finishedOn = before?.finishedOn ?? today;
  return { ...log, [puzzle]: entry };
}

/**
 * Only puzzles solved on their own day count. One started before midnight may be
 * finished the next day, so that playing late is not punished.
 */
const countsForStreak = (puzzle: number, entry: DailyEntry | undefined): boolean =>
  entry?.status === 'won' && entry.startedOn === puzzle && (entry.finishedOn ?? Infinity) <= puzzle + 1;

export interface Streak {
  current: number;
  best: number;
}

export function dailyStreak(log: DailyLog, today: number): Streak {
  const counts = (n: number) => countsForStreak(n, log[n]);
  let current = 0;
  // Until today's puzzle is finished, yesterday's streak is still alive.
  const finishedToday = log[today] !== undefined && log[today].status !== 'playing';
  for (let n = finishedToday ? today : today - 1; counts(n); n--) current++;
  let best = 0;
  let run = 0;
  let previous = NaN;
  for (const n of Object.keys(log).map(Number).filter(counts).sort((a, b) => a - b)) {
    run = n === previous + 1 ? run + 1 : 1;
    best = Math.max(best, run);
    previous = n;
  }
  return { current, best };
}
