import { COUNTRIES, country } from './countries.ts';
import { distanceKm } from './geo.ts';
import { shuffle, type Rng } from './rng.ts';
import { TIERS, type Continent, type Country, type Tier } from './types.ts';

export const CLASSIC_ROUNDS = 10;

export type ContinentChoice = Continent | 'World';

/**
 * Countries for a game. If a continent has too few at the chosen level (there are
 * only 12 in South America), it is topped up from the nearest levels, easier first.
 */
export function pickCountries(
  count: number,
  tier: Tier,
  continent: ContinentChoice,
  rng: Rng,
  suits: (c: Country) => boolean = () => true,
): string[] {
  const pool = COUNTRIES.filter((c) => (continent === 'World' || c.continent === continent) && suits(c));
  const level = TIERS.indexOf(tier);
  const order = TIERS.map((t, i) => ({ t, away: Math.abs(i - level) + (i > level ? 0.5 : 0) })).sort(
    (a, b) => a.away - b.away,
  );
  const picked: string[] = [];
  for (const { t } of order) {
    if (picked.length >= count) break;
    picked.push(...shuffle(pool.filter((c) => c.tier === t).map((c) => c.id), rng).slice(0, count - picked.length));
  }
  return shuffle(picked, rng);
}

/** The answer and three others, mostly from the same part of the world. */
export function pickChoices(answer: string, rng: Rng, suits: (c: Country) => boolean = () => true): string[] {
  const target = country(answer);
  const others = COUNTRIES.filter((c) => c.id !== answer && suits(c));
  const near = others
    .filter((c) => c.continent === target.continent)
    .sort((a, b) => distanceKm(a.centre, target.centre) - distanceKm(b.centre, target.centre))
    .slice(0, 12);
  const picked = shuffle(near, rng).slice(0, 2);
  const rest = shuffle(others.filter((c) => !picked.includes(c)), rng).slice(0, 3 - picked.length);
  return shuffle([answer, ...picked.map((c) => c.id), ...rest.map((c) => c.id)], rng);
}
