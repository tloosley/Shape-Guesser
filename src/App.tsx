import { HashRouter, Navigate, Route, Routes } from 'react-router';
import About from './screens/About.tsx';
import Archive from './screens/Archive.tsx';
import Classic from './screens/Classic.tsx';
import Daily, { DailyToday } from './screens/Daily.tsx';
import Home from './screens/Home.tsx';
import Settings from './screens/Settings.tsx';
import { useAppHeight, useDisplaySettings } from './state/environment.ts';
import { Announcer } from './ui/announce.tsx';

export function App() {
  useDisplaySettings();
  useAppHeight();
  return (
    <HashRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/daily" element={<DailyToday />} />
        <Route path="/daily/:puzzle" element={<Daily />} />
        <Route path="/archive" element={<Archive />} />
        <Route path="/classic" element={<Classic />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="/about" element={<About />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <Announcer />
    </HashRouter>
  );
}
