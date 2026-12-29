import { useSyncExternalStore } from 'react';
import { registerSW } from 'virtual:pwa-register';

let ready = false;
let refresh: (() => Promise<void>) | undefined;
const listeners = new Set<() => void>();
const HOUR = 3_600_000;

/** Makes the app work offline, and looks for new versions while it is open. */
export function startUpdates(): void {
  refresh = registerSW({
    onNeedRefresh() {
      ready = true;
      for (const listener of listeners) listener();
    },
    onRegisteredSW(_url, registration) {
      if (!registration) return;
      // Offline, the check fails and the next one tries again.
      const check = () => void registration.update().catch(() => undefined);
      setInterval(check, HOUR);
      document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && check());
    },
  });
}

export const applyUpdate = (): void => void refresh?.();

/** True when a new version has been downloaded and is waiting. */
export const useUpdateReady = (): boolean =>
  useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => ready,
  );
