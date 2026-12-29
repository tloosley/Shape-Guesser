import { useEffect, useRef, useState } from 'react';
import { country } from '../game/countries.ts';
import {
  answerTimeAttack, currentChoices, currentTarget, startTimeAttack, timeAttackScore, timeLeft, type TimeAttack as Game,
} from '../game/time-attack.ts';
import { recordGame, recordResult } from '../state/record.ts';
import { newSeed } from '../state/seed.ts';
import { getSave, useSave } from '../state/store.ts';
import { announce } from '../ui/announce.tsx';
import { Choices } from '../ui/Choices.tsx';
import { Button, ButtonLink } from '../ui/controls.tsx';
import { react } from '../ui/feedback.ts';
import { Frame } from '../ui/Frame.tsx';
import { Screen } from '../ui/Screen.tsx';
import { ShapeView } from '../ui/ShapeView.tsx';

/** How long the marked answer stays up before the next shape. */
const PAUSE_RIGHT = 280;
const PAUSE_WRONG = 900;

export default function TimeAttack() {
  const best = useSave().modes.timeAttack?.best;
  const [seed, setSeed] = useState<string>();
  const [result, setResult] = useState<{ game: Game; before: number }>();

  if (result) {
    const score = timeAttackScore(result.game);
    const missed = [...new Map(result.game.answers.filter((a) => a.id !== a.guess).map((a) => [a.id, a])).values()];
    return (
      <Screen title="Time’s up">
        <p data-testid="total">
          <span className="font-display text-6xl">{score}</span> {score === 1 ? 'country' : 'countries'}
        </p>
        <p className="mt-1">{score > result.before ? 'A new best!' : `Your best is ${result.before}.`}</p>
        <div className="mt-5 flex gap-2 *:flex-1">
          <Button
            onClick={() => {
              setResult(undefined);
              setSeed(newSeed());
            }}
          >
            Play again
          </Button>
          <ButtonLink to="/" variant="secondary">
            Home
          </ButtonLink>
        </div>
        {missed.length > 0 && (
          <>
            <h2 className="mt-6 mb-2 text-xl">Worth another look</h2>
            <ul className="list-none divide-y divide-rule border-y border-rule p-0">
              {missed.map(({ id, guess }) => (
                <li key={id} className="flex min-h-12 items-center gap-3 py-1">
                  <ShapeView id={id} className="size-10 shrink-0" label="" />
                  <span className="font-medium">{country(id).name}</span>
                  <span className="ml-auto text-sm text-muted">not {country(guess).name}</span>
                </li>
              ))}
            </ul>
          </>
        )}
      </Screen>
    );
  }

  if (!seed) {
    return (
      <Screen title="Time Attack">
        <p className="mb-4">
          Name as many as you can in 60 seconds. A right answer adds 2 seconds, a wrong one takes 3.
          {best !== undefined && ` Your best is ${best}.`}
        </p>
        <Button className="min-h-14 w-full text-lg" onClick={() => setSeed(newSeed())}>
          Start the clock
        </Button>
      </Screen>
    );
  }

  return (
    <Clock
      key={seed}
      seed={seed}
      onEnd={(game) => {
        const before = getSave().modes.timeAttack?.best ?? 0;
        recordGame('timeAttack', timeAttackScore(game));
        announce(`Time’s up. ${timeAttackScore(game)} right.`);
        setSeed(undefined);
        setResult({ game, before });
      }}
    />
  );
}

function Clock({ seed, onEnd }: { seed: string; onEnd: (game: Game) => void }) {
  const [game, setGame] = useState(() => startTimeAttack(seed, Date.now()));
  const [now, setNow] = useState(() => Date.now());
  /** The answer just given, while it is still being shown. */
  const [marked, setMarked] = useState<{ id: string; guess: string; choices: string[] }>();
  const left = timeLeft(game, now);
  const ended = useRef(false);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 100);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    if (!marked) return;
    const timer = setTimeout(() => setMarked(undefined), marked.id === marked.guess ? PAUSE_RIGHT : PAUSE_WRONG);
    return () => clearTimeout(timer);
  }, [marked]);
  useEffect(() => {
    if (left > 0 || ended.current) return;
    ended.current = true;
    onEnd(game);
  });

  const target = marked?.id ?? currentTarget(game);
  const choices = marked?.choices ?? currentChoices(game);
  const onGuess = (guess: string) => {
    if (marked) return;
    const time = Date.now();
    const after = answerTimeAttack(game, guess, time);
    if (after === game) return;
    const right = guess === target;
    setMarked({ id: target, guess, choices });
    setGame(after);
    setNow(time);
    recordResult(target, right ? 'right' : 'wrong', right ? [] : [guess]);
    react(right ? 'right' : 'wrong');
    announce(right ? 'Right' : `Wrong. ${country(target).name}.`);
  };

  const seconds = Math.ceil(left / 1000);
  const wrong = marked !== undefined && marked.id !== marked.guess;
  return (
    <Screen
      title="Time Attack"
      fixed
      wide
      aside={<p className="font-semibold tabular-nums">{timeAttackScore(game)} right</p>}
    >
      <div className="mx-auto flex min-h-0 w-full max-w-xl flex-1 flex-col gap-2">
        <div className="flex items-center gap-3" role="timer" aria-label={`${seconds} seconds left`}>
          <span className="w-12 font-display text-3xl tabular-nums" data-testid="seconds">
            {seconds}
          </span>
          <span className="h-3 flex-1 bg-land">
            <span className="block h-full bg-ink" style={{ width: `${Math.min(100, left / 600)}%` }} />
          </span>
          <span className="w-10 text-right font-semibold" aria-hidden="true">
            {marked && (wrong ? '−3 s' : '+2 s')}
          </span>
        </div>
        <Frame className="min-h-24 flex-1">
          <div className={`size-full p-1.5 ${wrong ? 'animate-shake' : ''}`}>
            <ShapeView id={target} className="size-full" fill={marked && !wrong ? 'var(--coral)' : undefined} />
          </div>
        </Frame>
        <Choices
          ids={choices}
          guessed={marked ? [marked.guess] : []}
          answer={marked?.id}
          disabled={marked !== undefined}
          onGuess={onGuess}
        />
      </div>
    </Screen>
  );
}
