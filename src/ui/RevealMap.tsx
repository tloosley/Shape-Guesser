import { useEffect, useMemo, useState } from 'react';
import { country } from '../game/countries.ts';
import { shapeOf } from '../game/shapes.ts';
import { SHAPE_SIZE } from '../game/types.ts';
import { useMedia, useReducedMotion } from '../state/environment.ts';
import { useWorld } from '../state/world.ts';
import { locate } from './locator.ts';

const DRAW_MS = 900;
const ZOOM_MS = 1100;

/** Draws the outline in, then zooms out to show the country among its neighbours. */
export function RevealMap({ id }: { id: string }) {
  const world = useWorld();
  const reduce = useReducedMotion();
  const labelSize = useMedia('(min-width: 768px)') ? 32 : 44;
  const [zoomedOut, setZoomedOut] = useState(false);
  const map = useMemo(() => (world ? locate(id, world) : undefined), [id, world]);
  const shape = shapeOf(id);

  useEffect(() => {
    if (!map) return;
    const timer = setTimeout(() => setZoomedOut(true), reduce ? 0 : DRAW_MS);
    return () => clearTimeout(timer);
  }, [map, reduce]);

  const { scale, x, y } = map?.toMap ?? { scale: 1, x: 0, y: 0 };
  // Undo the map placement, so the outline starts exactly where the player last saw it.
  const start = `translate(${-x / scale}px, ${-y / scale}px) scale(${1 / scale})`;
  const settled = zoomedOut || (reduce && map);

  return (
    <svg
      viewBox={`0 0 ${SHAPE_SIZE} ${SHAPE_SIZE}`}
      // The map is drawn past the edge of its square, so it fills a frame of any shape.
      className="size-full overflow-visible"
      role="img"
      aria-label={`Map of ${country(id).name} and the countries around it`}
    >
      <g
        style={{
          transform: settled ? 'none' : start,
          transition: settled ? `transform ${ZOOM_MS}ms cubic-bezier(0.6, 0, 0.2, 1)` : 'none',
        }}
      >
        {map && (
          <g style={{ opacity: settled ? 1 : 0, transition: `opacity ${ZOOM_MS}ms ease-in` }}>
            {map.pieces.map((piece) => (
              <path
                key={piece.id}
                d={piece.path}
                fill={piece.kind === 'answer' ? 'var(--coral)' : piece.kind === 'neighbour' ? 'var(--near)' : 'var(--land)'}
                stroke="var(--card)"
                strokeWidth="1.5"
                vectorEffect="non-scaling-stroke"
              />
            ))}
          </g>
        )}
        <path
          d={shape.path}
          transform={`translate(${x} ${y}) scale(${scale})`}
          pathLength={1}
          fill="var(--coral)"
          stroke="var(--ink)"
          strokeWidth="1.5"
          strokeDasharray="1"
          vectorEffect="none"
          style={{
            strokeWidth: 2.5 / Math.max(scale, 0.25),
            animation: reduce ? 'none' : `draw ${DRAW_MS}ms ease-out both, fill-in ${DRAW_MS}ms ease-in both`,
          }}
        />
      </g>
      {settled && map && (
        <g style={{ animation: `fade-in 400ms ${ZOOM_MS}ms both` }}>
          {map.drawnSize < 60 && (
            <circle cx="500" cy="500" r="46" fill="none" stroke="var(--coral-text)" strokeWidth="7" />
          )}
          {map.labels.filter((l) => l.room > country(l.id).name.length * labelSize * 0.55).map((label) => (
            <text
              key={label.id}
              x={label.x}
              y={label.y}
              textAnchor="middle"
              dominantBaseline="middle"
              fontSize={labelSize}
              fontWeight="600"
              fill="var(--ink)"
              stroke="var(--card)"
              strokeWidth="6"
              paintOrder="stroke"
            >
              {country(label.id).name}
            </text>
          ))}
        </g>
      )}
    </svg>
  );
}
