import { useMemo } from 'react';
import { country, nameInSentence } from '../game/countries.ts';
import { comparison, formatArea } from '../game/facts.ts';
import { createRng } from '../game/rng.ts';
import { useSave } from '../state/store.ts';

export function AnswerFacts({ id }: { id: string }) {
  const c = country(id);
  const { units } = useSave().settings;
  const note = useMemo(() => comparison(id, createRng(id)), [id]);
  const rows: [string, string][] = [
    [c.capitals.length > 1 ? 'Capitals' : 'Capital', c.capitals.join(', ') + (c.capitalNote ? ` (${c.capitalNote})` : '')],
    ['Area', formatArea(c.area, units)],
    ['Neighbours', c.neighbours.length ? c.neighbours.map((n) => country(n).name).sort().join(', ') : `None: ${nameInSentence(c)} has no land borders`],
  ];
  return (
    <div className="space-y-2">
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
        {rows.map(([term, detail]) => (
          <div key={term} className="contents">
            <dt className="text-muted">{term}</dt>
            <dd>{detail}</dd>
          </div>
        ))}
      </dl>
      <p className="border-l-4 border-coral pl-3">{note}</p>
    </div>
  );
}
