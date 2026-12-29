import { COUNTRIES, country } from './countries.ts';
import type { DailyLog } from './daily.ts';
import type { Progress } from './progress.ts';
import { MAX_GUESSES } from './score.ts';
import { CONTINENTS, type Continent } from './types.ts';

export interface Accuracy {
  right: number;
  total: number;
}
export const percent = ({ right, total }: Accuracy): number | undefined =>
  total ? Math.round((100 * right) / total) : undefined;

export function accuracy(progress: Progress, continent?: Continent): Accuracy {
  let right = 0;
  let total = 0;
  for (const [id, r] of Object.entries(progress.countries)) {
    if (continent && country(id).continent !== continent) continue;
    right += r.right;
    total += r.right + r.wrong;
  }
  return { right, total };
}

export const accuracyByContinent = (progress: Progress): { continent: Continent; value: Accuracy }[] =>
  CONTINENTS.map((continent) => ({ continent, value: accuracy(progress, continent) }));

const finishedDailies = (daily: DailyLog) => Object.values(daily).filter((e) => e.status !== 'playing');

export const gamesPlayed = (progress: Progress, daily: DailyLog): number =>
  finishedDailies(daily).length + Object.values(progress.modes).reduce((sum, m) => sum + m.played, 0);

/** Daily results: wins in 1–6 guesses, then losses. */
export function guessDistribution(daily: DailyLog): { won: number[]; lost: number } {
  const won = Array<number>(MAX_GUESSES).fill(0);
  let lost = 0;
  for (const e of finishedDailies(daily)) {
    if (e.status === 'won') won[e.guesses.length - 1]!++;
    else lost++;
  }
  return { won, lost };
}

export const mostMissed = (progress: Progress, limit: number): { id: string; wrong: number }[] =>
  Object.entries(progress.countries)
    .map(([id, r]) => ({ id, wrong: r.wrong }))
    .filter((r) => r.wrong > 0)
    .sort((a, b) => b.wrong - a.wrong || a.id.localeCompare(b.id))
    .slice(0, limit);

/** Pairs mixed up at least twice; once is an accident. */
export const mostConfused = (progress: Progress, limit: number): { pair: [string, string]; count: number }[] =>
  Object.entries(progress.confusions)
    .map(([key, count]) => ({ pair: key.split('-') as [string, string], count }))
    .filter((c) => c.count >= 2)
    .sort((a, b) => b.count - a.count)
    .slice(0, limit);

/** How many countries are at each level, 0 to 4. */
export function levelCounts(progress: Progress, continent?: Continent): number[] {
  const counts = [0, 0, 0, 0, 0];
  for (const c of COUNTRIES) {
    if (!continent || c.continent === continent) counts[progress.countries[c.id]?.level ?? 0]!++;
  }
  return counts;
}
