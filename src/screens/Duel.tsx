import { useState } from 'react';
import { useParams } from 'react-router';
import { decodeDuel, DUEL_MAX_SCORE, duelSeries, encodeDuel, type Duel as Challenge, type DuelSettings } from '../game/duel.ts';
import { roundScore } from '../game/round.ts';
import type { ContinentChoice } from '../game/rounds.ts';
import { isFinished, totalScore, type Series } from '../game/series.ts';
import type { Tier } from '../game/types.ts';
import { recordGame } from '../state/record.ts';
import { newSeed } from '../state/seed.ts';
import { Button, ButtonLink } from '../ui/controls.tsx';
import { Screen } from '../ui/Screen.tsx';
import { SeriesGame } from '../ui/SeriesGame.tsx';
import { SeriesSummary } from '../ui/SeriesSummary.tsx';
import { LevelOptions, PlaceOptions } from '../ui/setup.tsx';
import { ShareButton } from '../ui/ShareButton.tsx';
import { appUrl, shareString } from '../ui/share.ts';

const points = (n: number) => n.toLocaleString('en-GB');

export default function Duel() {
  const { code } = useParams();
  if (code === undefined) return <NewDuel />;
  const challenge = decodeDuel(code);
  if (!challenge) return <BadLink />;
  return <Accept key={code} challenge={challenge} />;
}

function BadLink() {
  return (
    <Screen title="Duel">
      <h2 className="text-2xl">This link does not work</h2>
      <p className="mt-2 mb-5">
        It may have been cut short or changed on the way. Ask your friend to send it again, or start a new Duel yourself.
      </p>
      <div className="flex gap-2 *:flex-1">
        <ButtonLink to="/duel">New Duel</ButtonLink>
        <ButtonLink to="/" variant="secondary">
          Home
        </ButtonLink>
      </div>
    </Screen>
  );
}

function NewDuel() {
  const [tier, setTier] = useState<Tier>('Easy');
  const [continent, setContinent] = useState<ContinentChoice>('World');
  const [seed, setSeed] = useState<string>();
  if (seed) return <Play key={seed} settings={{ tier, continent }} seed={seed} />;
  return (
    <Screen title="Duel">
      <p className="mb-4">
        Play ten countries, then send a friend the link. They get the same ten, and your score to beat.
      </p>
      <div className="space-y-5">
        <Button className="min-h-14 w-full text-lg" onClick={() => setSeed(newSeed())}>
          Play first
        </Button>
        <LevelOptions value={tier} onChange={setTier} />
        <PlaceOptions value={continent} onChange={setContinent} />
      </div>
    </Screen>
  );
}

function Accept({ challenge }: { challenge: Challenge }) {
  const [playing, setPlaying] = useState(false);
  if (playing) return <Play settings={challenge} seed={challenge.seed} toBeat={challenge.score} />;
  return (
    <Screen title="Duel">
      <p>You have been challenged. The score to beat is</p>
      <p className="mt-1" data-testid="to-beat">
        <span className="font-display text-6xl">{points(challenge.score)}</span> of {points(DUEL_MAX_SCORE)}
      </p>
      <p className="mt-1 text-muted">Score set by your friend</p>
      <p className="mt-4 mb-5">
        Ten countries, level {challenge.tier}, {challenge.continent === 'World' ? 'from anywhere in the world' : `all in ${challenge.continent}`}.
        You both get the same ones.
      </p>
      <Button className="min-h-14 w-full text-lg" onClick={() => setPlaying(true)}>
        Accept
      </Button>
    </Screen>
  );
}

function Play({ settings, seed, toBeat }: { settings: DuelSettings; seed: string; toBeat?: number }) {
  const [game, setGame] = useState<Series>(() => duelSeries({ ...settings, seed }));

  if (!isFinished(game)) {
    return (
      <SeriesGame
        series={game}
        onChange={(after) => {
          if (isFinished(after)) recordGame('duel', totalScore(after), toBeat === undefined ? undefined : { kind: 'duel', score: totalScore(after), toBeat });
          setGame(after);
        }}
        score={roundScore}
        autocomplete={settings.tier !== 'Expert'}
      />
    );
  }

  const score = totalScore(game);
  const link = `${appUrl()}#/duel/${encodeDuel({ seed, tier: settings.tier, continent: settings.continent, score })}`;
  const text = `I scored ${points(score)} on these ten shapes. Your turn:\n${link}`;
  return (
    <Screen title="Duel: finished">
      {toBeat !== undefined && (
        <div className="mb-4 border-l-4 border-coral pl-3" data-testid="verdict">
          <h2 className="text-2xl">
            {score > toBeat ? 'You win' : score === toBeat ? 'A draw' : 'Your friend wins'}
          </h2>
          <p>
            {points(toBeat)} to beat. <span className="text-muted">Score set by your friend.</span>
          </p>
        </div>
      )}
      <div className="mb-5 flex gap-2 *:flex-1">
        <ShareButton label={toBeat === undefined ? 'Send to a friend' : 'Send your score back'} action={() => shareString(text)} />
        <ButtonLink to="/" variant="secondary">
          Home
        </ButtonLink>
      </div>
      <SeriesSummary series={game} />
    </Screen>
  );
}
