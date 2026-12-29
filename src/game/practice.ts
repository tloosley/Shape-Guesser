import type { CountryRecord } from './mastery.ts';
import { shuffle, type Rng } from './rng.ts';

/** How soon a country may come back. */
const GAP = 4;

/**
 * The next country to practise: first those missed last time, then reviews that are
 * due (weakest box first), then new ones, then whatever is due soonest.
 */
export function nextPractice(
  pool: readonly string[],
  records: Readonly<Record<string, CountryRecord>>,
  recent: readonly string[],
  today: number,
  rng: Rng,
): string {
  const skip = recent.slice(Math.max(0, recent.length - Math.min(GAP, pool.length - 1)));
  const rank = (id: string): number => {
    const r = records[id];
    if (!r) return 1000;
    if (r.missed) return 0 - Math.min(r.wrong, 50) / 100;
    if (r.due <= today) return r.box;
    return 2000 + (r.due - today);
  };
  const candidates = shuffle(pool.filter((id) => !skip.includes(id)), rng);
  // The sort is stable, so equals stay in their shuffled order.
  return candidates.sort((a, b) => rank(a) - rank(b))[0]!;
}
