// OWNER: UI engineer. Start-up (loading / error) and the app shell.
import { useEffect, useState } from 'react';
import { useRuntimeStatus } from '../app/runtime';
import { preloadScene } from '../scene';
import { ErrorScreen, LoadingScreen } from './components/Startup';
import { startPlantHistory } from './lib/plantHistory';
import { AppShell } from './shell/AppShell';

/** Dev-only: `?ui-loading` holds the loading screen and `?ui-error` shows the error screen, so both can be inspected. */
const HOLD_LOADING = import.meta.env.DEV && new URLSearchParams(window.location.search).has('ui-loading');
const SHOW_ERROR = import.meta.env.DEV && new URLSearchParams(window.location.search).has('ui-error');
const MIN_INTRO_MS = 600;

/** Tab icon: the Reef mark, as an SVG data URL (the page ships without one). */
function useFavicon() {
  useEffect(() => {
    if (document.querySelector('link[rel~="icon"]')) return;
    const svg =
      "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 18 18'><rect width='18' height='18' fill='%23F5F4EF'/><rect x='5.5' y='1.5' width='11' height='11' fill='none' stroke='%232F5BFF' stroke-width='1.3'/><rect x='1.5' y='5.5' width='11' height='11' fill='%2314140F'/></svg>";
    const link = document.createElement('link');
    link.rel = 'icon';
    link.type = 'image/svg+xml';
    link.href = `data:image/svg+xml,${svg}`;
    document.head.appendChild(link);
  }, []);
}

export function App() {
  const status = useRuntimeStatus();
  const [intro, setIntro] = useState<'show' | 'leaving' | 'gone'>('show');
  const [mountedAt] = useState(() => performance.now());
  useFavicon();

  useEffect(() => {
    preloadScene();
  }, []);

  useEffect(() => {
    if (status !== 'ready') return;
    startPlantHistory();
    if (HOLD_LOADING) return;
    const wait = Math.max(0, MIN_INTRO_MS - (performance.now() - mountedAt));
    const a = window.setTimeout(() => setIntro('leaving'), wait);
    const b = window.setTimeout(() => setIntro('gone'), wait + 420);
    return () => {
      window.clearTimeout(a);
      window.clearTimeout(b);
    };
  }, [status, mountedAt]);

  if (status === 'error' || SHOW_ERROR) return <ErrorScreen />;
  return (
    <>
      {status === 'ready' && <AppShell />}
      {intro !== 'gone' && <LoadingScreen leaving={intro === 'leaving'} />}
    </>
  );
}
