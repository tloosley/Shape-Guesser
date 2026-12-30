import { useEffect } from 'react';
import { Link } from 'react-router';
import { calendarDay, dailyCountry, dailyStreak, formatPuzzleDate } from '../game/daily.ts';
import { useSave, useStored } from '../state/store.ts';
import { useToday } from '../state/today.ts';
import { applyUpdate, useUpdateReady } from '../state/update.ts';
import { Button, ButtonLink } from '../ui/controls.tsx';
import { Frame } from '../ui/Frame.tsx';
import { isWaiting } from '../game/practice.ts';
import { levelCounts } from '../game/stats.ts';
import { CogIcon, InfoIcon } from '../ui/icons.tsx';
import { ShapeView } from '../ui/ShapeView.tsx';

const MODES = [
  { to: '/classic', name: 'Classic', note: 'Ten countries, your choice of level' },
  { to: '/time-attack', name: 'Time Attack', note: 'As many as you can in 60 seconds' },
  { to: '/survival', name: 'Survival', note: 'Three lives, and it gets harder' },
  { to: '/place', name: 'Put It on the Map', note: 'See a shape, tap where it belongs' },
  { to: '/practice', name: 'Practice', note: 'No score; brings back what you missed' },
  { to: '/duel', name: 'Duel', note: 'Send a friend the same ten countries' },
  { to: '/pass-and-play', name: 'Pass and Play', note: 'Two to four players, one phone' },
  { to: '/archive', name: 'Daily archive', note: 'Days you missed' },
];

function DailyCard() {
  const today = useToday();
  const { daily } = useSave();
  const entry = daily[today];
  const { current } = dailyStreak(daily, today);
  const left = entry ? 6 - entry.guesses.length : 6;
  const status =
    entry?.status === 'won'
      ? `Found in ${entry.guesses.length}. Come back tomorrow for the next one.`
      : entry?.status === 'lost'
        ? 'Not this time. There is a new one tomorrow.'
        : entry?.guesses.length
          ? `${left} ${left === 1 ? 'guess' : 'guesses'} left`
          : 'One country, six guesses, the same for everyone';
  const action = !entry ? 'Play today’s Daily' : entry.status === 'playing' ? 'Carry on' : 'See the result';
  return (
    <section aria-labelledby="daily-heading">
      <Frame className="h-[30vh] max-h-80 min-h-40 lg:h-[46vh] lg:max-h-[30rem]">
        <ShapeView id={dailyCountry(today)} className="size-full p-3" label="Outline of today’s country" />
      </Frame>
      <div className="mt-4 flex items-baseline justify-between gap-3">
        <h2 id="daily-heading" className="text-2xl">
          Daily No. {today}
        </h2>
        <p className="text-muted">{current > 0 ? `${current}-day streak` : formatPuzzleDate(today, 'short')}</p>
      </div>
      <p className="mt-0.5 mb-3">{status}</p>
      <ButtonLink to="/daily" className="min-h-14 w-full text-lg">
        {action}
      </ButtonLink>
    </section>
  );
}

export default function Home() {
  const save = useSave();
  const today = calendarDay(new Date());
  const waiting = Object.values(save.countries).filter((r) => isWaiting(r, today)).length;
  const stored = useStored();
  const updateReady = useUpdateReady();
  useEffect(() => {
    document.title = 'Shape Guesser';
  }, []);
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-xl flex-col px-4 pb-10 lg:max-w-5xl">
      <header className="flex h-14 items-center">
        <h1 className="flex-1 text-2xl">Shape Guesser</h1>
        <Link to="/about" aria-label="About" className="inline-flex size-11 items-center justify-center text-ink">
          <InfoIcon />
        </Link>
        <Link to="/settings" aria-label="Settings" className="-mr-2 inline-flex size-11 items-center justify-center text-ink">
          <CogIcon />
        </Link>
      </header>
      {!stored && (
        <p role="alert" className="mb-3 border-l-4 border-coral pl-3">
          Your progress is not being saved. Refresh the page first. If this message stays, the browser is blocking storage or is full; a private window can cause that.
        </p>
      )}
      {/* Only here, so that a refresh never interrupts a game. */}
      {updateReady && (
        <div role="status" className="mb-3 flex items-center justify-between gap-3 rounded border-2 border-ink bg-card py-1 pr-1 pl-3">
          <p>New version ready</p>
          <Button variant="secondary" className="shrink-0 whitespace-nowrap" onClick={applyUpdate}>
            Refresh to update
          </Button>
        </div>
      )}
      <main className="lg:grid lg:grid-cols-2 lg:gap-x-10">
        <DailyCard />
        <nav aria-label="Games and progress" className="mt-6 lg:mt-0">
          <div className="mb-6 grid grid-cols-2 gap-2">
            <ButtonLink to="/atlas" variant="secondary">
              Atlas <span className="font-normal">{193 - levelCounts(save)[0]!}/193</span>
            </ButtonLink>
            <ButtonLink to="/stats" variant="secondary">
              Stats
            </ButtonLink>
          </div>
          <ul className="list-none divide-y divide-rule border-y border-rule p-0">
            {MODES.map((mode) => (
              <li key={mode.to}>
                <Link to={mode.to} className="flex min-h-14 items-center gap-3 py-1 text-ink no-underline">
                  <span className="w-34 shrink-0 font-display text-lg leading-tight">{mode.name}</span>
                  <span className="text-[0.95rem] text-muted">
                    {mode.to === '/practice' && waiting > 0 ? `No score. ${waiting} ready to review` : mode.note}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </main>
    </div>
  );
}
