// OWNER: coordinator.
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/instrument-sans';
import '@fontsource/dm-mono/400.css';
import '@fontsource/dm-mono/500.css';
import '@fontsource/inter/latin-500.css';
import '@fontsource/inter/latin-800.css';
import './ui/styles.css';
import { App } from './ui/App';
import { startRuntime } from './app/runtime';

void startRuntime();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
