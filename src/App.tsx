import { lazy, Suspense } from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router';
import About from './screens/About.tsx';
import Archive from './screens/Archive.tsx';
import Classic from './screens/Classic.tsx';
import Daily, { DailyToday } from './screens/Daily.tsx';
import Duel from './screens/Duel.tsx';
import Home from './screens/Home.tsx';
import PassAndPlay from './screens/PassAndPlay.tsx';
import PlaceOnMap from './screens/PlaceOnMap.tsx';
import Practice from './screens/Practice.tsx';
import Settings from './screens/Settings.tsx';
import Survival from './screens/Survival.tsx';
import TimeAttack from './screens/TimeAttack.tsx';
import { useAppHeight, useDisplaySettings } from './state/environment.ts';
import { Toasts } from './ui/Toasts.tsx';
import { Announcer } from './ui/announce.tsx';

// Not needed to play, so not in the first download.
const Atlas = lazy(() => import('./screens/Atlas.tsx'));
const Stats = lazy(() => import('./screens/Stats.tsx'));

export function App() {
  useDisplaySettings();
  useAppHeight();
  return (
    <HashRouter>
      <Suspense fallback={<p className="p-6">Loading…</p>}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/daily" element={<DailyToday />} />
          <Route path="/daily/:puzzle" element={<Daily />} />
          <Route path="/archive" element={<Archive />} />
          <Route path="/classic" element={<Classic />} />
          <Route path="/time-attack" element={<TimeAttack />} />
          <Route path="/survival" element={<Survival />} />
          <Route path="/place" element={<PlaceOnMap />} />
          <Route path="/practice" element={<Practice />} />
          <Route path="/duel" element={<Duel />} />
          <Route path="/duel/:code" element={<Duel />} />
          <Route path="/pass-and-play" element={<PassAndPlay />} />
          <Route path="/atlas" element={<Atlas />} />
          <Route path="/stats" element={<Stats />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/about" element={<About />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
      <Toasts />
      <Announcer />
    </HashRouter>
  );
}
