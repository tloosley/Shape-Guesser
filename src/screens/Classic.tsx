import { useState } from 'react';
import { country } from '../game/countries.ts';
import { createRng } from '../game/rng.ts';
import { roundScore, type Round } from '../game/round.ts';
import { CLASSIC_ROUNDS, pickCountries, type ContinentChoice } from '../game/rounds.ts';
import { classicScore, TIER_MULTIPLIER } from '../game/score.ts';
import { currentRound, isFinished, newSeries, nextRound, playRound, totalScore, type Series } from '../game/series.ts';
import { CONTINENTS, TIERS, type Tier } from '../game/types.ts';
import { newSeed } from '../state/seed.ts';
import { Button, ButtonLink, Options } from '../ui/controls.tsx';
import { RoundPlayer } from '../ui/RoundPlayer.tsx';
import { Screen } from '../ui/Screen.tsx';
import { SeriesSummary } from '../ui/SeriesSummary.tsx';

const LEVEL_NOTES: Record<Tier, string> = {
  Easy: 'Four choices',
  Medium: 'Type it, ×1.25',
  Hard: 'Type it, ×1.5',
  Expert: 'No autocomplete, ×2',
};

export default function Classic() {
  const [tier, setTier] = useState<Tier>('Easy');
  const [continent, setContinent] = useState<ContinentChoice>('World');
  const [game, setGame] = useState<Series>();

  const start = () => {
    const rng = createRng(newSeed());
    setGame(newSeries(pickCountries(CLASSIC_ROUNDS, tier, continent, rng), tier === 'Easy', rng));
  };

  if (!game) {
    return (
      <Screen title="Classic">
        <p className="mt-0 mb-5">Ten countries, six guesses each. Fewer guesses and hints score more.</p>
        <div className="space-y-5">
          <Button className="min-h-13 w-full text-lg" onClick={start}>
            Start
          </Button>
          <Options
            legend="Level"
            value={tier}
            onChange={setTier}
            options={TIERS.map((value) => ({ value, label: value, note: LEVEL_NOTES[value] }))}
          />
          <Options
            legend="Where"
            value={continent}
            onChange={setContinent}
            options={(['World', ...CONTINENTS] as const).map((value) => ({ value, label: value }))}
          />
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

  const round = currentRound(game)!;
  const score = (r: Round) => classicScore(roundScore(r), country(r.answer).tier);
  const last = game.index === game.rounds.length - 1;
  return (
    <Screen
      title={`Round ${game.index + 1} of ${game.rounds.length}`}
      fixed
      wide
      aside={<p className="font-semibold tabular-nums">{totalScore(game)} points</p>}
    >
      <RoundPlayer
        key={game.index}
        round={round}
        onChange={(r) => setGame(playRound(game, r, score))}
        autocomplete={tier !== 'Expert'}
        result={
          <p className="shrink-0 text-right">
            <span className="font-display text-3xl">{game.scores[game.index] ?? 0}</span>
            <span className="block text-sm text-muted">
              {round.status === 'won' ? `${country(round.answer).tier} ×${TIER_MULTIPLIER[country(round.answer).tier]}` : 'points'}
            </span>
          </p>
        }
        next={<Button onClick={() => setGame(nextRound(game))}>{last ? 'See your score' : 'Next country'}</Button>}
      />
    </Screen>
  );
}
