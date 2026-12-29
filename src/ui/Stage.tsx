import { useId, useMemo } from 'react';
import { describeShape } from '../game/facts.ts';
import { shapeOf } from '../game/shapes.ts';
import { PEEK_GRID, type TwistView } from '../game/twists.ts';
import { SHAPE_SIZE } from '../game/types.ts';
import { useWorld } from '../state/world.ts';
import { CrossIcon } from './icons.tsx';
import { locate } from './locator.ts';
import { ShapeView } from './ShapeView.tsx';

const HALF = SHAPE_SIZE / 2;
const TILE = SHAPE_SIZE / PEEK_GRID;

/** Draws a country as a twist asks for it. */
export function Stage({ id, view }: { id: string; view: TwistView }) {
  const clip = useId();
  const { path } = shapeOf(id);
  if (view.surroundings) return <Surroundings id={id} />;

  let label = 'Outline of a country';
  let drawing = <path d={path} fill="var(--ink)" />;
  if (view.rotation !== undefined) {
    label = 'Outline of a country, turned';
    // Drawn smaller, so that no corner is cut off at any angle.
    drawing = <g transform={`rotate(${view.rotation} ${HALF} ${HALF}) translate(110 110) scale(0.78)`}>{drawing}</g>;
  } else if (view.uncovered) {
    label = 'Outline of a country, partly covered';
    const uncovered = new Set(view.uncovered);
    drawing = (
      <>
        {drawing}
        {Array.from({ length: PEEK_GRID ** 2 }, (_, i) => (
          <rect
            key={i}
            data-covered={!uncovered.has(i)}
            x={(i % PEEK_GRID) * TILE}
            y={Math.floor(i / PEEK_GRID) * TILE}
            width={TILE}
            height={TILE}
            fill="var(--near)"
            stroke="var(--card)"
            strokeWidth="4"
            style={{ opacity: uncovered.has(i) ? 0 : 1, transition: 'opacity 400ms' }}
          />
        ))}
      </>
    );
  } else if (view.drawn !== undefined) {
    label = 'Outline of a country, being drawn';
    drawing = (
      <path
        d={path}
        pathLength={1}
        fill="var(--ink)"
        fillOpacity={view.drawn >= 1 ? 1 : 0}
        stroke="var(--ink)"
        strokeWidth="7"
        strokeLinejoin="round"
        strokeDasharray={`${view.drawn} 1`}
      />
    );
  } else if (view.pieces) {
    label = 'Outline of a country, cut into four pieces';
    drawing = (
      <>
        {view.pieces.map(({ quarter, dx, dy, turn }) => {
          const x = (quarter % 2) * HALF;
          const y = Math.floor(quarter / 2) * HALF;
          return (
            <g key={quarter} transform={`translate(${dx} ${dy}) rotate(${turn} ${x + HALF / 2} ${y + HALF / 2})`}>
              <clipPath id={`${clip}-${quarter}`}>
                <rect x={x} y={y} width={HALF + 1} height={HALF + 1} />
              </clipPath>
              <path d={path} fill="var(--ink)" clipPath={`url(#${clip}-${quarter})`} />
            </g>
          );
        })}
      </>
    );
  }
  return (
    <svg viewBox={`0 0 ${SHAPE_SIZE} ${SHAPE_SIZE}`} className="size-full" role="img" aria-label={label}>
      {drawing}
    </svg>
  );
}

function Surroundings({ id }: { id: string }) {
  const world = useWorld();
  const map = useMemo(() => (world ? locate(id, world, true) : undefined), [id, world]);
  if (!map) return <p className="flex size-full items-center justify-center text-muted">Drawing the map…</p>;
  return (
    <svg
      viewBox={`0 0 ${SHAPE_SIZE} ${SHAPE_SIZE}`}
      className="size-full overflow-visible"
      role="img"
      aria-label="Map of the countries around a gap"
    >
      {map.pieces
        .filter((piece) => piece.kind !== 'answer')
        .map((piece) => (
          <path
            key={piece.id}
            d={piece.path}
            fill={piece.kind === 'neighbour' ? 'var(--ink)' : 'var(--near)'}
            stroke="var(--card)"
            strokeWidth="2"
            vectorEffect="non-scaling-stroke"
          />
        ))}
      <text x={HALF} y={HALF} textAnchor="middle" dominantBaseline="central" fontSize="110" className="font-display" fill="var(--coral-text)">
        ?
      </text>
    </svg>
  );
}

/** Impostor: four outlines, of which one matches the name. */
export function ShapeChoices({ ids, guessed, onGuess }: { ids: readonly string[]; guessed: readonly string[]; onGuess: (id: string) => void }) {
  return (
    <div className="grid size-full grid-cols-2 grid-rows-2" role="group" aria-label="Which shape is it?">
      {ids.map((id, i) => {
        const wrong = guessed.includes(id);
        return (
          <button
            key={id}
            type="button"
            disabled={wrong}
            onClick={() => onGuess(id)}
            data-shape={id}
            aria-label={`Shape ${i + 1}. ${describeShape(id)}${wrong ? ' Wrong.' : ''}`}
            className="relative min-h-0 min-w-0 border border-rule p-2 -outline-offset-4 disabled:opacity-40"
          >
            <ShapeView id={id} className="size-full" label="" />
            {wrong && (
              <span className="absolute top-1 right-1">
                <CrossIcon />
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
