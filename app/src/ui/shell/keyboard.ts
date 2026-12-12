/** Presenter keyboard shortcuts. */
import { useEffect } from 'react';
import { getEngine } from '../../app/runtime';
import { useUi, type ViewMode } from '../../app/uiStore';
import { useAsk } from '../ask/store';
import { useLocal } from '../lib/localStore';
import { goFleet, goLab, goMaintenance, goOverview, goRobot, upOneLevel } from '../lib/nav';
import { getRoute } from '../lib/router';

export const SHORTCUTS: { keys: string; what: string }[] = [
  { keys: 'g o', what: 'Overview' },
  { keys: 'g f', what: 'Fleet' },
  { keys: 'g l', what: 'Test Lab' },
  { keys: 'g m', what: 'Maintenance' },
  { keys: '1–8', what: 'Open a robot' },
  { keys: 'S', what: 'Scenarios' },
  { keys: 'Space', what: 'Pause / resume' },
  { keys: 'T', what: 'Solid · twin · heat' },
  { keys: 'E', what: 'Explode joints' },
  { keys: 'L', what: 'Part labels' },
  { keys: 'Esc', what: 'Close, or up one level' },
  { keys: '?', what: 'These shortcuts' },
];

const MODES: ViewMode[] = ['solid', 'twin', 'heat'];

function isTyping(t: EventTarget | null): boolean {
  const el = t as HTMLElement | null;
  if (!el || !el.tagName) return false;
  if (el.isContentEditable) return true;
  if (el.tagName === 'TEXTAREA' || el.tagName === 'SELECT') return true;
  if (el.tagName === 'INPUT') {
    const type = (el as HTMLInputElement).type;
    return !['range', 'checkbox', 'radio', 'button'].includes(type);
  }
  return false;
}

export function useKeyboard(enabled: boolean) {
  useEffect(() => {
    if (!enabled) return;
    let gAt = 0;
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const ui = useUi.getState();
      const local = useLocal.getState();
      if (e.key === 'Escape') {
        e.preventDefault();
        if (local.findingsMenuOpen) return local.setFindingsMenuOpen(false);
        if (local.shortcutsOpen) return local.setShortcutsOpen(false);
        if (useAsk.getState().open) return useAsk.getState().close();
        if (ui.scenariosOpen) return ui.setScenariosOpen(false);
        upOneLevel();
        return;
      }
      if (isTyping(e.target)) return;
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;

      // "g" then a page letter.
      if (gAt && performance.now() - gAt < 1200) {
        gAt = 0;
        const go: Record<string, () => void> = { o: goOverview, f: goFleet, l: () => goLab(null), m: () => goMaintenance() };
        if (go[k]) {
          e.preventDefault();
          go[k]();
          return;
        }
      }
      if (k === 'g') {
        gAt = performance.now();
        return;
      }

      if (k === ' ' || e.code === 'Space') {
        e.preventDefault();
        const eng = getEngine();
        eng.setPaused(!eng.clock.paused);
        return;
      }
      if (/^[1-9]$/.test(k)) {
        const r = getEngine().robots[Number(k) - 1];
        if (r) {
          e.preventDefault();
          goRobot(r.id);
        }
        return;
      }
      // View keys apply wherever a 3D twin is on screen: robot pages and an open Test Lab.
      const route = getRoute();
      const onRobot = route.page === 'robot' || (route.page === 'lab' && !!route.robotId);
      switch (k) {
        case 's':
          e.preventDefault();
          ui.setScenariosOpen(!ui.scenariosOpen);
          break;
        case 't': {
          if (!onRobot) break;
          e.preventDefault();
          const i = MODES.indexOf(ui.viewMode);
          ui.setViewMode(MODES[(i + 1) % MODES.length]);
          break;
        }
        case 'e':
          if (onRobot && ui.robotId) {
            e.preventDefault();
            ui.toggleExploded();
          }
          break;
        case 'l':
          if (!onRobot) break;
          e.preventDefault();
          ui.setShowLabels(!ui.showLabels);
          break;
        case '?':
          e.preventDefault();
          local.setShortcutsOpen(!local.shortcutsOpen);
          break;
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [enabled]);
}
