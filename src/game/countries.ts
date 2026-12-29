import countriesJson from '../data/countries.json' with { type: 'json' };
import type { Country } from './types.ts';

export const COUNTRIES = countriesJson as unknown as readonly Country[];

const byId = new Map(COUNTRIES.map((c) => [c.id, c]));

export const isCountryId = (id: unknown): id is string => typeof id === 'string' && byId.has(id);

export function country(id: string): Country {
  const found = byId.get(id);
  if (!found) throw new Error(`Unknown country ${id}`);
  return found;
}

/** "The Gambia", "the UK": names that need an article mid-sentence. */
const WITH_ARTICLE = new Set([
  'ARE', 'BHS', 'CAF', 'COD', 'COG', 'COM', 'DOM', 'GBR', 'GMB', 'MDV', 'MHL', 'NLD', 'PHL', 'SLB', 'SYC', 'USA',
]);
export const nameInSentence = (c: Country): string => (WITH_ARTICLE.has(c.id) ? `the ${c.name}` : c.name);
