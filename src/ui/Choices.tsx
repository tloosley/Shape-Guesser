import { useEffect } from 'react';
import { country } from '../game/countries.ts';
import { CrossIcon, TickIcon } from './icons.tsx';

/** Four buttons. Keys 1 to 4 work too. */
export function Choices({
  ids,
  guessed,
  answer,
  disabled = false,
  onGuess,
}: {
  ids: readonly string[];
  guessed: readonly string[];
  /** Set once the round is over, to mark the right one. */
  answer?: string;
  disabled?: boolean;
  onGuess: (id: string) => void;
}) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const id = ids[Number(event.key) - 1];
      if (id && !disabled && !guessed.includes(id)) onGuess(id);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });
  return (
    <div className="grid grid-cols-2 gap-2" role="group" aria-label="Which country is it?">
      {ids.map((id) => {
        const right = id === answer;
        const wrong = !right && guessed.includes(id);
        return (
          <button
            key={id}
            type="button"
            disabled={disabled || wrong}
            onClick={() => onGuess(id)}
            className={`flex min-h-14 items-center justify-center gap-1.5 rounded border-2 px-2 py-1 leading-tight font-semibold text-balance ${right ? 'border-ink bg-coral text-on-coral' : wrong ? 'border-edge text-muted line-through' : 'border-ink bg-card active:translate-y-px'}`}
          >
            {right && <TickIcon size={18} />}
            {wrong && <CrossIcon size={18} />}
            <span>{country(id).name}</span>
            {right && <span className="sr-only">(right answer)</span>}
            {wrong && <span className="sr-only">(wrong)</span>}
          </button>
        );
      })}
    </div>
  );
}
