import { Link } from 'react-router';
import { formatPuzzleDate } from '../game/daily.ts';
import { useSave } from '../state/store.ts';
import { useToday } from '../state/today.ts';
import { Screen } from '../ui/Screen.tsx';

export default function Archive() {
  const today = useToday();
  const { daily } = useSave();
  return (
    <Screen title="Daily archive">
      <p className="mb-4">Play any day you missed. The archive does not change your streak.</p>
      <ol className="list-none divide-y divide-rule border-y border-rule p-0" reversed>
        {Array.from({ length: today }, (_, i) => today - i).map((puzzle) => {
          const entry = daily[puzzle];
          const state = !entry
            ? 'Play'
            : entry.status === 'won'
              ? `Found in ${entry.guesses.length}`
              : entry.status === 'lost'
                ? 'Missed'
                : 'Carry on';
          return (
            <li key={puzzle}>
              <Link to={`/daily/${puzzle}`} className="flex min-h-12 items-center gap-3 text-ink no-underline">
                <span className="w-12 font-display text-lg">{puzzle}</span>
                <span className="flex-1">
                  {puzzle === today ? 'Today' : formatPuzzleDate(puzzle)}
                </span>
                <span className={!entry || entry.status === 'playing' ? 'font-semibold underline underline-offset-4' : 'text-muted'}>
                  {state}
                </span>
              </Link>
            </li>
          );
        })}
      </ol>
    </Screen>
  );
}
