import type { ContinentChoice } from '../game/rounds.ts';
import { CONTINENTS, TIERS, type Tier } from '../game/types.ts';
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
