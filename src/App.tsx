import { HashRouter, Navigate, Route, Routes } from 'react-router';
import About from './screens/About.tsx';
import Classic from './screens/Classic.tsx';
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
        <Route path="/classic" element={<Classic />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="/about" element={<About />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <Announcer />
    </HashRouter>
  );
}
