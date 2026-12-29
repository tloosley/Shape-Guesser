import { useState } from 'react';
import { announce } from './announce.tsx';
import { Button } from './controls.tsx';
import type { ShareOutcome } from './share.ts';

const MESSAGES: Record<ShareOutcome, string> = {
  shared: '',
  cancelled: '',
  copied: 'Copied',
  saved: 'Image saved',
  failed: 'Could not share',
};

/** Runs a share action and says briefly what happened, on the button itself. */
export function ShareButton({
  label,
  action,
  variant = 'primary',
}: {
  label: string;
  action: () => Promise<ShareOutcome>;
  variant?: 'primary' | 'secondary';
}) {
  const [message, setMessage] = useState('');
  const run = async () => {
    const outcome = await action().catch((): ShareOutcome => 'failed');
    if (!MESSAGES[outcome]) return;
    setMessage(MESSAGES[outcome]);
    announce(MESSAGES[outcome]);
    setTimeout(() => setMessage(''), 2500);
  };
  return (
    <Button variant={variant} onClick={() => void run()}>
      {message || label}
    </Button>
  );
}
