import type { ReactNode } from 'react';

/**
 * The map "neatline": the black-and-white graduated border of a printed atlas plate.
 * Plain decoration, so it carries no hint about where or how big the country is.
 */
export function Frame({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div className={`relative border border-ink bg-paper p-[5px] ${className}`}>
      <svg className="pointer-events-none absolute inset-0 size-full overflow-visible" aria-hidden="true">
        <rect
          x="0"
          y="0"
          width="100%"
          height="100%"
          fill="none"
          stroke="var(--ink)"
          strokeWidth="9"
          strokeDasharray="28 28"
          style={{ clipPath: 'inset(0)' }}
        />
      </svg>
      <div className="relative size-full overflow-hidden border border-ink bg-card">{children}</div>
    </div>
  );
}
