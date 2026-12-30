import { geoContains } from 'd3-geo';
import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent } from 'react';
import { useNavigate } from 'react-router';
import { country } from '../game/countries.ts';
import { describeShape } from '../game/facts.ts';
import { formatDistance } from '../game/geo.ts';
import { describePoint, placeOver, placePin, placeTotal, startPlace, type PlaceGame, type Placed } from '../game/place.ts';
import type { LonLat, Tier } from '../game/types.ts';
import { recordGame } from '../state/record.ts';
import { newSeed } from '../state/seed.ts';
import { getSave, useSave } from '../state/store.ts';
import { useWorld, type WorldFeature } from '../state/world.ts';
import { announce } from '../ui/announce.tsx';
import { Button, ButtonLink } from '../ui/controls.tsx';
import { react } from '../ui/feedback.ts';
import { EarIcon } from '../ui/icons.tsx';
import { fromMap, landPaths, MAP_WIDTH, toMap } from '../ui/mapProjection.ts';
import { Screen } from '../ui/Screen.tsx';
import { LevelOptions } from '../ui/setup.tsx';
import { ShapeView } from '../ui/ShapeView.tsx';
import { useLeaveGuard } from '../ui/useLeaveGuard.tsx';
import { ZoomMap, type ZoomMapHandle } from '../ui/ZoomMap.tsx';

const TITLE = 'Put It on the Map';
const NOTES: Record<Tier, string> = {
  Easy: 'Borders are shown',
  Medium: 'No borders',
  Hard: 'No borders',
  Expert: 'No borders, small places',
};

const useDistance = () => {
  const { units } = useSave().settings;
  return ({ km }: Placed) => (km < 1 ? 'Right on it' : `${formatDistance(km, units)} away`);
};

export default function PlaceOnMap() {
  const navigate = useNavigate();
  const world = useWorld();
  const best = useSave().modes.place?.best;
  const [tier, setTier] = useState<Tier>('Easy');
  const [game, setGame] = useState<PlaceGame>();
  const [index, setIndex] = useState(0);
  const [finished, setFinished] = useState<{ before: number | undefined }>();
  const { askToLeave, dialog } = useLeaveGuard(() => void navigate('/'));

  const start = () => {
    setFinished(undefined);
    setIndex(0);
    setGame(startPlace(newSeed(), tier));
  };

  if (!game) {
    return (
      <Screen title={TITLE}>
        <p className="mb-4">
          You see a shape. Tap where in the world it belongs. Ten countries, up to 100 points each: the closer you are, the
          more you score.
          {best !== undefined && ` Your best is ${best}.`}
        </p>
        <div className="space-y-5">
          <Button className="min-h-14 w-full text-lg" onClick={start}>
            Start
          </Button>
          <LevelOptions value={tier} onChange={setTier} notes={NOTES} />
        </div>
      </Screen>
    );
  }

  if (finished) {
    return <Summary game={game} before={finished.before} again={start} change={() => setGame(undefined)} />;
  }

  return (
    <Screen
      title={`Country ${index + 1} of ${game.ids.length}`}
      fixed
      wide
      onBack={askToLeave}
      aside={<p className="font-semibold tabular-nums">{placeTotal(game)} points</p>}
    >
      {world ? (
        <Turn
          key={index}
          id={game.ids[index]!}
          world={world}
          borders={game.tier === 'Easy'}
          placed={game.placed[index]}
          onPlace={(pin, land) => {
            const after = placePin(game, pin, land);
            setGame(after);
            return after.placed[index]!;
          }}
          last={index === game.ids.length - 1}
          onNext={() => {
            if (!placeOver(game)) return setIndex(index + 1);
            const before = getSave().modes.place?.best;
            recordGame('place', placeTotal(game));
            setFinished({ before });
          }}
        />
      ) : (
        <p className="m-auto text-muted">Unrolling the map…</p>
      )}
      {dialog}
    </Screen>
  );
}

