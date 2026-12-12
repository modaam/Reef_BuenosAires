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

/** Tab icon: the Ayna mark (normally linked from index.html; this is the fallback). */
function useFavicon() {
  useEffect(() => {
    if (document.querySelector('link[rel~="icon"]')) return;
    const link = document.createElement('link');
    link.rel = 'icon';
    link.type = 'image/svg+xml';
    link.href = '/favicon.svg';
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
