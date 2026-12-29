import { useCelebration, useToasts } from '../state/toasts.ts';
import { Confetti } from './Confetti.tsx';
import { TickIcon } from './icons.tsx';

/** Achievements as they are earned. They sit at the top and let taps through. */
export function Toasts() {
  const toasts = useToasts();
  const celebrating = useCelebration();
  return (
    <>
      <div className="pointer-events-none fixed inset-x-0 top-0 z-40 flex flex-col items-center gap-2 p-2 pt-[max(0.5rem,env(safe-area-inset-top))]">
        {toasts.slice(-3).map((toast) => (
          <div key={toast.key} data-testid="toast" className="animate-rise flex max-w-sm items-center gap-3 rounded border-2 border-ink bg-coral px-4 py-2 text-on-coral">
            <TickIcon />
            <p className="leading-tight">
              <span className="block font-display text-lg">{toast.title}</span>
              {toast.text}
            </p>
          </div>
        ))}
      </div>
      {celebrating && <Confetti />}
    </>
  );
}
