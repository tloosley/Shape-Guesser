import { useState } from 'react';
import { useNavigate } from 'react-router';
import { country } from '../game/countries.ts';
import type { Round } from '../game/round.ts';
import { LIVES, nextSurvival, playSurvival, startSurvival, survivalOver, type Survival as Game } from '../game/survival.ts';
import { recordGame, recordRound } from '../state/record.ts';
import { newSeed } from '../state/seed.ts';
import { getSave, useSave } from '../state/store.ts';
import { Button, ButtonLink } from '../ui/controls.tsx';
import { RoundPlayer } from '../ui/RoundPlayer.tsx';
import { Screen } from '../ui/Screen.tsx';
import { useLeaveGuard } from '../ui/useLeaveGuard.tsx';

export default function Survival() {
  const navigate = useNavigate();
  const best = useSave().modes.survival?.best;
  const [game, setGame] = useState<Game>();
  const [finished, setFinished] = useState<{ score: number; before: number }>();
  const { askToLeave, dialog } = useLeaveGuard(() => void navigate('/'));
  const start = () => {
    setFinished(undefined);
    setGame(startSurvival(newSeed()));
  };

  if (finished) {
    return (
      <Screen title="Survival: finished">
        <p data-testid="total">
          <span className="font-display text-6xl">{finished.score}</span> survived
        </p>
        <p className="mt-1">{finished.score > finished.before ? 'A new best!' : `Your best is ${finished.before}.`}</p>
        <div className="mt-5 flex gap-2 *:flex-1">
          <Button onClick={start}>Play again</Button>
          <ButtonLink to="/" variant="secondary">
            Home
          </ButtonLink>
        </div>
      </Screen>
    );
  }

  if (!game) {
    return (
      <Screen title="Survival">
        <p className="mb-4">
          Three lives, one guess for each country, no hints. It starts easy, and does not stay that way.
          {best !== undefined && ` Your best is ${best}.`}
        </p>
        <Button className="min-h-14 w-full text-lg" onClick={start}>
          Start
        </Button>
      </Screen>
    );
  }

  const change = (round: Round) => {
    recordRound(round);
    setGame(playSurvival(game, round));
  };
  const lives = `${game.lives} ${game.lives === 1 ? 'life' : 'lives'} left`;
  const over = survivalOver(game);
  return (
    <Screen
      title={`Country ${game.index + 1}`}
      fixed
      wide
      onBack={askToLeave}
      aside={
        <p className="text-xl tracking-widest" role="img" aria-label={lives} data-testid="lives">
          {'●'.repeat(game.lives)}
          {'○'.repeat(LIVES - game.lives)}
        </p>
      }
    >
      <RoundPlayer
        key={game.index}
        round={game.round}
        onChange={change}
        allowHints={false}
        autocomplete={country(game.round.answer).tier !== 'Expert'}
        corner="1 guess"
        giveUpLabel="Skip (costs a life)"
        result={
          <p className="shrink-0 text-right">
            <span className="font-display text-3xl">{game.score}</span>
            <span className="block text-sm text-muted">survived</span>
          </p>
        }
        next={
          <Button
            onClick={() => {
              if (!over) return setGame(nextSurvival(game));
              const before = getSave().modes.survival?.best ?? 0;
              recordGame('survival', game.score);
              setFinished({ score: game.score, before });
            }}
          >
            {over ? 'See your score' : 'Next country'}
          </Button>
        }
      />
      {dialog}
    </Screen>
  );
}
