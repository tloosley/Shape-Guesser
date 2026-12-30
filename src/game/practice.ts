import type { CountryRecord, Level } from './mastery.ts';
import { shuffle, type Rng } from './rng.ts';

/** Countries in a Quick Review. */
export const REVIEW_LENGTH = 10;
/** How soon a country may come back in endless practice. */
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
  gap = GAP,
): string {
  const skip = recent.slice(Math.max(0, recent.length - Math.min(gap, pool.length - 1)));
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

/** Whether a country is waiting to be practised again. */
export const isWaiting = (record: CountryRecord | undefined, today: number): boolean =>
  !!record && (record.missed || record.due <= today);

/** One answer in a practice session, with the country's level before and after it. */
export interface Practised {
  id: string;
  right: boolean;
  from: Level;
  to: Level;
}

export interface Improvement {
  /** Right, and at a higher level than when the session began. */
  up: Practised[];
  /** Missed, at least the last time it was asked. */
  again: Practised[];
  steady: Practised[];
}

/** What a session changed. A country asked more than once appears once, from its first level to its last. */
export function improvement(session: readonly Practised[]): Improvement {
  const byId = new Map<string, Practised>();
  for (const p of session) byId.set(p.id, { ...p, from: byId.get(p.id)?.from ?? p.from });
  const all = [...byId.values()];
  return {
    up: all.filter((p) => p.right && p.to > p.from),
    again: all.filter((p) => !p.right),
    steady: all.filter((p) => p.right && p.to <= p.from),
  };
}
