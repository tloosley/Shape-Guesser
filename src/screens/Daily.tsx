import { useState } from 'react';
import { Navigate, useParams } from 'react-router';
import { dailyRound, dailyStreak, formatPuzzleDate, recordDaily } from '../game/daily.ts';
import type { Round } from '../game/round.ts';
import { shareSummary, shareText } from '../game/share.ts';
import { recordRound } from '../state/record.ts';
import { getSave, updateSave, useSave } from '../state/store.ts';
import { useToday } from '../state/today.ts';
import { Confetti } from '../ui/Confetti.tsx';
import { ButtonLink } from '../ui/controls.tsx';
import { react } from '../ui/feedback.ts';
import { RoundPlayer } from '../ui/RoundPlayer.tsx';
import { Screen } from '../ui/Screen.tsx';
import { ShareButton } from '../ui/ShareButton.tsx';
import { appUrl, drawCard, shareImage, shareString } from '../ui/share.ts';

/** The puzzle number is in the address, so a refresh after midnight stays on the same puzzle. */
export function DailyToday() {
  return <Navigate to={`/daily/${useToday()}`} replace />;
}

export default function Daily() {
  const puzzle = Number(useParams().puzzle);
  const today = useToday();
  if (!Number.isInteger(puzzle) || puzzle < 1 || puzzle > today) return <Navigate to="/archive" replace />;
  return <Puzzle key={puzzle} puzzle={puzzle} today={today} />;
}

function Puzzle({ puzzle, today }: { puzzle: number; today: number }) {
  const { daily } = useSave();
  const [celebrate, setCelebrate] = useState(false);
  const entry = daily[puzzle];
  const round = dailyRound(puzzle, entry);
  const streak = dailyStreak(daily, today);
  const archive = entry ? entry.startedOn !== puzzle : puzzle !== today;

  const change = (after: Round) => {
    recordRound(after);
    updateSave((save) => ({ ...save, daily: recordDaily(save.daily, puzzle, after, today) }));
    if (after.status === 'won' && !archive) {
      setCelebrate(true);
      react('win');
    }
  };

  const summary = () => shareSummary(puzzle, round.answer, getSave().daily[puzzle]!);
  return (
    <Screen
      title={archive ? `Archive No. ${puzzle}` : `Daily No. ${puzzle}`}
      fixed
      wide
      aside={<p className="text-sm text-muted">{formatPuzzleDate(puzzle, 'short')}</p>}
    >
      <RoundPlayer
        round={round}
        onChange={change}
        result={
          !archive && (
            <p className="shrink-0 text-right" data-testid="streak">
              <span className="font-display text-3xl">{streak.current}</span>
              <span className="block text-sm text-muted">day streak</span>
            </p>
          )
        }
        next={
          <>
            <ShareButton label="Share result" action={() => shareString(shareText(summary(), appUrl()))} />
            <ShareButton
              label="Share image"
              variant="secondary"
              action={async () => shareImage(await drawCard(summary(), appUrl()), `shape-guesser-${puzzle}.png`)}
            />
            <ButtonLink to="/archive" variant="quiet" className="max-w-24">
              Archive
            </ButtonLink>
          </>
        }
      />
      {celebrate && <Confetti />}
    </Screen>
  );
}
