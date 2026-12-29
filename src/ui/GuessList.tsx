import { country } from '../game/countries.ts';
import { feedback, formatDistance, type Feedback, type Units } from '../game/geo.ts';
import { useSave } from '../state/store.ts';
import { Arrow } from './icons.tsx';

export function feedbackText(f: Feedback, units: Units): string {
  const border = f.border ? ', shares a border' : '';
  return `${country(f.guess).name}: ${formatDistance(f.km, units)} ${f.compass}, ${f.closeness}% close${border}`;
}

const ABBREVIATION = { north: 'N', 'north-east': 'NE', east: 'E', 'south-east': 'SE', south: 'S', 'south-west': 'SW', west: 'W', 'north-west': 'NW' };

export function GuessList({ guesses, answer }: { guesses: readonly string[]; answer: string }) {
  const { units } = useSave().settings;
  if (!guesses.length) return null;
  return (
    <ol className="shrink-0 list-none space-y-1 p-0 short:space-y-0.5" aria-label="Your wrong guesses" data-testid="guesses">
      {guesses.map((id) => {
        const f = feedback(id, answer);
        return (
          <li key={id} className="animate-rise">
            <span className="sr-only">{feedbackText(f, units)}</span>
            <span aria-hidden="true" className="relative flex h-7 short:h-6 items-center gap-2 overflow-hidden rounded-sm bg-card px-2 text-[0.94rem]">
              <span className="absolute inset-y-0 left-0 bg-land" style={{ width: `${f.closeness}%` }} />
              <span className="relative min-w-0 flex-1 truncate font-medium">{country(id).name}</span>
              {f.border && (
                <span className="relative shrink-0 rounded-sm bg-ink px-1.5 text-xs/5 font-semibold text-paper">
                  Shares a border
                </span>
              )}
              <span className="relative shrink-0 tabular-nums">
                {formatDistance(f.km, units).replace(' miles', ' mi')} {ABBREVIATION[f.compass]}
              </span>
              <span className="relative"><Arrow degrees={f.bearing} /></span>
              <span className="relative w-10 shrink-0 text-right font-semibold tabular-nums">{f.closeness}%</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
