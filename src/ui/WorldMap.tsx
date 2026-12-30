import { COUNTRIES } from '../game/countries.ts';
import type { CountryRecord } from '../game/mastery.ts';
import type { WorldFeature } from '../state/world.ts';
import { levelColour } from './Level.tsx';
import { landPaths, toMap } from './mapProjection.ts';
import { ZoomMap } from './ZoomMap.tsx';

/** Countries smaller than this also get a dot. */
const DOT_AREA = 6000;
const dots = COUNTRIES.filter((c) => c.area < DOT_AREA).map((c) => ({ id: c.id, at: toMap(c.centre) }));

/** The atlas map, coloured by mastery. */
export function WorldMap({
  world,
  records,
  onPick,
}: {
  world: WorldFeature[];
  records: Readonly<Record<string, CountryRecord>>;
  onPick: (id: string) => void;
}) {
  const fill = (id: string) => levelColour(records[id]?.level ?? 0);
  return (
    <ZoomMap
      label="World map coloured by mastery. The List tab has the same information."
      className="aspect-square max-h-[56vh] w-full sm:aspect-[1000/455]"
      onClick={(event) => {
        const id = (event.target as SVGElement).dataset.id;
        if (id) onPick(id);
      }}
    >
      {(zoom) => (
        <>
          {landPaths(world).map(({ key, id, d }) => (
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
        </>
      )}
    </ZoomMap>
  );
}
