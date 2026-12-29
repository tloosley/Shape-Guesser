import { useId, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { resolveAnswer, suggest, type Suggestion } from '../game/answers.ts';
import { country } from '../game/countries.ts';
import { useMedia } from '../state/environment.ts';
import { announce } from './announce.tsx';

/** Text answer with autocomplete. Suggestions are a single row, so the shape is never covered. */
export function AnswerBox({
  guessed,
  autocomplete,
  onGuess,
}: {
  guessed: readonly string[];
  autocomplete: boolean;
  onGuess: (id: string) => void;
}) {
  const [text, setText] = useState('');
  const [active, setActive] = useState(-1);
  const [note, setNote] = useState('');
  /** Offered when the text fits several countries, such as "Congo". */
  const [offered, setOffered] = useState<string[]>([]);
  const input = useRef<HTMLInputElement>(null);
  const listId = useId();
  // Opening a phone keyboard uninvited is rude; a desktop caret is not.
  const mouse = useMedia('(pointer: fine)');
  const suggestions: Suggestion[] = offered.length
    ? offered.filter((id) => !guessed.includes(id)).map((id) => ({ id, name: country(id).name }))
    : autocomplete && !note
      ? suggest(text, guessed)
      : [];

  const say = (message: string) => {
    setNote(message);
    announce(message);
  };

  const submit = (id: string, corrected = false) => {
    if (guessed.includes(id)) {
      say(`You have already guessed ${country(id).name}`);
      return;
    }
    setText('');
    setActive(-1);
    setOffered([]);
    setNote(corrected ? `Read as ${country(id).name}` : '');
    input.current?.focus();
    onGuess(id);
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    const chosen = suggestions[active];
    if (chosen) return submit(chosen.id);
    if (!text.trim()) return;
    const result = resolveAnswer(text);
    if (result.kind === 'match') return submit(result.id, result.corrected);
    if (result.kind === 'ambiguous') {
      setOffered(result.ids);
      setNote('Which one?');
      return announce(`Which one: ${result.ids.map((id) => country(id).name).join(' or ')}?`);
    }
    say('Not a country I recognise');
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Escape') {
      setText('');
      setActive(-1);
      return;
    }
    if (!suggestions.length) return;
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    setActive((current) => {
      const next = current + step;
      return next < -1 ? suggestions.length - 1 : next >= suggestions.length ? -1 : next;
    });
  };

  const option = (s: Suggestion, index: number) => (
    <li
      key={s.id}
      id={`${listId}-${index}`}
      role="option"
      aria-selected={index === active}
      // Keep the keyboard open: do not let the tap take focus from the input.
      onPointerDown={(event) => event.preventDefault()}
      onClick={() => submit(s.id)}
      ref={(node) => {
        if (index === active) node?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
      }}
      className={`flex min-h-11 shrink-0 cursor-pointer items-center rounded border-2 px-3 font-medium whitespace-nowrap ${index === active ? 'border-ink bg-ink text-paper' : 'border-edge bg-card'}`}
    >
      {s.name}
      {s.via && <span className="ml-1.5 text-sm opacity-80">({s.via})</span>}
    </li>
  );

  return (
    <form onSubmit={onSubmit} className="shrink-0" autoComplete="off">
      {/* The row keeps its height whether or not it has anything in it, so nothing jumps. */}
      <div className="flex h-12 items-center short:h-11">
        {note && (
          <p className="animate-rise shrink-0 truncate pr-2 font-medium" data-testid="answer-note">
            {note}
          </p>
        )}
        {suggestions.length > 0 && (
          <ul
            id={listId}
            role="listbox"
            aria-label="Matching countries"
            className="flex list-none gap-2 overflow-x-auto p-1 short:py-0 [scrollbar-width:none]"
          >
            {suggestions.map(option)}
          </ul>
        )}
      </div>
      <div className="flex gap-2">
        <input
          ref={input}
          type="text"
          role="combobox"
          aria-label="Name the country"
          aria-expanded={suggestions.length > 0}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={active >= 0 && suggestions[active] ? `${listId}-${active}` : undefined}
          placeholder="Name the country"
          value={text}
          onChange={(event) => {
            setText(event.target.value);
            setActive(-1);
            setOffered([]);
            setNote('');
          }}
          onKeyDown={onKeyDown}
          autoFocus={mouse}
          autoCapitalize="words"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="go"
          maxLength={60}
          className="h-12 min-w-0 flex-1 rounded border-2 border-edge bg-card px-3 text-lg text-ink placeholder:text-muted focus:border-ink"
        />
        <button type="submit" className="h-12 rounded bg-coral px-5 font-semibold text-on-coral active:translate-y-px">
          Guess
        </button>
      </div>
    </form>
  );
}
