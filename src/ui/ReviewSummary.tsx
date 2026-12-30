import type { ReactNode } from 'react';
import { country } from '../game/countries.ts';
import { LEVELS } from '../game/mastery.ts';
import { improvement, type Practised } from '../game/practice.ts';
import { Level } from './Level.tsx';
import { ShapeView } from './ShapeView.tsx';

function Group({ title, items, detail }: { title: string; items: Practised[]; detail: (item: Practised) => ReactNode }) {
  if (!items.length) return null;
  return (
    <section className="mt-5">
      <h2 className="mb-1 text-xl">{title}</h2>
      <ul className="list-none divide-y divide-rule border-y border-rule p-0">
        {items.map((item) => (
          <li key={item.id} className="flex min-h-12 items-center gap-3 py-1">
            <ShapeView id={item.id} className="size-10 shrink-0" label="" />
            <span className="min-w-0 flex-1 font-medium">{country(item.id).name}</span>
            <span className="text-sm">{detail(item)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** What a practice session changed. */
export function ReviewSummary({ session }: { session: readonly Practised[] }) {
  const { up, again, steady } = improvement(session);
  const right = session.filter((p) => p.right).length;
  return (
    <div data-testid="review">
      <p>
        <span className="font-display text-6xl">{right}</span> of {session.length} named
      </p>
      <Group
        title={`${up.length} moved up`}
        items={up}
        detail={(p) => (
          <span className="flex flex-wrap items-center justify-end gap-x-2">
            <span className="text-muted">
              {LEVELS[p.from]} <span aria-hidden="true">→</span>
              <span className="sr-only">to</span>
            </span>
            <Level level={p.to} />
          </span>
        )}
      />
      <Group title={`${again.length} to look at again`} items={again} detail={() => <span className="text-muted">Back in your next practice</span>} />
      <Group title={`${steady.length} holding steady`} items={steady} detail={(p) => <Level level={p.to} />} />
    </div>
  );
}
