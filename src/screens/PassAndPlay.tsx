import { useState } from 'react';
import { createRng } from '../game/rng.ts';
import { roundScore } from '../game/round.ts';
import { pickCountries } from '../game/rounds.ts';
import { isFinished, newSeries, type Series } from '../game/series.ts';
import type { Tier } from '../game/types.ts';
import { newSeed } from '../state/seed.ts';
import { Button, ButtonLink, Options } from '../ui/controls.tsx';
import { Screen } from '../ui/Screen.tsx';
import { SeriesGame } from '../ui/SeriesGame.tsx';
import { LevelOptions } from '../ui/setup.tsx';

const COUNTS = ['2', '3', '4'] as const;
const LENGTHS = ['3', '5'] as const;

/** Players take turns in order, so the player for a round follows from its number. */
const playerScore = (game: Series, player: number, players: number) =>
  game.scores.reduce((sum, score, i) => (i % players === player ? sum + score : sum), 0);

export default function PassAndPlay() {
  const [count, setCount] = useState<(typeof COUNTS)[number]>('2');
  const [length, setLength] = useState<(typeof LENGTHS)[number]>('3');
  const [names, setNames] = useState(['', '', '', '']);
  const [tier, setTier] = useState<Tier>('Easy');
  const [game, setGame] = useState<Series>();
  /** The turn that has been handed over; until it matches, the phone is being passed. */
  const [ready, setReady] = useState(-1);

  const players = Number(count);
  const name = (i: number) => names[i]?.trim() || `Player ${i + 1}`;
  const start = () => {
    const rng = createRng(newSeed());
    setReady(-1);
    setGame(newSeries(pickCountries(players * Number(length), tier, 'World', rng), tier === 'Easy', rng));
  };

  if (!game) {
    return (
      <Screen title="Pass and Play">
        <p className="mb-4">Take turns on one phone. Everyone gets their own countries, and up to six guesses at each.</p>
        <div className="space-y-5">
          <Button className="min-h-14 w-full text-lg" onClick={start}>
            Start
          </Button>
          <Options legend="Players" value={count} onChange={setCount} columns="grid-cols-3" options={COUNTS.map((value) => ({ value, label: value }))} />
          <fieldset className="space-y-2 border-0 p-0">
            <legend className="mb-2 font-semibold">Names, if you like</legend>
            {Array.from({ length: players }, (_, i) => (
              <input
                key={i}
                type="text"
                aria-label={`Name of player ${i + 1}`}
                placeholder={`Player ${i + 1}`}
                value={names[i]}
                maxLength={16}
                autoComplete="off"
                onChange={(event) => setNames(names.map((n, j) => (j === i ? event.target.value : n)))}
                className="h-11 w-full rounded border-2 border-edge bg-card px-3 text-ink placeholder:text-muted"
              />
            ))}
          </fieldset>
          <Options legend="Countries each" value={length} onChange={setLength} options={LENGTHS.map((value) => ({ value, label: value }))} />
          <LevelOptions value={tier} onChange={setTier} />
        </div>
      </Screen>
    );
  }

  if (isFinished(game)) {
    const table = Array.from({ length: players }, (_, i) => ({ name: name(i), score: playerScore(game, i, players), i }))
      .sort((a, b) => b.score - a.score);
    const winners = table.filter((p) => p.score === table[0]!.score);
    return (
      <Screen title="Pass and Play: finished">
        <h2 className="mb-4 text-3xl" data-testid="winner">
          {winners.length > 1 ? `${winners.map((p) => p.name).join(' and ')} draw` : `${winners[0]!.name} wins`}
        </h2>
        <ol className="mb-6 list-none divide-y divide-rule border-y border-rule p-0">
          {table.map((p) => (
            <li key={p.i} className="flex min-h-14 items-center gap-3">
              <span className="w-8 font-display text-xl">{1 + table.filter((q) => q.score > p.score).length}</span>
              <span className="min-w-0 flex-1 truncate font-medium">{p.name}</span>
              <span className="font-display text-2xl">{p.score}</span>
            </li>
          ))}
        </ol>
        <div className="flex gap-2 *:flex-1">
          <Button onClick={start}>Play again</Button>
          <Button variant="secondary" onClick={() => setGame(undefined)}>
            Change players
          </Button>
          <ButtonLink to="/" variant="secondary">
            Home
          </ButtonLink>
        </div>
      </Screen>
    );
  }

  const player = game.index % players;
  const turn = Math.floor(game.index / players) + 1;
  if (ready !== game.index) {
    return (
      <Screen title={`Turn ${turn} of ${length}`} onBack={() => setGame(undefined)}>
        <div className="flex min-h-[60dvh] flex-col justify-center gap-6 text-center">
          <h2 className="text-4xl break-words" data-testid="pass-to">
            Pass the phone to {name(player)}
          </h2>
          <ul className="flex list-none flex-wrap justify-center gap-x-5 p-0 text-muted">
            {Array.from({ length: players }, (_, i) => (
              <li key={i}>
                {name(i)}: {playerScore(game, i, players)}
              </li>
            ))}
          </ul>
          <Button className="min-h-14 text-lg" onClick={() => setReady(game.index)} autoFocus>
            I’m ready
          </Button>
        </div>
      </Screen>
    );
  }
  return (
    <SeriesGame
      series={game}
      onChange={setGame}
      score={roundScore}
      autocomplete={tier !== 'Expert'}
      record={false}
      heading={name(player)}
      aside={<p className="font-semibold tabular-nums">{playerScore(game, player, players)} points</p>}
    />
  );
}
