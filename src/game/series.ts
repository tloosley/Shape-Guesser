import { newRound, type Round } from './round.ts';
import type { Rng } from './rng.ts';
import { pickChoices } from './rounds.ts';

/** A run of countries played one after another: Classic, Duel, Pass and Play. */
export interface Series {
  rounds: Round[];
  scores: number[];
  index: number;
}

export function newSeries(answers: string[], fourChoices: boolean, rng: Rng): Series {
  return {
    rounds: answers.map((id) => newRound(id, fourChoices ? pickChoices(id, rng) : undefined)),
    scores: [],
    index: 0,
  };
}

export const currentRound = (series: Series): Round | undefined => series.rounds[series.index];

/** Replace the current round; when it has just ended, add its score. */
export function playRound(series: Series, round: Round, score: (round: Round) => number): Series {
  const rounds = series.rounds.map((r, i) => (i === series.index ? round : r));
  const ended = round.status !== 'playing' && series.scores.length === series.index;
  return { ...series, rounds, scores: ended ? [...series.scores, score(round)] : series.scores };
}

export const nextRound = (series: Series): Series =>
  currentRound(series)?.status === 'playing' ? series : { ...series, index: series.index + 1 };

export const isFinished = (series: Series): boolean => series.index >= series.rounds.length;
export const totalScore = (series: Series): number => series.scores.reduce((a, b) => a + b, 0);
