import { describe, expect, it } from 'vitest';
import { COUNTRIES, country } from '../src/game/countries.ts';
import { areaVersusUk, comparison, describeShape, hint } from '../src/game/facts.ts';
import { bearing, closeness, compassPoint, distanceKm, feedback, formatDistance } from '../src/game/geo.ts';
import { createRng } from '../src/game/rng.ts';
import { giveUp, guess, newRound, roundScore, takeHint } from '../src/game/round.ts';
import { pickChoices, pickCountries } from '../src/game/rounds.ts';
import { baseScore, classicScore } from '../src/game/score.ts';
import { CONTINENTS, TIERS, type LonLat } from '../src/game/types.ts';

const LONDON: LonLat = [-0.1276, 51.5072];
const PARIS: LonLat = [2.3522, 48.8566];

describe('distance and direction', () => {
  it('London to Paris is about 344 km, to the south-east', () => {
    expect(Math.abs(distanceKm(LONDON, PARIS) - 344)).toBeLessThanOrEqual(5);
    expect(compassPoint(bearing(LONDON, PARIS))).toBe('south-east');
  });
  it('covers every compass point', () => {
    expect([0, 45, 90, 135, 180, 225, 270, 315, 359].map(compassPoint)).toEqual([
      'north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west', 'north',
    ]);
  });
  it('crosses 180° the short way', () => {
    const f = feedback('FJI', 'WSM');
    expect(f.km).toBeLessThan(1500);
    expect(f.compass).toMatch(/east/);
  });
  it('clamps closeness to 0–100', () => {
    expect(closeness(0)).toBe(100);
    expect(closeness(20_015)).toBe(0);
    expect(closeness(25_000)).toBe(0);
    expect(closeness(10_007.5)).toBe(50);
  });
  it('knows shared borders', () => {
    expect(feedback('ESP', 'PRT').border).toBe(true);
    expect(feedback('ESP', 'ITA').border).toBe(false);
  });
  it('formats km and miles', () => {
    expect(formatDistance(1240.4, 'km')).toBe('1,240 km');
    expect(formatDistance(1609.344, 'mi')).toBe('1,000 miles');
  });
});

describe('scoring', () => {
  it('follows the formula', () => {
    expect(baseScore(0, 0)).toBe(100);
    expect(baseScore(2, 1)).toBe(60);
    expect(baseScore(5, 5)).toBe(10);
  });
  it('multiplies by tier in Classic', () => {
    expect(TIERS.map((t) => classicScore(100, t))).toEqual([100, 125, 150, 200]);
    expect(classicScore(85, 'Medium')).toBe(106);
    expect(classicScore(70, 'Hard', 1.1)).toBe(116);
  });
});

describe('a round', () => {
  it('ends on the right answer', () => {
    let r = newRound('FRA');
    r = guess(guess(r, 'DEU'), 'ESP');
    r = takeHint(r);
    r = guess(r, 'FRA');
    expect(r.status).toBe('won');
    expect(roundScore(r)).toBe(60);
    expect(guess(r, 'ITA')).toBe(r);
    expect(takeHint(r)).toBe(r);
  });
  it('ignores a repeated guess', () => {
    const r = guess(newRound('FRA'), 'DEU');
    expect(guess(r, 'DEU')).toBe(r);
  });
  it('is lost after six wrong guesses, scoring 0', () => {
    let r = newRound('FRA');
    for (const id of ['DEU', 'ESP', 'ITA', 'BEL', 'CHE']) r = guess(r, id);
    expect(r.status).toBe('playing');
    r = guess(r, 'LUX');
    expect(r.status).toBe('lost');
    expect(roundScore(r)).toBe(0);
  });
  it('allows five hints at most', () => {
    let r = newRound('FRA');
    for (let i = 0; i < 9; i++) r = takeHint(r);
    expect(r.hints).toBe(5);
  });
  it('can be given up', () => expect(giveUp(newRound('FRA')).status).toBe('lost'));
  it('allows three guesses with four choices', () => {
    let r = newRound('FRA', ['FRA', 'DEU', 'ESP', 'ITA']);
    r = guess(guess(guess(r, 'DEU'), 'ESP'), 'ITA');
    expect(r.status).toBe('lost');
  });
});

describe('hints and facts', () => {
  it('go from vague to specific', () => {
    const c = country('NPL');
    expect([0, 1, 2, 3, 4].map((i) => hint(c, i))).toEqual([
      'Asia', 'About 61% of the UK', 'Landlocked, 2 land neighbours', 'Kathmandu', 'Starts with N, 5 letters',
    ]);
  });
  it('compares areas with the UK', () => {
    expect(areaVersusUk(551695)).toBe('about 2.3 times the UK');
    expect(areaVersusUk(2.02)).toMatch(/120,200 times smaller/);
  });
  it('never give the name away', () => {
    for (const c of COUNTRIES) {
      for (let i = 0; i < 5; i++) expect(hint(c, i).toLowerCase(), c.name).not.toContain(c.name.toLowerCase());
      expect(describeShape(c.id)).not.toContain(c.name);
    }
    expect(hint(country('MEX'), 3)).not.toContain('Mexico');
  });
  it('always finds a comparison', () => {
    for (const c of COUNTRIES) expect(comparison(c.id, createRng(c.id))).toMatch(/\.$/);
    expect(comparison('RUS', () => 0)).toBe('Russia has the largest area of the 193 UN members.');
  });
});

describe('picking countries', () => {
  it('gives ten different countries for every continent and level', () => {
    for (const continent of ['World', ...CONTINENTS] as const) {
      for (const tier of TIERS) {
        const ids = pickCountries(10, tier, continent, createRng('x'));
        expect(new Set(ids).size).toBe(10);
        if (continent === 'World') expect(ids.every((id) => country(id).tier === tier)).toBe(true);
        else expect(ids.every((id) => country(id).continent === continent)).toBe(true);
      }
    }
  });
  it('gives four different choices including the answer', () => {
    for (const c of COUNTRIES) {
      const choices = pickChoices(c.id, createRng(c.id));
      expect(new Set(choices).size).toBe(4);
      expect(choices).toContain(c.id);
    }
  });
});
