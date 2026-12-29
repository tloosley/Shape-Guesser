import { COUNTRIES, country, nameInSentence } from './countries.ts';
import { normalise } from './normalise.ts';
import { pick, type Rng } from './rng.ts';
import { shapeOf } from './shapes.ts';
import type { Country } from './types.ts';

const UK_AREA = country('GBR').area;

const plural = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString('en-GB')} ${n === 1 ? one : many}`;

function times(ratio: number): string {
  if (ratio >= 10) return Math.round(ratio).toLocaleString('en-GB');
  return Number(ratio.toFixed(1)).toString();
}

/** "about 2.3 times the UK", or a fraction for smaller countries. */
export function areaVersusUk(area: number): string {
  const ratio = area / UK_AREA;
  if (ratio >= 0.95) return `about ${times(ratio)} times the UK`;
  if (ratio >= 0.1) return `about ${Math.round(ratio * 100)}% of the UK`;
  const inverse = 1 / ratio;
  const rounded = inverse >= 1000 ? Math.round(inverse / 100) * 100 : inverse >= 100 ? Math.round(inverse / 10) * 10 : Math.round(inverse);
  return `about ${rounded.toLocaleString('en-GB')} times smaller than the UK`;
}

export const HINT_LABELS = ['Continent', 'Size', 'Coast and borders', 'Capital', 'Name'] as const;
export const HINT_COUNT = HINT_LABELS.length;

/** Would saying the capital give the name away, as with Mexico City? */
export function capitalGivesAway(c: Country): boolean {
  const capital = c.capitals.map(normalise).join(' ');
  return c.name
    .split(/[\s-]+/)
    .map(normalise)
    .some((word) => word.length >= 4 && capital.includes(word));
}

/** The hint text for step 0–4. */
export function hint(c: Country, step: number): string {
  switch (step) {
    case 0:
      return c.continent;
    case 1:
      return areaVersusUk(c.area).replace(/^a/, 'A');
    case 2: {
      const coast = c.landlocked ? 'Landlocked' : 'Coastal';
      return `${coast}, ${c.neighbours.length ? plural(c.neighbours.length, 'land neighbour') : 'no land neighbours'}`;
    }
    case 3:
      return capitalGivesAway(c) ? 'Shares part of its name with the country' : c.capitals.join(' / ');
    case 4: {
      const letters = [...c.name].filter((ch) => /\p{L}/u.test(ch)).length;
      const words = c.name.split(/[\s-]+/).length;
      return `Starts with ${c.name[0]}, ${letters} letters${words > 1 ? ` in ${words} words` : ''}`;
    }
    default:
      throw new Error(`No hint ${step}`);
  }
}

/** For screen-reader users. Says nothing a sighted player could not see, bar the coast. */
export function describeShape(id: string): string {
  const shape = shapeOf(id);
  const [w, h] = shape.size;
  const ratio = Math.max(w, h) / Math.min(w, h);
  const side = w > h ? 'wide' : 'tall';
  const other = w > h ? 'tall' : 'wide';
  const proportions =
    ratio < 1.15 ? `About as wide as it is tall` : `About ${Number(ratio.toFixed(1))} times as ${side} as it is ${other}`;
  const parts = shape.parts === 1 ? 'one solid piece' : `${shape.parts} separate parts`;
  return `${proportions}. Drawn as ${parts}. ${country(id).landlocked ? 'Landlocked' : 'It has a coast'}.`;
}

/** One comparison worked out from the data. Nothing here is hand-written trivia. */
export function comparison(id: string, rng: Rng): string {
  const c = country(id);
  const subject = nameInSentence(c).replace(/^t/, 'T');
  const options: string[] = [];
  const byArea = [...COUNTRIES].sort((a, b) => b.area - a.area);
  const rank = byArea.findIndex((x) => x.id === id) + 1;
  const ordinal = (n: number) => {
    const rule = new Intl.PluralRules('en-GB', { type: 'ordinal' }).select(n);
    return `${n}${{ one: 'st', two: 'nd', few: 'rd', other: 'th', zero: 'th', many: 'th' }[rule]}`;
  };
  options.push(
    rank <= 97
      ? `${subject} has the ${rank === 1 ? 'largest' : `${ordinal(rank)} largest`} area of the 193 UN members.`
      : `${subject} has the ${rank === 193 ? 'smallest' : `${ordinal(194 - rank)} smallest`} area of the 193 UN members.`,
  );
  const similar = byArea
    .filter((x) => x.id !== id && Math.abs(x.area / c.area - 1) < 0.05)
    .sort((a, b) => Math.abs(a.area - c.area) - Math.abs(b.area - c.area))[0];
  if (similar) options.push(`${subject} is almost the same size as ${nameInSentence(similar)}.`);
  const peers = COUNTRIES.filter((x) => x.continent === c.continent);
  const most = Math.max(...peers.map((x) => x.neighbours.length));
  if (c.neighbours.length === most) {
    const tied = peers.filter((x) => x.neighbours.length === most).length > 1;
    options.push(`With ${most} land neighbours, ${tied ? 'no country' : 'it has more than any other country'} in ${c.continent}${tied ? ' has more' : ''}.`);
  }
  const small = c.neighbours.map(country).sort((a, b) => a.area - b.area)[0];
  if (small && c.area / small.area >= 2) {
    options.push(`${subject} is about ${times(c.area / small.area)} times the size of its neighbour ${nameInSentence(small)}.`);
  }
  return pick(options, rng);
}

export function formatArea(km2: number, units: 'km' | 'mi'): string {
  const value = units === 'mi' ? km2 / 2.589988 : km2;
  const shown = value < 10 ? Number(value.toFixed(1)) : Math.round(value);
  return `${shown.toLocaleString('en-GB')} ${units === 'mi' ? 'sq mi' : 'km²'}`;
}
