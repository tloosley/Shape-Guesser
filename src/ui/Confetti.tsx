import { useMemo } from 'react';
import { createRng } from '../game/rng.ts';
import { useReducedMotion } from '../state/environment.ts';

const COLOURS = ['var(--coral)', 'var(--ink)', 'var(--near)'];

/** A light scatter of paper, kept for a Daily win or an achievement. */
export function Confetti() {
  const reduce = useReducedMotion();
  const pieces = useMemo(() => {
    const rng = createRng('confetti');
    return Array.from({ length: 44 }, (_, i) => ({
      left: `${rng() * 100}%`,
      background: COLOURS[i % COLOURS.length],
      width: 6 + rng() * 6,
      height: 8 + rng() * 8,
      animation: `fall ${1.6 + rng() * 1.4}s ${rng() * 0.5}s ease-in both`,
      '--spin': `${Math.round(rng() * 900 - 450)}deg`,
    }));
  }, []);
  if (reduce) return null;
  return (
    <div className="pointer-events-none fixed inset-0 z-50 overflow-hidden" aria-hidden="true" data-testid="confetti">
      {pieces.map((style, i) => (
        <span key={i} className="absolute -top-6" style={style} />
      ))}
    </div>
  );
}
