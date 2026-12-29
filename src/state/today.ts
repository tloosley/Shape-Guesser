import { useSyncExternalStore } from 'react';
import { puzzleNumber } from '../game/daily.ts';

const today = () => puzzleNumber(new Date());

/** Today's puzzle number, kept right if the app is left open past midnight. */
export function useToday(): number {
  return useSyncExternalStore((listener) => {
    const timer = setInterval(listener, 30_000);
    document.addEventListener('visibilitychange', listener);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', listener);
    };
  }, today);
}
