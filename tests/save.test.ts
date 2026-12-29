import { describe, expect, it } from 'vitest';
import { emptySave, parseSave } from '../src/game/save.ts';

describe('checking a saved file', () => {
  it('accepts what the game writes', () => {
    const save = emptySave();
    save.daily = { 4: { guesses: ['FRA', 'ESP'], hints: 2, status: 'playing', startedOn: 4 } };
    expect(parseSave(JSON.stringify(save))).toEqual({ ok: true, save });
  });
  it.each([
    ['not JSON', 'hello'],
    ['null', 'null'],
    ['a list', '[]'],
    ['an unknown version', JSON.stringify({ ...emptySave(), version: 99 })],
    ['a bad setting', JSON.stringify({ ...emptySave(), settings: { ...emptySave().settings, theme: '<b>' } })],
    ['an unknown country', JSON.stringify({ ...emptySave(), daily: { 1: { guesses: ['XXX'], hints: 0, status: 'won', startedOn: 1 } } })],
    ['too many guesses', JSON.stringify({ ...emptySave(), daily: { 1: { guesses: ['FRA', 'ESP', 'ITA', 'DEU', 'BEL', 'CHE', 'AUT'], hints: 0, status: 'lost', startedOn: 1 } } })],
    ['a bad puzzle number', JSON.stringify({ ...emptySave(), daily: { x: { guesses: [], hints: 0, status: 'playing', startedOn: 1 } } })],
  ])('rejects %s', (_, text) => expect(parseSave(text).ok).toBe(false));
});
