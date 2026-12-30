import type { ReactNode } from 'react';

function Icon({ children, size = 22 }: { children: ReactNode; size?: number }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="shrink-0"
    >
      {children}
    </svg>
  );
}

export const BackIcon = () => <Icon><path d="M15 5l-7 7 7 7" /></Icon>;
export const MoreIcon = () => <Icon><path d="M5 12h.01M12 12h.01M19 12h.01" strokeWidth="4" /></Icon>;
export const TickIcon = ({ size }: { size?: number }) => <Icon size={size}><path d="M5 13l4 4L19 7" /></Icon>;
export const CrossIcon = ({ size }: { size?: number }) => <Icon size={size}><path d="M6 6l12 12M18 6L6 18" /></Icon>;
export const CogIcon = () => (
  <Icon>
    <path d="M4 7h10M18 7h2M4 17h2M10 17h10" />
    <circle cx="16" cy="7" r="2" />
    <circle cx="8" cy="17" r="2" />
  </Icon>
);
export const InfoIcon = () => <Icon><circle cx="12" cy="12" r="9" /><path d="M12 11v5M12 8v.01" /></Icon>;
export const EarIcon = () => <Icon size={20}><path d="M4 6h16M4 12h16M4 18h9" /></Icon>;
export const BulbIcon = () => (
  <Icon size={20}>
    <path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.200 1 2.100h5c0-.9.4-1.600 1-2.100A6 6 0 0 0 12 3z" />
  </Icon>
);
export const FlagIcon = () => <Icon size={20}><path d="M6 21V4h11l-2 4 2 4H6" /></Icon>;

/** Points north at 0 degrees. */
export const Arrow = ({ degrees }: { degrees: number }) => (
  <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" className="shrink-0" style={{ rotate: `${degrees}deg` }}>
    <path d="M12 2l7 10h-4.500v10h-5V12H5z" fill="currentColor" />
  </svg>
);
