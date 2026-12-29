import { LEVELS, type Level as LevelNumber } from '../game/mastery.ts';

export const levelColour = (level: number): string => `var(--level-${level})`;

/** Filled pips and a word, so that colour is never the only sign. */
export function Level({ level }: { level: LevelNumber }) {
  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap">
      <span aria-hidden="true" className="inline-flex gap-0.5">
        {[1, 2, 3, 4].map((n) => (
          <span
            key={n}
            className="size-2.5 rounded-full border border-ink"
            style={{ background: n <= level ? levelColour(level) : 'transparent' }}
          />
        ))}
      </span>
      {LEVELS[level]}
    </span>
  );
}
