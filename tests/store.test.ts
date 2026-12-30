// @vitest-environment jsdom
import { emptySave, type Save } from '../src/game/save.ts';

const KEY = 'shape-guesser:save';
const stored = () => JSON.parse(localStorage.getItem(KEY)!) as Save;
const fresh = async () => {
  vi.resetModules();
  return import('../src/state/store.ts');
};

beforeEach(() => localStorage.clear());
afterEach(() => vi.restoreAllMocks());

test('progress is there after closing and opening again', async () => {
  (await fresh()).updateSave((s) => ({ ...s, twists: ['spin'] }));
  expect((await fresh()).getSave().twists).toEqual(['spin']);
});

test('a copy left open does not undo newer progress', async () => {
  const old = await fresh();
  // Written elsewhere, with no storage event: this copy was asleep.
  localStorage.setItem(KEY, JSON.stringify({ ...emptySave(), twists: ['spin', 'peek'] }));
  old.updateSettings({ units: 'mi' });
  expect(stored().twists).toEqual(['spin', 'peek']);
  expect(stored().settings.units).toBe('mi');
});

test('waking up shows the newer progress', async () => {
  const old = await fresh();
  localStorage.setItem(KEY, JSON.stringify({ ...emptySave(), twists: ['spin'] }));
  window.dispatchEvent(new Event('pageshow'));
  expect(old.getSave().twists).toEqual(['spin']);
});

test('when storage fails, play goes on in memory', async () => {
  const store = await fresh();
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new Error('full');
  });
  store.updateSettings({ units: 'mi' });
  store.updateSettings({ theme: 'dark' });
  expect(store.getSave().settings).toMatchObject({ units: 'mi', theme: 'dark' });
});

test('an unreadable save is kept aside', async () => {
  localStorage.setItem(KEY, '{broken');
  expect((await fresh()).getSave()).toEqual(emptySave());
  expect(localStorage.getItem(`${KEY}:unreadable`)).toBe('{broken');
});

test('a save from a newer version of the game is not written over', async () => {
  const old = await fresh();
  const newer = JSON.stringify({ ...emptySave(), version: 99 });
  localStorage.setItem(KEY, newer);
  old.updateSettings({ units: 'mi' });
  expect(localStorage.getItem(KEY)).toBe(newer);
  expect(old.getSave().settings.units).toBe('mi');
});
