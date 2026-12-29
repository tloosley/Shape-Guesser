import { describe, expect, it } from 'vitest';
import { ACHIEVEMENTS, newAchievements } from '../src/game/achievements.ts';
import { COUNTRIES, country } from '../src/game/countries.ts';
import { addGame, addRound } from '../src/game/progress.ts';
import { guess, newRound } from '../src/game/round.ts';
import { emptySave, type Save } from '../src/game/save.ts';
import { newSeries, playRound, nextRound, type Series } from '../src/game/series.ts';
import { accuracy, gamesPlayed, guessDistribution, levelCounts, mostConfused, mostMissed, percent } from '../src/game/stats.ts';
import { JIGSAW_MS, PEEK_GRID, SKETCH_MS, TWISTS, twistById } from '../src/game/twists.ts';

const input = { seed: 's', wrong: 0, elapsedMs: 0 };
const win = (save: Save, id: string, wrong: string[] = []) =>
  addRound(save, [...wrong, id].reduce((r, g) => guess(r, g), newRound(id)), 1);
const earned = (save: Save, event?: Parameters<typeof newAchievements>[0]['event']) =>
  newAchievements({ save, today: 40, ...(event ? { event } : {}) }).map((a) => a.id);

describe('twists', () => {
  it('there are six, each with a small bonus and enough countries', () => {
    expect(TWISTS.map((t) => t.name)).toEqual(['Spin', 'Peek', 'Sketch', 'Jigsaw', 'Neighbours', 'Impostor']);
    for (const t of TWISTS) {
      expect(t.bonus(0)).toBeGreaterThan(1);
      expect(t.bonus(0)).toBeLessThanOrEqual(1.3);
      expect(COUNTRIES.filter(t.suits).length, t.name).toBeGreaterThan(60);
    }
  });
  it('are the same each time for the same seed', () => {
    for (const t of TWISTS) expect(t.view(input)).toEqual(t.view(input));
  });
  it('Spin always turns the shape noticeably', () => {
    for (let i = 0; i < 50; i++) {
      const { rotation } = twistById('spin')!.view({ ...input, seed: String(i) });
      expect(rotation).toBeGreaterThanOrEqual(40);
      expect(rotation).toBeLessThanOrEqual(320);
    }
  });
  it('Peek uncovers more after each wrong guess, and keeps what was uncovered', () => {
    const shown = [0, 1, 2, 3, 4, 5].map((wrong) => twistById('peek')!.view({ ...input, wrong }).uncovered!);
    expect(shown.map((s) => s.length)).toEqual([3, 6, 9, 12, 15, PEEK_GRID ** 2]);
    shown.slice(1).forEach((s, i) => expect(s).toEqual(expect.arrayContaining(shown[i]!)));
  });
  it('Sketch pays less as it draws', () => {
    const t = twistById('sketch')!;
    expect([0, SKETCH_MS / 2, SKETCH_MS, SKETCH_MS * 9].map((ms) => Number(t.bonus(ms).toFixed(9)))).toEqual([1.3, 1.15, 1, 1]);
    expect(t.view({ ...input, elapsedMs: SKETCH_MS / 4 }).drawn).toBe(0.25);
  });
  it('Jigsaw starts apart and ends together', () => {
    const t = twistById('jigsaw')!;
    expect(t.view(input).pieces!.every((p) => p.dx !== 0 || p.dy !== 0)).toBe(true);
    expect(t.view({ ...input, elapsedMs: JIGSAW_MS }).pieces!.every((p) => p.dx + p.dy + p.turn === 0)).toBe(true);
  });
  it('Neighbours leaves out islands', () => {
    const { suits } = twistById('neighbours')!;
    for (const id of ['ISL', 'JPN', 'MDG', 'GBR']) expect(suits(country(id))).toBe(false);
    expect(suits(country('CHE'))).toBe(true);
  });
});

