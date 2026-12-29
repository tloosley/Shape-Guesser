import { useState } from 'react';
import { country } from '../game/countries.ts';
import { createRng } from '../game/rng.ts';
import { roundScore } from '../game/round.ts';
import { CLASSIC_ROUNDS, pickCountries, type ContinentChoice } from '../game/rounds.ts';
import { classicScore, TIER_MULTIPLIER } from '../game/score.ts';
import { isFinished, newSeries, totalScore, type Series } from '../game/series.ts';
import { twistById } from '../game/twists.ts';
import type { Tier } from '../game/types.ts';
import { recordGame } from '../state/record.ts';
import { newSeed } from '../state/seed.ts';
import { useSave } from '../state/store.ts';
import { Button, ButtonLink } from '../ui/controls.tsx';
import { Screen } from '../ui/Screen.tsx';
import { SeriesGame } from '../ui/SeriesGame.tsx';
import { SeriesSummary } from '../ui/SeriesSummary.tsx';
import { LevelOptions, PlaceOptions, TwistOptions } from '../ui/setup.tsx';

const LEVEL_NOTES: Record<Tier, string> = {
  Easy: 'Four choices',
  Medium: 'Type it, ×1.25',
  Hard: 'Type it, ×1.5',
  Expert: 'No autocomplete, ×2',
};

export default function Classic() {
  const best = useSave().modes.classic?.best;
  const [tier, setTier] = useState<Tier>('Easy');
  const [continent, setContinent] = useState<ContinentChoice>('World');
  const [twistId, setTwist] = useState('none');
  const [seed, setSeed] = useState('');
  const [game, setGame] = useState<Series>();
  const twist = twistById(twistId);

  const start = () => {
    const fresh = newSeed();
    const rng = createRng(fresh);
    setSeed(fresh);
    const answers = pickCountries(CLASSIC_ROUNDS, tier, continent, rng, twist?.suits);
    setGame(newSeries(answers, tier === 'Easy' || twistId === 'impostor', rng));
  };

  if (!game) {
    return (
      <Screen title="Classic">
        <p className="mb-4">
          Ten countries, up to six guesses each. Fewer guesses and hints score more.
          {best !== undefined && ` Your best is ${best.toLocaleString('en-GB')}.`}
        </p>
        <div className="space-y-5">
          <Button className="min-h-14 w-full text-lg" onClick={start}>
            Start
          </Button>
          <LevelOptions value={tier} onChange={setTier} notes={LEVEL_NOTES} />
          <TwistOptions value={twistId} onChange={setTwist} bonus />
          <PlaceOptions value={continent} onChange={setContinent} />
        </div>
      </Screen>
    );
  }

  if (isFinished(game)) {
    return (
      <Screen title="Classic: finished">
        <SeriesSummary series={game} />
        <div className="mt-6 flex flex-wrap gap-2 *:flex-1">
          <Button onClick={start}>Play again</Button>
          <Button variant="secondary" onClick={() => setGame(undefined)}>
            Change settings
          </Button>
          <ButtonLink to="/" variant="secondary">
            Home
          </ButtonLink>
        </div>
      </Screen>
    );
  }

  return (
    <SeriesGame
      series={game}
      onChange={(after) => {
        if (isFinished(after)) recordGame('classic', totalScore(after), { kind: 'classic', series: after, tier });
        setGame(after);
      }}
      score={(round) => classicScore(roundScore(round), country(round.answer).tier, twist?.bonus(round.elapsedMs ?? 0))}
      {...(twist ? { twist: twist.id, seed } : {})}
      autocomplete={tier !== 'Expert'}
      scoreNote={(round) => {
        const level = country(round.answer).tier;
        if (round.status !== 'won') return 'points';
        const bonus = twist ? Math.round((twist.bonus(round.elapsedMs ?? 0) - 1) * 100) : 0;
        return `${level} ×${TIER_MULTIPLIER[level]}${bonus ? `, ${twist!.name} +${bonus}%` : ''}`;
      }}
    />
  );
}
