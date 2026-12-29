import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { COUNTRIES, country } from '../src/game/countries.ts';
import {
  DAILY_ORDER, dailyCountry, dailyRound, dailyStreak, formatPuzzleDate, puzzleNumber, recordDaily, type DailyLog,
} from '../src/game/daily.ts';
import { createRng } from '../src/game/rng.ts';
import { guess, newRound } from '../src/game/round.ts';
import { shareSummary, shareText } from '../src/game/share.ts';

describe('the published order', () => {
  it('uses all 193 countries once, so nothing repeats within 193 days', () => {
    expect(new Set(DAILY_ORDER)).toEqual(new Set(COUNTRIES.map((c) => c.id)));
    for (const start of [1, 50, 193, 400]) {
      expect(new Set(Array.from({ length: 193 }, (_, i) => dailyCountry(start + i))).size).toBe(193);
    }
  });
  it('never has two Expert countries running, including where it wraps round', () => {
    DAILY_ORDER.forEach((id, i) => {
      const next = DAILY_ORDER[(i + 1) % DAILY_ORDER.length]!;
      expect(country(id).tier === 'Expert' && country(next).tier === 'Expert', `${id}, ${next}`).toBe(false);
    });
  });
  it('has not been changed since it was published', () => {
    // If this fails, restore src/data/daily-order.json. Do not update the number.
    expect(Math.floor(createRng(DAILY_ORDER.join())() * 1e9)).toBe(PUBLISHED);
  });
});
const PUBLISHED = 301127956;

describe('counting days in the UK', () => {
  const zone = process.env.TZ;
  beforeAll(() => { process.env.TZ = 'Europe/London'; });
  afterAll(() => { if (zone === undefined) delete process.env.TZ; else process.env.TZ = zone; });

  it('starts at 1 on 1 December 2026', () => {
    expect(puzzleNumber(new Date(2026, 11, 1, 0, 0))).toBe(1);
    expect(puzzleNumber(new Date(2026, 11, 1, 23, 59))).toBe(1);
    expect(puzzleNumber(new Date(2026, 11, 2, 0, 0))).toBe(2);
    expect(puzzleNumber(new Date(2020, 0, 1))).toBe(1);
  });
  it.each([
    ['clocks go forward', 2027, 2, 28],
    ['clocks go back', 2027, 9, 31],
  ])('counts one day each side of the night the %s', (_, y, m, d) => {
    expect(new Date(y, m, d, 0).getTimezoneOffset()).not.toBe(new Date(y, m, d, 12).getTimezoneOffset());
    const numbers = [-1, 0, 1].flatMap((offset) => [0, 1, 2, 12, 23].map((h) => puzzleNumber(new Date(y, m, d + offset, h, 30))));
    const first = numbers[0]!;
    expect(numbers).toEqual([0, 1, 2].flatMap((n) => Array<number>(5).fill(first + n)));
  });
  it('gives the same country all day', () => {
    const at = (h: number) => dailyCountry(puzzleNumber(new Date(2027, 2, 28, h, 15)));
    expect(new Set([0, 3, 9, 15, 23].map(at)).size).toBe(1);
  });
  it('counts whole years', () => {
    expect(puzzleNumber(new Date(2027, 11, 1))).toBe(366);
    expect(formatPuzzleDate(366)).toBe('Wednesday 1 December');
  });
});

describe('streaks', () => {
  const won = (n: number, startedOn = n, finishedOn = startedOn) => ({
    [n]: { guesses: [dailyCountry(n)], hints: 0, status: 'won' as const, startedOn, finishedOn },
  });
  it('counts consecutive days, and survives until today is finished', () => {
    const log: DailyLog = { ...won(3), ...won(4), ...won(5) };
    expect(dailyStreak(log, 5)).toEqual({ current: 3, best: 3 });
    expect(dailyStreak(log, 6)).toEqual({ current: 3, best: 3 });
    expect(dailyStreak(log, 7)).toEqual({ current: 0, best: 3 });
  });
  it('ends with a loss', () => {
    const log: DailyLog = { ...won(1), ...won(2), 3: { guesses: ['FRA'], hints: 0, status: 'lost', startedOn: 3, finishedOn: 3 } };
    expect(dailyStreak(log, 3)).toEqual({ current: 0, best: 2 });
  });
  it('ignores archive play', () => {
    const log: DailyLog = { ...won(1), ...won(2, 3), ...won(3) };
    expect(dailyStreak(log, 3)).toEqual({ current: 1, best: 1 });
  });
  it('allows finishing just after midnight, but not days later', () => {
    expect(dailyStreak({ ...won(1, 1, 2) }, 2).current).toBe(1);
    expect(dailyStreak({ ...won(1, 1, 3) }, 2).current).toBe(0);
  });
  it('is empty to begin with', () => expect(dailyStreak({}, 9)).toEqual({ current: 0, best: 0 }));
});

describe('progress', () => {
  it('is stored after every guess and restored', () => {
    const answer = dailyCountry(5);
    const other = COUNTRIES.find((c) => c.id !== answer)!.id;
    let log = recordDaily({}, 5, guess(newRound(answer), other), 5);
    const restored = dailyRound(5, JSON.parse(JSON.stringify(log))[5]);
    expect(restored.guesses).toEqual([other]);
    expect(restored.status).toBe('playing');
    log = recordDaily(log, 5, guess(restored, answer), 6);
    expect(log[5]).toMatchObject({ status: 'won', startedOn: 5, finishedOn: 6 });
  });
});

describe('sharing', () => {
  const entry = { guesses: ['ESP', 'JPN', 'FRA'], hints: 1, status: 'won' as const, startedOn: 1, finishedOn: 1 };
  it('gives the result without the answer or any country', () => {
    const text = shareText(shareSummary(12, 'FRA', entry), 'https://example.test/');
    expect(text.split('\n')).toEqual([
      'Shape Guesser No. 12', 'Found in 3 of 6, 1 hint', '▰▰▰▰▰▰▰▰▰▱ 96%', '▰▰▰▰▰▱▱▱▱▱ 52%', '▰▰▰▰▰▰▰▰▰▰ found', 'https://example.test/',
    ]);
    for (const c of COUNTRIES) expect(text).not.toContain(c.name);
  });
  it('describes a loss', () => {
    const text = shareText(shareSummary(1, 'ITA', { ...entry, hints: 0, status: 'lost' }), 'x');
    expect(text).toContain('Lost at sea, no hints');
    expect(text).not.toContain('found');
  });
});
