import { useSyncExternalStore } from 'react';
import { emptySave, parseSave, type Save, type Settings } from '../game/save.ts';

const KEY = 'shape-guesser:save';

function read(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null; // Storage is blocked.
  }
}

function write(key: string, text: string): boolean {
  try {
    localStorage.setItem(key, text);
    return true;
  } catch {
    return false; // Private browsing or a full disk: carry on in memory.
  }
}

function load(): Save {
  const text = read();
  if (!text) return emptySave();
  const result = parseSave(text);
  if (result.ok) return result.save;
  // Keep what could not be read, rather than silently writing over it.
  write(`${KEY}:unreadable`, text);
  return emptySave();
}

let save = load();
const listeners = new Set<() => void>();

export const getSave = (): Save => save;

export function updateSave(change: (current: Save) => Save): void {
  save = change(save);
  write(KEY, JSON.stringify(save));
  for (const listener of listeners) listener();
}

export const updateSettings = (change: Partial<Settings>): void =>
  updateSave((s) => ({ ...s, settings: { ...s.settings, ...change } }));

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export const useSave = (): Save => useSyncExternalStore(subscribe, getSave);

// Another tab has saved: take its version, so that neither overwrites the other.
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key !== KEY) return;
    save = load();
    for (const listener of listeners) listener();
  });
}
