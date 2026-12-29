import { calendarDay } from '../game/daily.ts';
import type { Outcome } from '../game/mastery.ts';
import { addGame, addResult, addRound, type Mode } from '../game/progress.ts';
import type { Round } from '../game/round.ts';
import { updateSave } from './store.ts';

const today = () => calendarDay(new Date());

/** Call with every change of a round; only the one that ends it is recorded. */
export const recordRound = (round: Round): void => {
  if (round.status !== 'playing') updateSave((save) => addRound(save, round, today()));
};

export const recordResult = (id: string, outcome: Outcome, wrong: readonly string[]): void =>
  updateSave((save) => addResult(save, id, outcome, wrong, today()));

export const recordGame = (mode: Mode, score: number): void => updateSave((save) => addGame(save, mode, score));
