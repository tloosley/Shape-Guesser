import { newAchievements, type GameEvent } from '../game/achievements.ts';
import { calendarDay, puzzleNumber } from '../game/daily.ts';
import type { Outcome } from '../game/mastery.ts';
import { addGame, addResult, addRound, type Mode } from '../game/progress.ts';
import type { Round } from '../game/round.ts';
import { announce } from '../ui/announce.tsx';
import { react } from '../ui/feedback.ts';
import { getSave, updateSave } from './store.ts';
import { showToast } from './toasts.ts';

const today = () => calendarDay(new Date());

function award(event?: GameEvent): void {
  const earned = newAchievements({ save: getSave(), today: puzzleNumber(new Date()), ...(event ? { event } : {}) });
  if (!earned.length) return;
  const day = today();
  updateSave((save) => ({
    ...save,
    achievements: { ...save.achievements, ...Object.fromEntries(earned.map((a) => [a.id, day])) },
  }));
  for (const a of earned) showToast(a.name, a.about);
  react('win');
  // After the result itself has been read out.
  setTimeout(() => announce(`Achievement: ${earned.map((a) => a.name).join(', ')}`), 2500);
}

/** Call with every change of a round; only the one that ends it is recorded. */
export function recordRound(round: Round, twist?: string): void {
  if (round.status === 'playing') return;
  updateSave((save) => {
    const after = addRound(save, round, today());
    const isNew = twist && round.status === 'won' && !after.twists.includes(twist);
    return isNew ? { ...after, twists: [...after.twists, twist] } : after;
  });
  award();
}

export function recordResult(id: string, outcome: Outcome, wrong: readonly string[]): void {
  updateSave((save) => addResult(save, id, outcome, wrong, today()));
  award();
}

export function recordGame(mode: Mode, score: number, event?: GameEvent): void {
  updateSave((save) => addGame(save, mode, score));
  award(event);
}
