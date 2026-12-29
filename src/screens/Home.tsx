import { useEffect } from 'react';
import { Link } from 'react-router';
import { dailyCountry, dailyStreak, formatPuzzleDate } from '../game/daily.ts';
import { useSave } from '../state/store.ts';
import { useToday } from '../state/today.ts';
import { ButtonLink } from '../ui/controls.tsx';
import { Frame } from '../ui/Frame.tsx';
import { CogIcon, InfoIcon } from '../ui/icons.tsx';
import { ShapeView } from '../ui/ShapeView.tsx';

const MODES = [{ to: '/classic', name: 'Classic', note: 'Ten countries, your choice of level' }];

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
      <Frame className="h-[34vh] max-h-80 min-h-44">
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
  useEffect(() => {
    document.title = 'Shape Guesser';
  }, []);
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-xl flex-col px-4 pb-10">
      <header className="flex h-14 items-center">
        <h1 className="flex-1 text-2xl">Shape Guesser</h1>
        <Link to="/about" aria-label="About" className="inline-flex size-11 items-center justify-center text-ink">
          <InfoIcon />
        </Link>
        <Link to="/settings" aria-label="Settings" className="-mr-2 inline-flex size-11 items-center justify-center text-ink">
          <CogIcon />
        </Link>
      </header>
      <main>
        <DailyCard />
        <nav aria-label="Other games" className="mt-6">
          <ul className="list-none divide-y divide-rule border-y border-rule p-0">
            {[...MODES, { to: '/archive', name: 'Daily archive', note: 'Days you missed' }].map((mode) => (
              <li key={mode.to}>
                <Link to={mode.to} className="flex min-h-14 items-center gap-3 py-1 text-ink no-underline">
                  <span className="w-34 shrink-0 font-display text-lg leading-tight">{mode.name}</span>
                  <span className="text-[0.95rem] text-muted">{mode.note}</span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </main>
    </div>
  );
}
