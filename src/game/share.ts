import type { DailyEntry } from './daily.ts';
import { feedback } from './geo.ts';
import { MAX_GUESSES } from './score.ts';

export interface ShareRow {
  /** 0–100. */
  closeness: number;
  found: boolean;
}

export interface ShareSummary {
  title: string;
  result: string;
  rows: ShareRow[];
}

/** Everything a shared result may contain. Country names never enter it. */
export function shareSummary(puzzle: number, answer: string, entry: DailyEntry): ShareSummary {
  const hints = entry.hints === 0 ? 'no hints' : `${entry.hints} ${entry.hints === 1 ? 'hint' : 'hints'}`;
  const outcome = entry.status === 'won' ? `Found in ${entry.guesses.length} of ${MAX_GUESSES}` : 'Lost at sea';
  return {
    title: `Shape Guesser No. ${puzzle}`,
    result: `${outcome}, ${hints}`,
    rows: entry.guesses.map((id) =>
      id === answer ? { closeness: 100, found: true } : { closeness: feedback(id, answer).closeness, found: false },
    ),
  };
}

const CELLS = 10;

export function shareText(summary: ShareSummary, url: string): string {
  const rows = summary.rows.map(({ closeness, found }) => {
    // A wrong guess never fills the bar, however close it was.
    const filled = found ? CELLS : Math.min(CELLS - 1, Math.round((closeness / 100) * CELLS));
    return `${'▰'.repeat(filled)}${'▱'.repeat(CELLS - filled)} ${found ? 'found' : `${closeness}%`}`;
  });
  return [summary.title, summary.result, ...rows, url].join('\n');
}
