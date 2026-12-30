import { useEffect, useRef, useState, type ReactNode } from 'react';
import { country, nameInSentence } from '../game/countries.ts';
import { describeShape, hint, HINT_COUNT, HINT_LABELS } from '../game/facts.ts';
import { feedback } from '../game/geo.ts';
import { giveUp, guess, takeHint, wrongGuesses, type Round } from '../game/round.ts';
import { twistById } from '../game/twists.ts';
import { useReducedMotion } from '../state/environment.ts';
import { getSave } from '../state/store.ts';
import { loadWorld } from '../state/world.ts';
import { AnswerBox } from './AnswerBox.tsx';
import { AnswerFacts } from './AnswerFacts.tsx';
import { announce } from './announce.tsx';
import { Choices } from './Choices.tsx';
import { Button } from './controls.tsx';
import { react } from './feedback.ts';
import { Frame } from './Frame.tsx';
import { feedbackText, GuessList } from './GuessList.tsx';
import { BackIcon, BulbIcon, EarIcon, FlagIcon, MoreIcon } from './icons.tsx';
import { RevealMap } from './RevealMap.tsx';
import { ShapeChoices, Stage } from './Stage.tsx';
import { useElapsed } from './useElapsed.ts';

const tool = 'inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded px-1 text-[0.95rem] font-medium';

/**
 * One country, from first look to reveal. Every mode that allows several guesses uses
 * this. The round itself lives with the caller, which can save it after each change.
 */
