import { useSyncExternalStore } from 'react';
import { emptySave, type Save, type Settings } from '../game/save.ts';

const KEY = 'shape-guesser:save';

function load(): Save {
  try {
    const text = localStorage.getItem(KEY);
    return text ? { ...emptySave(), ...(JSON.parse(text) as Save) } : emptySave();
  } catch {
    return emptySave();
  }
}

let save = load();
const listeners = new Set<() => void>();

export const getSave = (): Save => save;

export function updateSave(change: (current: Save) => Save): void {
  save = change(save);
  try {
    localStorage.setItem(KEY, JSON.stringify(save));
  } catch {
    // Private browsing or a full disk: carry on in memory.
  }
  for (const listener of listeners) listener();
}

export const updateSettings = (change: Partial<Settings>): void =>
  updateSave((s) => ({ ...s, settings: { ...s.settings, ...change } }));

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export const useSave = (): Save => useSyncExternalStore(subscribe, getSave);
