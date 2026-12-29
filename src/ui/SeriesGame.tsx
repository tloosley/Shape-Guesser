import type { ReactNode } from 'react';
import { useNavigate } from 'react-router';
import type { Round } from '../game/round.ts';
import { currentRound, nextRound, playRound, totalScore, type Series } from '../game/series.ts';
import { recordRound } from '../state/record.ts';
import { Button } from './controls.tsx';
import { RoundPlayer } from './RoundPlayer.tsx';
import { Screen } from './Screen.tsx';
import { useLeaveGuard } from './useLeaveGuard.tsx';

/** Plays a series from first round to last. Used by Classic, Duel and Pass and Play. */
export function SeriesGame({
  series,
  onChange,
  score,
  autocomplete,
  record = true,
  twist,
  seed = '',
  heading,
  aside,
  scoreNote,
}: {
  series: Series;
  onChange: (series: Series) => void;
  score: (round: Round) => number;
  autocomplete: boolean;
  /** Off when several people are playing, so that they do not change the owner's progress. */
  record?: boolean;
  twist?: string;
  seed?: string;
  heading?: string;
  aside?: ReactNode;
  scoreNote?: (round: Round) => string;
}) {
  const navigate = useNavigate();
  const { askToLeave, dialog } = useLeaveGuard(() => void navigate('/'));
  const round = currentRound(series);
  if (!round) return null;

  const last = series.index === series.rounds.length - 1;
  const change = (after: Round) => {
    if (record) recordRound(after, twist);
    onChange(playRound(series, after, score));
  };
  return (
    <Screen
      title={heading ?? `Round ${series.index + 1} of ${series.rounds.length}`}
      fixed
      wide
      onBack={askToLeave}
      aside={aside ?? <p className="font-semibold tabular-nums">{totalScore(series).toLocaleString('en-GB')} points</p>}
    >
      <RoundPlayer
        key={series.index}
        round={round}
        onChange={change}
        autocomplete={autocomplete}
        {...(twist ? { twist, seed: `${seed}:${series.index}` } : {})}
        result={
          <p className="shrink-0 text-right">
            <span className="font-display text-3xl">{series.scores[series.index] ?? 0}</span>
            <span className="block text-sm text-muted">{scoreNote?.(round) ?? 'points'}</span>
          </p>
        }
        next={
          <Button onClick={() => onChange(nextRound(series))}>{last ? 'See your score' : 'Next country'}</Button>
        }
      />
      {dialog}
    </Screen>
  );
}
