import { useEffect, useSyncExternalStore } from 'react';
import { getSave, useSave } from './store.ts';

const media = (query: string) => (typeof matchMedia === 'function' ? matchMedia(query) : undefined);

const systemPrefersReduced = () => media('(prefers-reduced-motion: reduce)')?.matches ?? false;

export const reducedMotion = (): boolean => getSave().settings.motion === 'reduce' || systemPrefersReduced();

export function useMedia(query: string): boolean {
  return useSyncExternalStore(
    (listener) => {
      const list = media(query);
      list?.addEventListener('change', listener);
      return () => list?.removeEventListener('change', listener);
    },
    () => media(query)?.matches ?? false,
  );
}

export function useReducedMotion(): boolean {
  const { settings } = useSave();
  const system = useMedia('(prefers-reduced-motion: reduce)');
  return settings.motion === 'reduce' || system;
}

/** Copies the display settings onto <html>, where the stylesheet reads them. */
export function useDisplaySettings(): void {
  const { settings } = useSave();
  const dark = useMedia('(prefers-color-scheme: dark)');
  const reduce = useReducedMotion();
  const theme = settings.theme === 'system' ? (dark ? 'dark' : 'light') : settings.theme;
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = theme;
    root.dataset.palette = settings.palette;
    root.dataset.motion = reduce ? 'reduce' : 'full';
    const colour = theme === 'dark' ? '#0e1a33' : '#f5ecd9';
    for (const tag of document.querySelectorAll('meta[name=theme-color]')) tag.setAttribute('content', colour);
  }, [theme, settings.palette, reduce]);
}

/**
 * Keeps --app-height equal to the part of the screen not covered by the keyboard.
 * Safari does not shrink the layout for its keyboard, so 100dvh is not enough.
 */
export function useAppHeight(): void {
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;
    const update = () => {
      if (viewport.scale > 1.05) return; // Pinch-zoomed, not a keyboard.
      document.documentElement.style.setProperty('--app-height', `${Math.round(viewport.height)}px`);
      if (viewport.offsetTop > 0) window.scrollTo(0, 0);
    };
    update();
    viewport.addEventListener('resize', update);
    return () => viewport.removeEventListener('resize', update);
  }, []);
}