describe('stats', () => {
  const save = win(win(win(emptySave(), 'ROU', ['BGR']), 'BGR', ['ROU', 'SRB']), 'CHN');
  const lost = addRound(save, ['FRA', 'ESP', 'DEU', 'ITA', 'BEL', 'CHE'].reduce((r, g) => guess(r, g), newRound('POL')), 1);
  it('work out accuracy', () => {
    expect(accuracy(lost)).toEqual({ right: 3, total: 4 });
    expect(percent(accuracy(lost, 'Europe'))).toBe(67);
    expect(percent(accuracy(lost, 'Africa'))).toBeUndefined();
  });
  it('find missed and confused countries', () => {
    expect(mostMissed(lost, 5)).toEqual([{ id: 'POL', wrong: 1 }]);
    expect(mostConfused(lost, 5)).toEqual([{ pair: ['BGR', 'ROU'], count: 2 }]);
  });
  it('count levels, games and guesses', () => {
    expect(levelCounts(lost)).toEqual([189, 4, 0, 0, 0]);
    const daily = {
      1: { guesses: ['FRA'], hints: 0, status: 'won' as const, startedOn: 1, finishedOn: 1 },
      2: { guesses: ['FRA'], hints: 0, status: 'lost' as const, startedOn: 2, finishedOn: 2 },
      3: { guesses: ['FRA'], hints: 0, status: 'playing' as const, startedOn: 3 },
    };
    expect(guessDistribution(daily)).toEqual({ won: [1, 0, 0, 0, 0, 0], lost: 1 });
    expect(gamesPlayed(addGame(lost, 'classic', 1), daily)).toBe(3);
  });
});

describe('achievements', () => {
  it('there are about 20, with unique IDs', () => {
    expect(ACHIEVEMENTS.length).toBeGreaterThanOrEqual(20);
    expect(new Set(ACHIEVEMENTS.map((a) => a.id)).size).toBe(ACHIEVEMENTS.length);
  });
  it('none are earned to begin with', () => expect(earned(emptySave())).toEqual([]));
  it('are earned once', () => {
    const save = win(emptySave(), 'FRA');
    expect(earned(save)).toEqual(['landfall']);
    expect(earned({ ...save, achievements: { landfall: 1 } })).toEqual([]);
  });
  it('reward a whole continent, and the world', () => {
    const all = (ids: string[]) => ids.reduce((s, id) => win(s, id), emptySave());
    expect(earned(all(COUNTRIES.filter((c) => c.continent === 'South America').map((c) => c.id)))).toContain('continent-south-america');
    expect(earned(all(COUNTRIES.map((c) => c.id)))).toContain('world');
  });
  it('reward microstates, streaks and a first-guess Daily', () => {
    expect(earned(['MCO', 'NRU', 'TUV', 'SMR', 'LIE'].reduce((s, id) => win(s, id), emptySave()))).toContain('microstates');
    const daily = Object.fromEntries(
      [1, 2, 3, 4, 5, 6, 7].map((n) => [n, { guesses: ['FRA'], hints: 0, status: 'won' as const, startedOn: n, finishedOn: n }]),
    );
    expect(earned({ ...emptySave(), daily })).toEqual(['daily-first', 'daily-ace', 'streak-7']);
  });
  it('reward 25 in Time Attack, and not 24', () => {
    expect(earned(addGame(emptySave(), 'timeAttack', 24))).toEqual([]);
    expect(earned(addGame(emptySave(), 'timeAttack', 25))).toEqual(['time-25']);
  });
  it('reward a perfect Classic and a Duel win', () => {
    let series: Series = newSeries(COUNTRIES.slice(0, 10).map((c) => c.id), false, () => 0);
    for (let i = 0; i < 10; i++) {
      const round = series.rounds[i]!;
      series = nextRound(playRound(series, guess(round, round.answer), () => 1));
    }
    expect(earned(emptySave(), { kind: 'classic', series, tier: 'Easy' })).toEqual(['classic-perfect']);
    expect(earned(emptySave(), { kind: 'duel', score: 5, toBeat: 5 })).toEqual([]);
    expect(earned(emptySave(), { kind: 'duel', score: 6, toBeat: 5 })).toEqual(['duel']);
  });
});
