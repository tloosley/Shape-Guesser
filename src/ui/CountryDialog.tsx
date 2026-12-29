import { useEffect, useRef } from 'react';
import { country } from '../game/countries.ts';
import { calendarDay } from '../game/daily.ts';
import { MASTERED, MASTERY_DAYS } from '../game/mastery.ts';
import { useSave } from '../state/store.ts';
import { AnswerFacts } from './AnswerFacts.tsx';
import { Frame } from './Frame.tsx';
import { CrossIcon } from './icons.tsx';
import { Level } from './Level.tsx';
import { ShapeView } from './ShapeView.tsx';

/** One country's shape, facts and the player's record with it. */
export function CountryDialog({ id, onClose }: { id: string; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const record = useSave().countries[id];
  const c = country(id);
  useEffect(() => ref.current?.showModal(), []);
  const wait = record ? record.due - calendarDay(new Date()) : 0;
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(event) => event.target === ref.current && ref.current?.close()}
      aria-labelledby="country-name"
      className="m-auto max-h-[calc(100dvh-1.5rem)] w-[min(28rem,calc(100vw-1.5rem))] overflow-y-auto rounded border-2 border-ink bg-paper p-0 text-ink backdrop:bg-[#0009]"
    >
      <div className="space-y-3 p-4">
        <div className="flex items-start justify-between gap-2">
          <h2 id="country-name" className="text-2xl leading-tight">
            {c.name}
          </h2>
          <button type="button" onClick={() => ref.current?.close()} aria-label="Close" className="-mt-2 -mr-2 inline-flex size-11 shrink-0 items-center justify-center">
            <CrossIcon />
          </button>
        </div>
        <Frame className="h-52">
          <ShapeView id={id} className="size-full p-2" label={`Outline of ${c.name}`} />
        </Frame>
        <section aria-label="Your record" className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
          <Level level={record?.level ?? 0} />
          <span className="text-muted">
            {record ? `${record.right} right, ${record.wrong} wrong. Review ${wait <= 0 ? 'due now' : `in ${wait} ${wait === 1 ? 'day' : 'days'}`}` : 'Not played yet'}
          </span>
        </section>
        {record && record.level === MASTERED - 1 && record.days.length < MASTERY_DAYS && (
          <p className="text-muted">
            To master it, get it right without hints on {MASTERY_DAYS} different days. So far: {record.days.length}.
          </p>
        )}
        <AnswerFacts id={id} />
      </div>
    </dialog>
  );
}
