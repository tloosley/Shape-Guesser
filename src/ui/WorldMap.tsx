import { geoEqualEarth, geoPath } from 'd3-geo';
import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { COUNTRIES } from '../game/countries.ts';
import type { CountryRecord } from '../game/mastery.ts';
import type { WorldFeature } from '../state/world.ts';
import { levelColour } from './Level.tsx';

const WIDTH = 1000;
const HEIGHT = 452;
const ZOOMS = [1, 2, 4, 8, 14] as const;
/** Countries smaller than this also get a dot. */
const DOT_AREA = 6000;

export function WorldMap({
  world,
  records,
  onPick,
}: {
  world: WorldFeature[];
  records: Readonly<Record<string, CountryRecord>>;
  onPick: (id: string) => void;
}) {
  // A phone held upright opens closer in, where countries are big enough to see and tap.
  const [step, setStep] = useState(() => (window.innerWidth < 640 ? 1 : 0));
  const box = useRef<HTMLDivElement>(null);
  /** The point of the map to hold in the middle while zooming, as fractions. */
  const centre = useRef<[number, number]>([0.5, 0.4]);
  const zoom = ZOOMS[step]!;

  const { land, dots } = useMemo(() => {
    const projection = geoEqualEarth().rotate([-11, 0]).fitWidth(WIDTH, { type: 'Sphere' });
    const [, y] = projection.translate();
    projection.translate([WIDTH / 2, y - 12]);
    const path = geoPath(projection).digits(1);
    return {
      land: world.map((f, i) => ({ key: f.id ? String(f.id) : `other-${i}`, id: f.id ? String(f.id) : undefined, d: path(f) ?? '' })),
      dots: COUNTRIES.filter((c) => c.area < DOT_AREA).map((c) => ({ id: c.id, at: projection(c.centre)! })),
    };
  }, [world]);

  useLayoutEffect(() => {
    const node = box.current;
    if (!node) return;
    node.scrollLeft = centre.current[0] * node.scrollWidth - node.clientWidth / 2;
    node.scrollTop = centre.current[1] * node.scrollHeight - node.clientHeight / 2;
  }, [zoom]);

  const change = (by: number) => {
    const node = box.current;
    if (node) {
      centre.current = [
        (node.scrollLeft + node.clientWidth / 2) / node.scrollWidth,
        (node.scrollTop + node.clientHeight / 2) / node.scrollHeight,
      ];
    }
    setStep((s) => Math.min(ZOOMS.length - 1, Math.max(0, s + by)));
  };
  const fill = (id: string) => levelColour(records[id]?.level ?? 0);
  const button = 'inline-flex size-11 items-center justify-center rounded border-2 border-ink bg-card text-2xl leading-none font-semibold disabled:opacity-40';

  return (
    <div className="relative">
      <div
        ref={box}
        tabIndex={0}
        role="region"
        aria-label="World map coloured by mastery. The List tab has the same information."
        className="flex aspect-square max-h-[56vh] w-full items-center overflow-auto border border-ink bg-card sm:aspect-[1000/455]"
      >
        <svg
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          className="m-auto block h-auto shrink-0"
          style={{ width: `${zoom * 100}%` }}
          onClick={(event) => {
            const id = (event.target as SVGElement).dataset.id;
            if (id) onPick(id);
          }}
          aria-hidden="true"
        >
          {land.map(({ key, id, d }) => (
            <path
              key={key}
              d={d}
              data-id={id}
              fill={id ? fill(id) : 'var(--card)'}
              stroke={id ? 'var(--card)' : 'var(--level-0)'}
              strokeWidth="0.6"
              vectorEffect="non-scaling-stroke"
              className={id ? 'cursor-pointer' : ''}
            />
          ))}
          {dots.map(({ id, at }) => (
            <circle
              key={id}
              data-id={id}
              cx={at[0]}
              cy={at[1]}
              r={6 / zoom ** 0.75}
              fill={fill(id)}
              stroke="var(--ink)"
              strokeWidth="1"
              vectorEffect="non-scaling-stroke"
              className="cursor-pointer"
            />
          ))}
        </svg>
      </div>
      <div className="absolute right-2 bottom-2 flex flex-col gap-1.5">
        <button type="button" className={button} onClick={() => change(1)} disabled={step === ZOOMS.length - 1} aria-label="Zoom in">
          +
        </button>
        <button type="button" className={button} onClick={() => change(-1)} disabled={step === 0} aria-label="Zoom out">
          −
        </button>
      </div>
    </div>
  );
}
