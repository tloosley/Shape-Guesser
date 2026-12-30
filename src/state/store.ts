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

/** The stored text that `save` matches, to notice when another tab has written since. */
let seen: string | null = null;
let stored = true;

function load(): Save {
  const text = read();
  seen = text;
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

const tell = () => {
  for (const listener of listeners) listener();
};

/** Takes in what another tab, or an older copy of the app left open, has saved. */
function catchUp(): 'same' | 'newer' | 'unreadable' {
  const text = read();
  // Nothing there: storage is blocked, or was cleared while the app is open. Keep what is in memory.
  if (text === null || text === seen) return 'same';
  const result = parseSave(text);
  // Written by a newer version of the game in another tab: leave it alone.
  if (!result.ok) return 'unreadable';
  seen = text;
  save = result.save;
  return 'newer';
}

export function updateSave(change: (current: Save) => Save): void {
  // Always start from what is stored now, so that a copy left open cannot undo newer progress.
  const readable = catchUp() !== 'unreadable';
  save = change(save);
  const text = JSON.stringify(save);
  stored = readable && write(KEY, text);
  if (stored) {
    seen = text;
    void keepStorage();
  }
  tell();
}

let asked = false;
/** Asks the browser not to clear the save when it runs short of space. */
async function keepStorage(): Promise<void> {
  if (asked) return;
  asked = true;
  try {
    if (!(await navigator.storage.persisted())) await navigator.storage.persist();
  } catch {
    // Not supported: nothing more can be done.
  }
}

/** False if the last save failed, so that the player can be told. */
export const useStored = (): boolean => useSyncExternalStore(subscribe, () => stored);

export const updateSettings = (change: Partial<Settings>): void =>
  updateSave((s) => ({ ...s, settings: { ...s.settings, ...change } }));

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export const useSave = (): Save => useSyncExternalStore(subscribe, getSave);

function refresh(): void {
  const found = catchUp();
  if (found === 'unreadable') stored = false;
  if (found !== 'same') tell();
}

// Another tab has saved: take its version, so that neither overwrites the other.
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key === KEY) refresh();
  });
  // A page that was asleep in the background may have missed that event.
  const wake = () => {
    if (document.visibilityState === 'visible') refresh();
  };
  document.addEventListener('visibilitychange', wake);
  window.addEventListener('pageshow', wake);
}