function Turn({
  id,
  world,
  borders,
  placed,
  onPlace,
  onNext,
  last,
}: {
  id: string;
  world: WorldFeature[];
  borders: boolean;
  placed: Placed | undefined;
  onPlace: (pin: LonLat, land: WorldFeature) => Placed;
  onNext: () => void;
  last: boolean;
}) {
  const [pin, setPin] = useState<LonLat>();
  const [description, setDescription] = useState('');
  const map = useRef<ZoomMapHandle>(null);
  const outcome = useRef<HTMLHeadingElement>(null);
  const speaking = useRef<ReturnType<typeof setTimeout>>(undefined);
  const distance = useDistance();
  const target = country(id);

  useEffect(() => {
    if (!placed) return;
    outcome.current?.focus({ preventScroll: true });
    map.current?.show(toMap(target.centre), true);
  }, [placed, target]);
  useEffect(() => () => clearTimeout(speaking.current), []);

  const tap = (event: MouseEvent<SVGSVGElement>) => {
    if (placed) return;
    const box = event.currentTarget.getBoundingClientRect();
    const scale = MAP_WIDTH / box.width;
    const point = fromMap([(event.clientX - box.left) * scale, (event.clientY - box.top) * scale]);
    if (point) setPin(point);
  };

  const place = () => {
    const land = world.find((f) => f.id === id);
    if (!pin || !land || placed) return;
    clearTimeout(speaking.current);
    const result = onPlace(pin, land);
    react(result.score >= 50 ? 'right' : 'wrong');
    announce(`It is ${target.name}. ${distance(result)}. ${result.score} points.`);
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (placed || event.ctrlKey || event.metaKey || event.altKey) return;
    const by = event.shiftKey ? 10 : 2;
    const moves: Record<string, [number, number]> = { ArrowLeft: [-by, 0], ArrowRight: [by, 0], ArrowUp: [0, by], ArrowDown: [0, -by] };
    const move = moves[event.key];
    if (move) {
      const [lon, lat] = pin ?? [10, 20];
      // The first press puts the pin down; later ones move it.
      const next: LonLat = pin ? [((lon + move[0] + 540) % 360) - 180, Math.max(-60, Math.min(80, lat + move[1]))] : [lon, lat];
      setPin(next);
      map.current?.show(toMap(next));
      // Once the pin stops moving, say where it is.
      clearTimeout(speaking.current);
      speaking.current = setTimeout(
        () => announce(`${describePoint(next)}, ${world.some((f) => geoContains(f, next)) ? 'on land' : 'at sea'}`),
        350,
      );
    } else if (event.key === 'Enter') place();
    else if (event.key === '+' || event.key === '=') map.current?.zoomBy(1);
    else if (event.key === '-') map.current?.zoomBy(-1);
    else return;
    event.preventDefault();
  };

  const describe = () => {
    const text = describeShape(id);
    setDescription(text);
    announce(text);
  };

  const at = pin && toMap(pin);
  const answerAt = toMap(target.centre);
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2 short:gap-1 md:grid md:grid-cols-[16rem_1fr] md:grid-rows-[1fr_auto] md:gap-x-5" data-tools>
      <div className="flex shrink-0 items-center gap-3 md:flex-col md:items-stretch">
        <ShapeView
          id={id}
          className="h-[18vh] max-h-36 min-h-16 w-[30%] shrink-0 border border-ink bg-card p-1.5 md:h-64 md:max-h-none md:w-full"
          label={placed ? `Outline of ${target.name}` : 'Outline of a country'}
        />
        <div className="min-w-0 flex-1">
          {placed ? (
            <>
              <h2 ref={outcome} tabIndex={-1} className="text-2xl leading-tight" data-testid="answer">
                {target.name}
              </h2>
              <p data-testid="distance">
                {distance(placed)}, <span className="font-semibold">{placed.score} points</span>
              </p>
            </>
          ) : (
            <>
              <h2 className="text-xl leading-tight">Where does this belong?</h2>
              {description ? (
                <p className="max-h-20 overflow-y-auto text-[0.95rem] short:max-h-12" tabIndex={0}>
                  {description}
                </p>
              ) : (
                <button type="button" className="inline-flex min-h-11 items-center gap-1.5 font-medium" onClick={describe} aria-label="Describe this shape">
                  <EarIcon />
                  Describe
                </button>
              )}
            </>
          )}
        </div>
      </div>
      <ZoomMap
        ref={map}
        interactive
        label={
          placed
            ? `Map showing ${target.name}`
            : 'World map without names. Tap where the shape belongs, or use the arrow keys to move the pin, Shift for bigger steps, plus and minus to zoom, and Enter to place it.'
        }
        className="min-h-20 flex-1 md:col-start-2 md:row-span-2 md:row-start-1"
        focus={placed ? answerAt : at}
        onClick={tap}
        onKeyDown={onKeyDown}
      >
        {(zoom) => {
          // The map is drawn smaller on a phone, so its markers are drawn larger.
          const size = (window.innerWidth < 640 ? 2 : 1) / zoom ** 0.85;
          return (
            <>
              {landPaths(world).map(({ key, id: land, d }) => {
                const isAnswer = placed && land === id;
                const lines = borders || placed;
                return (
                  <path
                    key={key}
                    d={d}
                    fill={isAnswer ? 'var(--coral)' : 'var(--near)'}
                    // Without borders, a line of the same colour closes the hairline gaps between countries.
                    stroke={lines ? 'var(--card)' : 'var(--near)'}
                    strokeWidth="0.8"
                    vectorEffect="non-scaling-stroke"
                    data-answer={isAnswer || undefined}
                  />
                );
              })}
              {placed && at && (
                <>
                  <line x1={at[0]} y1={at[1]} x2={answerAt[0]} y2={answerAt[1]} stroke="var(--ink)" strokeWidth="1.5" strokeDasharray="5 4" vectorEffect="non-scaling-stroke" />
                  <circle cx={answerAt[0]} cy={answerAt[1]} r={16 * size} fill="none" stroke="var(--coral-text)" strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
                </>
              )}
              {at && (
                <g transform={`translate(${at[0]} ${at[1]}) scale(${size})`} data-testid="pin">
                  <path d="M0 0C-4 -9 -9 -13 -9 -19A9 9 0 0 1 9 -19C9 -13 4 -9 0 0Z" fill="var(--ink)" stroke="var(--card)" strokeWidth="1.5" />
                  <circle cy="-19" r="3.2" fill="var(--card)" />
                </g>
              )}
            </>
          );
        }}
      </ZoomMap>
      <div className="flex shrink-0 *:flex-1">
        {placed ? (
          <Button onClick={onNext}>{last ? 'See your score' : 'Next country'}</Button>
        ) : (
          <Button onClick={place} disabled={!pin}>
            {pin ? 'Place it here' : 'Tap the map to drop a pin'}
          </Button>
        )}
      </div>
    </div>
  );
}