export function RoundPlayer({
  round,
  onChange,
  autocomplete = true,
  allowHints = true,
  corner,
  twist: twistId,
  seed = '',
  giveUpLabel = 'Give up',
  result,
  next,
}: {
  round: Round;
  onChange: (round: Round) => void;
  autocomplete?: boolean;
  allowHints?: boolean;
  /** Replaces "6 guesses left" in the corner of the shape. */
  corner?: ReactNode;
  /** ID of a twist, and the seed for its random parts. */
  twist?: string;
  seed?: string;
  giveUpLabel?: string;
  /** Shown beside the outcome, such as the points won. */
  result?: ReactNode;
  /** Buttons shown after the reveal. */
  next: ReactNode;
}) {
  const [shakes, setShakes] = useState(0);
  const [description, setDescription] = useState('');
  const [confirming, setConfirming] = useState(false);
  /** On short screens the tools take the place of the answer box, when asked for. */
  const [tools, setTools] = useState(false);
  const outcome = useRef<HTMLHeadingElement>(null);
  const playing = round.status === 'playing';
  const wrong = wrongGuesses(round);
  const answer = country(round.answer);
  const twist = twistById(twistId);
  const clock = useElapsed(playing ? twist?.durationMs : undefined, useReducedMotion());
  const view = twist?.view({ seed, wrong: wrong.length, elapsedMs: clock.shown }) ?? {};

  useEffect(() => {
    void loadWorld().catch(() => undefined); // Ready before the reveal needs it.
  }, []);

  const startedPlaying = useRef(playing);
  useEffect(() => {
    // Move focus to the outcome when a round ends here, not when an old one is reopened.
    if (!playing && startedPlaying.current) outcome.current?.focus({ preventScroll: true });
  }, [playing]);

  const makeGuess = (id: string) => {
    let after = guess(round, id);
    if (after === round) return;
    if (twist?.durationMs) after = { ...after, elapsedMs: Math.round(clock.exact()) };
    onChange(after);
    if (after.status === 'won') {
      react('right');
      announce(`Right! It is ${answer.name}.`);
      return;
    }
    react('wrong');
    setShakes((n) => n + 1);
    const text = feedbackText(feedback(id, round.answer), getSave().settings.units);
    const left = after.maxGuesses - after.guesses.length;
    announce(
      after.status === 'lost'
        ? `Wrong. The answer is ${answer.name}.`
        : `Wrong. ${text}. ${left} ${left === 1 ? 'guess' : 'guesses'} left.`,
    );
  };

  const revealHint = () => {
    const text = `${HINT_LABELS[round.hints]}: ${hint(answer, round.hints)}`;
    onChange(takeHint(round));
    setTools(false);
    react('hint');
    announce(`Hint. ${text}`);
  };

  const describe = () => {
    const text = `${describeShape(round.answer)}${view.rotation === undefined ? '' : ' That is with north at the top; here it has been turned.'}`;
    setDescription(text);
    setTools(false);
    announce(text);
  };

  if (!playing) {
    return (
      <div className="flex min-h-0 flex-1 flex-col gap-3 md:grid md:grid-cols-2 md:grid-rows-[1fr_auto] md:gap-x-6">
        <Frame className="h-[42%] min-h-40 shrink-0 md:row-span-2 md:h-auto">
          <RevealMap key={round.answer} id={round.answer} />
        </Frame>
        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto pr-1" tabIndex={0} role="group" aria-label="About the answer">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-semibold text-coral-text">
                {round.status === 'won'
                  ? wrong.length === 0
                    ? 'Right first time'
                    : `Right on guess ${round.guesses.length}`
                  : 'Not this time. It was'}
              </p>
              <h2 ref={outcome} tabIndex={-1} className="text-3xl leading-tight" data-testid="answer">
                {answer.name}
              </h2>
            </div>
            {result}
          </div>
          <AnswerFacts id={round.answer} />
          <GuessList guesses={wrong} answer={round.answer} />
        </div>
        <div className="flex shrink-0 flex-wrap gap-2 *:flex-1">{next}</div>
      </div>
    );
  }

  const left = round.maxGuesses - round.guesses.length;
  return (
    <div
      className="flex min-h-0 flex-1 flex-col gap-2 short:gap-1 md:grid md:grid-cols-[1fr_22rem] md:gap-x-6"
      data-tools={tools || confirming || undefined}
    >
      <Frame className="min-h-24 flex-1 short:min-h-20 tiny:min-h-16">
        <div key={shakes} className={`size-full p-1.5 ${shakes ? 'animate-shake' : ''}`}>
          {view.pickShape && round.choices ? (
            <ShapeChoices ids={round.choices} guessed={round.guesses} onGuess={makeGuess} />
          ) : (
            <Stage id={round.answer} view={view} />
          )}
        </div>
        <p className="absolute top-0 right-0 bg-card px-2 pt-1 pb-0.5 text-sm font-semibold text-muted" data-testid="guesses-left">
          {corner ?? `${left} ${left === 1 ? 'guess' : 'guesses'} left`}
        </p>
        {!confirming && (
          <button
            type="button"
            className="absolute top-0 left-0 hidden size-11 items-center justify-center bg-card short:inline-flex"
            aria-expanded={tools}
            aria-label={tools ? 'Back to answering' : 'More: hint, describe, give up'}
            onClick={() => setTools(!tools)}
          >
            {tools ? <BackIcon /> : <MoreIcon />}
          </button>
        )}
      </Frame>
      <div className="flex min-h-0 shrink-0 flex-col gap-2 short:gap-1 md:justify-end">
        {description && (
          <p className="text-[0.95rem] short:max-h-12 short:overflow-y-auto tiny:max-h-6" tabIndex={0}>
            {description}
          </p>
        )}
        {round.hints > 0 && (
          <ul
            className="flex list-none flex-wrap gap-x-4 gap-y-0.5 p-0 text-[0.95rem] short:flex-nowrap short:overflow-x-auto short:whitespace-nowrap"
            aria-label="Hints"
            data-testid="hints"
          >
            {HINT_LABELS.slice(0, round.hints).map((label, i) => (
              <li key={label}>
                <span className="text-muted">{label}:</span> <span className="font-medium">{hint(answer, i)}</span>
              </li>
            ))}
          </ul>
        )}
        <GuessList guesses={wrong} answer={round.answer} />
        {confirming ? (
          <div className="flex items-center gap-2" role="group" aria-label="Give up?">
            <Button variant="secondary" className="flex-1" onClick={() => setConfirming(false)} autoFocus>
              Keep going
            </Button>
            <Button
              className="flex-1"
              onClick={() => {
                onChange(giveUp(round));
                announce(`The answer is ${answer.name}.`);
              }}
            >
              Show the answer
            </Button>
          </div>
        ) : (
          <>
            <div className={tools ? 'short:hidden' : ''}>
            {view.pickShape ? (
              <h2 className="py-2 text-center text-2xl" data-testid="wanted">
                Which one is {nameInSentence(answer)}?
              </h2>
            ) : round.choices ? (
              <Choices ids={round.choices} guessed={round.guesses} onGuess={makeGuess} />
            ) : (
              <AnswerBox guessed={round.guesses} autocomplete={autocomplete} onGuess={makeGuess} />
            )}
            </div>
            <div className={`flex gap-1 ${tools ? '' : 'short:hidden'}`}>
              {allowHints && !view.pickShape && (
                <button type="button" className={tool} onClick={revealHint} disabled={round.hints >= HINT_COUNT}>
                  <BulbIcon />
                  {round.hints >= HINT_COUNT ? 'No more hints' : 'Hint (−10)'}
                </button>
              )}
              {!view.pickShape && !view.surroundings && (
                <button type="button" className={tool} onClick={describe} aria-label="Describe this shape">
                  <EarIcon />
                  Describe
                </button>
              )}
              <button type="button" className={tool} onClick={() => setConfirming(true)}>
                <FlagIcon />
                {giveUpLabel}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
