import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Button } from './controls.tsx';

/** Asks before the back button throws away a game in progress. */
export function useLeaveGuard(leave: () => void): { askToLeave: () => void; dialog: ReactNode } {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (open) ref.current?.showModal();
    else ref.current?.close();
  }, [open]);
  return {
    askToLeave: () => setOpen(true),
    dialog: (
      <dialog
        ref={ref}
        onClose={() => setOpen(false)}
        aria-labelledby="leave-title"
        className="m-auto w-[min(22rem,calc(100vw-2rem))] rounded border-2 border-ink bg-card p-5 text-ink backdrop:bg-[#0009]"
      >
        <h2 id="leave-title" className="text-xl">
          Leave this game?
        </h2>
        <p className="mt-1 mb-4">Your score so far will be lost.</p>
        <div className="flex gap-2 *:flex-1">
          <Button variant="secondary" onClick={() => setOpen(false)}>
            Stay
          </Button>
          <Button onClick={leave}>Leave</Button>
        </div>
      </dialog>
    ),
  };
}
