import type { ReactNode } from 'react';
import { ACHIEVEMENTS } from '../game/achievements.ts';
import { country } from '../game/countries.ts';
import { dailyStreak } from '../game/daily.ts';
import type { Mode } from '../game/progress.ts';
import { accuracy, accuracyByContinent, gamesPlayed, guessDistribution, mostConfused, mostMissed, percent } from '../game/stats.ts';
import { useSave } from '../state/store.ts';
import { useToday } from '../state/today.ts';
import { ButtonLink } from '../ui/controls.tsx';
import { TickIcon } from '../ui/icons.tsx';
import { Screen } from '../ui/Screen.tsx';

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="break-inside-avoid pt-6">
    <h2 className="mb-2 text-xl">{title}</h2>
    {children}
  </section>
);

/** One measure, so one colour, with every value written beside its bar. */
function Bars({ rows }: { rows: { label: string; value: number; text: string; note?: string }[] }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <table className="w-full border-separate border-spacing-y-0.5">
      <tbody>
        {rows.map((r) => (
          <tr key={r.label} title={r.note}>
            <th scope="row" className="w-px pr-3 text-left font-normal whitespace-nowrap">
              {r.label}
            </th>
            <td className="py-0.5">
              <span className="flex items-center gap-2">
                <span className="flex-1">
                  <span className="block h-4 min-w-0.5 rounded-r bg-ink" style={{ width: `${(100 * r.value) / max}%` }} />
                </span>
                <span className="w-24 text-right tabular-nums">{r.text}</span>
              </span>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

const BESTS: { mode: Mode; name: string; unit: string }[] = [
  { mode: 'classic', name: 'Classic', unit: 'points' },
  { mode: 'timeAttack', name: 'Time Attack', unit: 'countries' },
  { mode: 'survival', name: 'Survival', unit: 'countries' },
  { mode: 'place', name: 'Put It on the Map', unit: 'points' },
  { mode: 'duel', name: 'Duel', unit: 'points' },
];

export default function Stats() {
  const save = useSave();
  const today = useToday();
  const streak = dailyStreak(save.daily, today);
  const spread = guessDistribution(save.daily);
  const dailies = spread.lost + spread.won.reduce((a, b) => a + b, 0);
  const missed = mostMissed(save, 5);
  const confused = mostConfused(save, 5);
  const overall = percent(accuracy(save));
  const earned = ACHIEVEMENTS.filter((a) => save.achievements[a.id] !== undefined).length;

  const tiles = [
    { label: 'games played', value: gamesPlayed(save, save.daily) },
    { label: 'accuracy', value: overall === undefined ? '–' : `${overall}%` },
    { label: 'day streak', value: streak.current },
    { label: 'best streak', value: streak.best },
  ];
  return (
    <Screen title="Stats" wide>
      <dl className="grid grid-cols-2 gap-px border border-rule bg-rule sm:grid-cols-4" data-testid="tiles">
        {tiles.map((t) => (
          <div key={t.label} className="flex flex-col-reverse bg-card px-4 py-3">
            <dt className="text-muted">{t.label}</dt>
            <dd className="font-display text-4xl">{t.value}</dd>
          </div>
        ))}
      </dl>

      <div className="gap-10 md:columns-2">
        <Section title="Daily guesses">
          {dailies ? (
            <Bars
              rows={[
                ...spread.won.map((n, i) => ({ label: String(i + 1), value: n, text: String(n), note: `Solved in ${i + 1}: ${n}` })),
                { label: 'Missed', value: spread.lost, text: String(spread.lost), note: `Not solved: ${spread.lost}` },
              ]}
            />
          ) : (
            <p className="text-muted">Finish a Daily to start this chart.</p>
          )}
        </Section>

        <Section title="Accuracy by continent">
          {overall === undefined ? (
            <p className="text-muted">Name a few countries to start this chart.</p>
          ) : (
            <Bars
              rows={accuracyByContinent(save).map(({ continent, value }) => ({
                label: continent,
                value: percent(value) ?? 0,
                text: value.total ? `${percent(value)}% of ${value.total}` : 'none yet',
                note: `${continent}: ${value.right} right of ${value.total}`,
              }))}
            />
          )}
        </Section>

        <Section title="Best scores">
          <dl className="divide-y divide-rule border-y border-rule">
            {BESTS.map(({ mode, name, unit }) => {
              const record = save.modes[mode];
              return (
                <div key={mode} className="flex min-h-11 items-center justify-between">
                  <dt>{name}</dt>
                  <dd className={record ? 'font-semibold tabular-nums' : 'text-muted'}>
                    {record ? `${record.best.toLocaleString('en-GB')} ${unit}` : 'Not played'}
                  </dd>
                </div>
              );
            })}
          </dl>
        </Section>

        <Section title="Most missed">
          {missed.length ? (
            <>
              <ul className="mb-3 list-none divide-y divide-rule border-y border-rule p-0">
                {missed.map(({ id, wrong }) => (
                  <li key={id} className="flex min-h-11 items-center justify-between">
                    <span>{country(id).name}</span>
                    <span className="text-muted">
                      {wrong} {wrong === 1 ? 'time' : 'times'}
                    </span>
                  </li>
                ))}
              </ul>
              <ButtonLink to="/practice" variant="secondary">
                Practise these
              </ButtonLink>
            </>
          ) : (
            <p className="text-muted">Nothing missed so far.</p>
          )}
        </Section>

        <Section title="Often confused">
          {confused.length ? (
            <ul className="list-none divide-y divide-rule border-y border-rule p-0">
              {confused.map(({ pair, count }) => (
                <li key={pair.join()} className="flex min-h-11 items-center justify-between gap-3">
                  <span>
                    {country(pair[0]).name} and {country(pair[1]).name}
                  </span>
                  <span className="whitespace-nowrap text-muted">{count} times</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-muted">Pairs you mix up at least twice appear here.</p>
          )}
        </Section>
      </div>

      <Section title={`Achievements, ${earned} of ${ACHIEVEMENTS.length}`}>
        <ul className="grid list-none gap-px border border-rule bg-rule p-0 sm:grid-cols-2" data-testid="achievements">
          {ACHIEVEMENTS.map((a) => {
            const done = save.achievements[a.id] !== undefined;
            const [have, need] = a.progress({ save, today });
            return (
              <li key={a.id} className="flex items-center gap-3 bg-card px-3 py-2.5">
                <span
                  aria-hidden="true"
                  className={`inline-flex size-9 shrink-0 items-center justify-center rounded-full border-2 border-ink ${done ? 'bg-coral text-on-coral' : ''}`}
                >
                  {done && <TickIcon />}
                </span>
                <span className="min-w-0 flex-1 leading-snug">
                  <span className="font-display text-lg">{a.name}</span>
                  <span className="block text-[0.95rem] text-muted">{a.about}</span>
                </span>
                <span className="text-sm whitespace-nowrap text-muted tabular-nums">
                  {done ? 'Earned' : need > 1 ? `${have} of ${need}` : ''}
                </span>
              </li>
            );
          })}
        </ul>
      </Section>
    </Screen>
  );
}
