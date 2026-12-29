import { useCallback, useEffect, useRef, useState } from 'react';

/** Steps shown in place of movement when motion is reduced. */
const STEPS = 6;

/** Milliseconds since the round began, ticking until `duration`. */
export function useElapsed(duration: number | undefined, reduce: boolean): { shown: number; exact: () => number } {
  const start = useRef<number>(undefined);
  const [shown, setShown] = useState(0);
  const exact = useCallback(() => (start.current === undefined ? 0 : performance.now() - start.current), []);
  useEffect(() => {
    start.current ??= performance.now();
    if (!duration) return;
    const timer = setInterval(() => {
      const elapsed = Math.min(duration, exact());
      const step = duration / STEPS;
      setShown(reduce ? Math.floor(elapsed / step) * step : elapsed);
      if (elapsed >= duration) clearInterval(timer);
    }, 80);
    return () => clearInterval(timer);
  }, [duration, reduce, exact]);
  return { shown, exact };
}