function Summary({ game, before, again, change }: { game: PlaceGame; before: number | undefined; again: () => void; change: () => void }) {
  const distance = useDistance();
  const total = placeTotal(game);
  return (
    <Screen title={`${TITLE}: finished`}>
      <p data-testid="total">
        <span className="font-display text-6xl">{total.toLocaleString('en-GB')}</span> points
      </p>
      <p className="mt-1 mb-4">{before === undefined || total > before ? 'A new best!' : `Your best is ${before}.`}</p>
      <ol className="list-none divide-y divide-rule border-y border-rule p-0">
        {game.placed.map((placed) => (
          <li key={placed.id} className="flex min-h-12 items-center gap-3 py-1">
            <ShapeView id={placed.id} className="size-10 shrink-0" label="" />
            <span className="min-w-0 flex-1 truncate font-medium">{country(placed.id).name}</span>
            <span className="text-sm text-muted">{distance(placed)}</span>
            <span className="w-10 text-right font-semibold tabular-nums">{placed.score}</span>
          </li>
        ))}
      </ol>
      <div className="mt-6 flex flex-wrap gap-2 *:flex-1">
        <Button onClick={again}>Play again</Button>
        <Button variant="secondary" onClick={change}>
          Change level
        </Button>
        <ButtonLink to="/" variant="secondary">
          Home
        </ButtonLink>
      </div>
    </Screen>
  );
}
