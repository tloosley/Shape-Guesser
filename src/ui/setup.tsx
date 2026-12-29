import type { ContinentChoice } from '../game/rounds.ts';
import { CONTINENTS, TIERS, type Tier } from '../game/types.ts';
import { TWISTS } from '../game/twists.ts';
import { Options } from './controls.tsx';

const NOTES: Record<Tier, string> = {
  Easy: 'Four choices',
  Medium: 'Type the name',
  Hard: 'Type the name',
  Expert: 'No autocomplete',
};

export function LevelOptions({
  value,
  onChange,
  notes = NOTES,
}: {
  value: Tier;
  onChange: (tier: Tier) => void;
  notes?: Record<Tier, string>;
}) {
  return (
    <Options
      legend="Level"
      value={value}
      onChange={onChange}
      options={TIERS.map((tier) => ({ value: tier, label: tier, note: notes[tier] }))}
    />
  );
}

export function PlaceOptions({ value, onChange }: { value: ContinentChoice; onChange: (place: ContinentChoice) => void }) {
  return (
    <Options
      legend="Where"
      value={value}
      onChange={onChange}
      options={(['World', ...CONTINENTS] as const).map((place) => ({ value: place, label: place }))}
    />
  );
}

/** "none" or the ID of a twist. */
export function TwistOptions({ value, onChange, bonus }: { value: string; onChange: (id: string) => void; bonus: boolean }) {
  return (
    <Options
      legend="Twist"
      value={value}
      onChange={onChange}
      columns="sm:grid-cols-2"
      options={[
        { value: 'none', label: 'None', note: 'Just the outline' },
        ...TWISTS.map((t) => ({ value: t.id, label: t.name, note: bonus ? `${t.about} (${t.bonusLabel})` : t.about })),
      ]}
    />
  );
}
