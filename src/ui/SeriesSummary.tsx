import { country } from '../game/countries.ts';
import { totalScore, type Series } from '../game/series.ts';
import { ShapeView } from './ShapeView.tsx';

/** Final score and each country in turn. */
export function SeriesSummary({ series }: { series: Series }) {
  const right = series.rounds.filter((r) => r.status === 'won').length;
  return (
    <>
      <p data-testid="total">
        <span className="font-display text-6xl">{totalScore(series).toLocaleString('en-GB')}</span> points
      </p>
      <p className="mt-1 mb-4">
        {right} of {series.rounds.length} named
      </p>
      <ol className="list-none divide-y divide-rule border-y border-rule p-0">
        {series.rounds.map((round, i) => (
          <li key={round.answer} className="flex min-h-12 items-center gap-3 py-1">
            <ShapeView id={round.answer} className="size-10 shrink-0" label="" />
            <span className="min-w-0 flex-1 truncate font-medium">{country(round.answer).name}</span>
            <span className="text-sm text-muted">
              {round.status === 'won'
                ? `${round.guesses.length} ${round.guesses.length === 1 ? 'guess' : 'guesses'}${round.hints ? `, ${round.hints} ${round.hints === 1 ? 'hint' : 'hints'}` : ''}`
                : 'missed'}
            </span>
            <span className="w-10 text-right font-semibold tabular-nums">{series.scores[i]}</span>
          </li>
        ))}
      </ol>
    </>
  );
}
