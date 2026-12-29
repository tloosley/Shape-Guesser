import { useEffect } from 'react';
import { Link } from 'react-router';
import { ButtonLink } from '../ui/controls.tsx';
import { CogIcon, InfoIcon } from '../ui/icons.tsx';

export default function Home() {
  useEffect(() => {
    document.title = 'Shape Guesser';
  }, []);
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-xl flex-col px-4 pb-10">
      <header className="flex h-16 items-center">
        <h1 className="flex-1 text-2xl">Shape Guesser</h1>
        <Link to="/about" aria-label="About" className="inline-flex size-11 items-center justify-center text-ink">
          <InfoIcon />
        </Link>
        <Link to="/settings" aria-label="Settings" className="-mr-2 inline-flex size-11 items-center justify-center text-ink">
          <CogIcon />
        </Link>
      </header>
      <main>
        <p className="mt-2 mb-6 text-lg">You see a country&rsquo;s outline. Name it.</p>
        <ButtonLink to="/classic" className="min-h-14 w-full text-lg">
          Play Classic
        </ButtonLink>
      </main>
    </div>
  );
}
