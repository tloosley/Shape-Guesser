/** Mastery levels and review dates for one country. */

export const LEVELS = ['Not seen', 'Seen', 'Learning', 'Known', 'Mastered'] as const;
export type Level = 0 | 1 | 2 | 3 | 4;
export const MASTERED = 4;
/** Different days with a right answer needed to reach Mastered. */
export const MASTERY_DAYS = 3;

/** Leitner boxes 1–4 come round again after this many days. */
export const REVIEW_DAYS = [1, 3, 7, 21] as const;

export interface CountryRecord {
  right: number;
  wrong: number;
  level: Level;
  /** Up to three calendar days with a right answer without hints. */
  days: number[];
  box: 1 | 2 | 3 | 4;
  /** Calendar day of the next review. */
  due: number;
  /** The latest answer was wrong, so Practice brings it back first. */
  missed: boolean;
}

export type Outcome = 'right' | 'hinted' | 'wrong';

export function recordOutcome(before: CountryRecord | undefined, outcome: Outcome, today: number): CountryRecord {
  const r: CountryRecord = before ?? { right: 0, wrong: 0, level: 0, days: [], box: 1, due: today, missed: false };
  const review = (box: CountryRecord['box']) => ({ box, due: today + REVIEW_DAYS[box - 1]! });

  if (outcome === 'wrong') {
    return { ...r, wrong: r.wrong + 1, level: Math.max(1, r.level - 1) as Level, missed: true, ...review(1) };
  }
  if (outcome === 'hinted') {
    // Counts as Seen: never raises a level above that, and never lowers one.
    return { ...r, right: r.right + 1, level: Math.max(1, r.level) as Level, missed: false, ...review(r.box) };
  }
  const days = r.days.includes(today) || r.days.length >= MASTERY_DAYS ? r.days : [...r.days, today];
  const top = days.length >= MASTERY_DAYS ? MASTERED : MASTERED - 1;
  const level = Math.max(r.level, Math.min(top, r.level + 1)) as Level;
  // Moving up a box takes a review that was due; repeating one the same day does not.
  const promoted = before && !r.missed && today >= r.due ? (Math.min(4, r.box + 1) as CountryRecord['box']) : r.box;
  return { ...r, right: r.right + 1, level, days, missed: false, ...review(promoted) };
}
