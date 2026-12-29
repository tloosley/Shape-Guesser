import { useSyncExternalStore } from 'react';

export interface Toast {
  key: number;
  title: string;
  text: string;
}

const SHOWN_MS = 5000;
let toasts: readonly Toast[] = [];
let nextKey = 0;
const listeners = new Set<() => void>();
let party = 0;
let partyEnds: ReturnType<typeof setTimeout> | undefined;
const tell = () => {
  for (const listener of listeners) listener();
};
const set = (next: readonly Toast[]) => {
  toasts = next;
  tell();
};

/** One scatter of confetti, however many things there are to celebrate at once. */
export function celebrate(): void {
  party ||= Date.now();
  clearTimeout(partyEnds);
  partyEnds = setTimeout(() => {
    party = 0;
    tell();
  }, SHOWN_MS);
  tell();
}

export function showToast(title: string, text: string): void {
  const key = nextKey++;
  set([...toasts, { key, title, text }]);
  celebrate();
  setTimeout(() => set(toasts.filter((t) => t.key !== key)), SHOWN_MS);
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
export const useToasts = (): readonly Toast[] => useSyncExternalStore(subscribe, () => toasts);
export const useCelebration = (): boolean => useSyncExternalStore(subscribe, () => party > 0);
