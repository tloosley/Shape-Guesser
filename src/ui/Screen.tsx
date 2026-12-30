import { useEffect, useRef, type ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { BackIcon } from './icons.tsx';

/** Page frame. `fixed` fills the visible screen exactly, for play; otherwise the page scrolls. */
export function Screen({
  title,
  aside,
  fixed = false,
  wide = false,
  onBack,
  children,
}: {
  title: string;
  aside?: ReactNode;
  fixed?: boolean;
  wide?: boolean;
  onBack?: () => void;
  children: ReactNode;
}) {
  const heading = useRef<HTMLHeadingElement>(null);
  const navigate = useNavigate();
  useEffect(() => {
    document.title = `${title} – Shape Guesser`;
    heading.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, [title]);
  return (
    <div
      className={`group mx-auto flex w-full flex-col px-3 sm:px-5 ${wide ? 'max-w-5xl' : 'max-w-xl'} ${fixed ? 'h-(--app-height,100dvh) overflow-hidden tiny:overflow-y-auto pb-[max(0.5rem,env(safe-area-inset-bottom))] short:pb-1 tiny:pt-1' : 'min-h-dvh pb-10'}`}
    >
      <header className={`flex h-14 shrink-0 items-center gap-1 short:h-11 ${fixed ? 'tiny:hidden tiny:group-has-data-tools:flex' : ''}`}>
        <button
          type="button"
          onClick={onBack ?? (() => navigate('/'))}
          className="-ml-2 inline-flex size-11 items-center justify-center rounded"
          aria-label="Back to home"
        >
          <BackIcon />
        </button>
        <h1 ref={heading} tabIndex={-1} className="min-w-0 flex-1 truncate text-xl">
          {title}
        </h1>
        {aside}
      </header>
      <main className={fixed ? 'flex min-h-0 flex-1 flex-col' : 'flex-1'}>{children}</main>
    </div>
  );
}
