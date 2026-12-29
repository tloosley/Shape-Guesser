import { lazy, Suspense, useState } from 'react';
import { COUNTRIES } from '../game/countries.ts';
import { LEVELS, type Level as LevelNumber } from '../game/mastery.ts';
import type { ContinentChoice } from '../game/rounds.ts';
import { levelCounts } from '../game/stats.ts';
import { CONTINENTS } from '../game/types.ts';
import { useSave } from '../state/store.ts';
import { useWorld } from '../state/world.ts';
import { Options } from '../ui/controls.tsx';
import { CountryDialog } from '../ui/CountryDialog.tsx';
import { Level } from '../ui/Level.tsx';
import { Screen } from '../ui/Screen.tsx';
import { ShapeView } from '../ui/ShapeView.tsx';
import { WorldMap } from '../ui/WorldMap.tsx';

const Globe = lazy(() => import('../ui/Globe.tsx'));
type Tab = 'map' | 'globe' | 'list';

const byName = [...COUNTRIES].sort((a, b) => a.name.localeCompare(b.name, 'en-GB'));

export default function Atlas() {
  const save = useSave();
  const world = useWorld();
  const [tab, setTab] = useState<Tab>('map');
  const [picked, setPicked] = useState<string>();
  const counts = levelCounts(save);
  const waiting = <p className="flex h-[56vh] items-center justify-center text-muted">Unrolling the map…</p>;
  return (
    <Screen title="Your atlas" wide>
      <p className="mb-3">
        {193 - counts[0]!} of 193 countries collected. Name them without hints to add colour.
      </p>
      <Options
        legend="View"
        columns="grid-cols-3 max-w-md"
        value={tab}
        onChange={setTab}
        options={[
          { value: 'map', label: 'Map' },
          { value: 'globe', label: 'Globe' },
          { value: 'list', label: 'List' },
        ]}
      />
      <ul className="my-4 flex list-none flex-wrap gap-x-5 gap-y-1 p-0" aria-label="Countries at each level">
        {LEVELS.map((name, level) => (
          <li key={name} className="flex items-center gap-1.5">
            <span aria-hidden="true" className="size-4 border border-ink" style={{ background: `var(--level-${level})` }} />
            {name} <span className="font-semibold tabular-nums">{counts[level]}</span>
          </li>
        ))}
      </ul>
      {tab === 'map' && (world ? <WorldMap world={world} records={save.countries} onPick={setPicked} /> : waiting)}
      {tab === 'globe' && (
        <Suspense fallback={waiting}>
          {world ? <Globe world={world} records={save.countries} onPick={setPicked} /> : waiting}
        </Suspense>
      )}
      {tab === 'list' && <List onPick={setPicked} />}
      {picked && <CountryDialog key={picked} id={picked} onClose={() => setPicked(undefined)} />}
    </Screen>
  );
}

function List({ onPick }: { onPick: (id: string) => void }) {
  const { countries } = useSave();
  const [place, setPlace] = useState<ContinentChoice>('World');
  const rows = byName.filter((c) => place === 'World' || c.continent === place);
  return (
    <>
      <label className="mb-3 flex items-center gap-3">
        <span className="font-semibold">Show</span>
        <select
          value={place}
          onChange={(event) => setPlace(event.target.value as ContinentChoice)}
          className="h-11 rounded border-2 border-edge bg-card px-2 text-ink"
        >
          <option>World</option>
          {CONTINENTS.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </label>
      <ul className="list-none gap-x-8 border-t border-rule p-0 md:grid md:grid-cols-2" data-testid="country-list">
        {rows.map((c) => (
          <li key={c.id} className="border-b border-rule">
            <button type="button" onClick={() => onPick(c.id)} className="flex min-h-12 w-full items-center gap-3 py-1 text-left">
              <ShapeView id={c.id} className="size-9 shrink-0" label="" />
              <span className="min-w-0 flex-1 truncate font-medium">{c.name}</span>
              <span className="text-sm">
                <Level level={(countries[c.id]?.level ?? 0) as LevelNumber} />
              </span>
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}
