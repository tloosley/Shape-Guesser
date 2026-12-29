import ambiguousJson from '../data/ambiguous.json' with { type: 'json' };
import { COUNTRIES, country } from './countries.ts';
import { normalise } from './normalise.ts';

export type Resolution =
  | { kind: 'match'; id: string; corrected: boolean }
  | { kind: 'ambiguous'; ids: string[] }
  | { kind: 'unknown' };

/** Names this short are never typo-corrected. */
const MIN_TYPO_LENGTH = 6;

const entries = COUNTRIES.flatMap((c) => c.answers.map((answer) => ({ id: c.id, answer, key: normalise(answer) })));
const exact = new Map(entries.map((e) => [e.key, e.id]));
const ambiguous = new Map(Object.entries(ambiguousJson).map(([phrase, ids]) => [normalise(phrase), ids]));

/** True when one insertion, deletion, substitution or swap of neighbours turns a into b. */
export function isOneTypoApart(a: string, b: string): boolean {
  if (a === b || Math.abs(a.length - b.length) > 1) return false;
  let start = 0;
  while (start < a.length && start < b.length && a[start] === b[start]) start++;
  let end = 0;
  while (end < a.length - start && end < b.length - start && a.at(-1 - end) === b.at(-1 - end)) end++;
  const x = a.slice(start, a.length - end);
  const y = b.slice(start, b.length - end);
  if (x.length <= 1 && y.length <= 1) return true;
  return x.length === 2 && y.length === 2 && x[0] === y[1] && x[1] === y[0];
}

/** Turn what the player typed into a country, allowing one typo when it is safe. */
export function resolveAnswer(input: string): Resolution {
  const key = normalise(input);
  if (!key) return { kind: 'unknown' };
  const id = exact.get(key);
  if (id) return { kind: 'match', id, corrected: false };
  const several = ambiguous.get(key);
  if (several) return { kind: 'ambiguous', ids: several };

  // Short names count here even though they cannot be corrected to: "Nigeri" is one
  // letter from both Niger and Nigeria, so it must not silently become Nigeria.
  const close = entries.filter((e) => isOneTypoApart(key, e.key));
  const ids = new Set(close.map((e) => e.id));
  if ([...ambiguous.keys()].some((k) => isOneTypoApart(key, k))) return { kind: 'unknown' };
  if (ids.size !== 1 || !close.some((e) => e.key.length >= MIN_TYPO_LENGTH)) return { kind: 'unknown' };
  return { kind: 'match', id: close[0]!.id, corrected: true };
}

export interface Suggestion {
  id: string;
  name: string;
  /** The alternative name that matched, when the display name did not. */
  via?: string;
}

export const SUGGESTION_LIMIT = 5;
export const SUGGESTION_MIN_LETTERS = 2;

/** At most five matches, once two letters have been typed. */
export function suggest(input: string, exclude: readonly string[] = []): Suggestion[] {
  const key = normalise(input);
  if (key.length < SUGGESTION_MIN_LETTERS) return [];
  const best = new Map<string, { rank: number; via?: string }>();
  for (const e of entries) {
    if (exclude.includes(e.id)) continue;
    const isName = e.answer === country(e.id).name;
    let rank: number;
    if (e.key.startsWith(key)) rank = isName ? 0 : 1;
    else if (e.answer.split(/[\s-]+/).some((_, i, words) => normalise(words.slice(i).join(' ')).startsWith(key))) {
      rank = isName ? 2 : 3;
    } else continue;
    // Official names all start "Republic of…": useful to accept, noise to suggest.
    if (!isName && /\b(republic|kingdom|state|federation|union|commonwealth) of\b/i.test(e.answer)) {
      if (!/congo|korea|ireland/i.test(e.answer)) continue;
    }
    const current = best.get(e.id);
    if (!current || rank < current.rank) best.set(e.id, isName ? { rank } : { rank, via: e.answer });
  }
  return [...best]
    .map(([id, { rank, via }]) => ({ id, name: country(id).name, rank, ...(via ? { via } : {}) }))
    .sort((a, b) => a.rank - b.rank || a.name.localeCompare(b.name, 'en-GB'))
    .slice(0, SUGGESTION_LIMIT)
    .map(({ id, name, via }) => (via ? { id, name, via } : { id, name }));
}
