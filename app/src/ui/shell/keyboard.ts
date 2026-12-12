/** Keyboard shortcuts. Anything a shortcut opens or navigates to appears at once (no animation). */
import { useEffect } from 'react';
import { getEngine } from '../../app/runtime';
import { useUi, type ViewMode } from '../../app/uiStore';
import { useAsk } from '../ask/store';
import { useLocal } from '../lib/localStore';
import { goFleet, goLab, goMaintenance, goOverview, goRobot, upOneLevel } from '../lib/nav';
import { getRoute } from '../lib/router';

export interface Shortcut {
  keys: string[];
  /** Typed one after the other (G then O), not together. */
  sequence?: boolean;
  what: string;
}

export const SHORTCUT_GROUPS: { title: string; items: Shortcut[] }[] = [
  {
    title: 'Go to',
    items: [
      { keys: ['G', 'O'], sequence: true, what: 'Overview' },
      { keys: ['G', 'F'], sequence: true, what: 'Fleet' },
      { keys: ['G', 'L'], sequence: true, what: 'Test Lab' },
      { keys: ['G', 'M'], sequence: true, what: 'Maintenance' },
      { keys: ['1–8'], what: 'A robot' },
      { keys: ['Esc'], what: 'Close, or up one level' },
    ],
  },
  {
    title: '3D twin',
    items: [
      { keys: ['T'], what: 'Solid, twin or heat view' },
      { keys: ['E'], what: 'Explode the joints' },
      { keys: ['L'], what: 'Part labels' },
    ],
  },
  {
    title: 'Demo',
    items: [
      { keys: ['S'], what: 'Failure scenarios' },
      { keys: ['Space'], what: 'Pause or resume time' },
      { keys: ['?'], what: 'This list' },
    ],
  },
];

/** The shortcut that opens each page, for tooltips. */
export const NAV_KEYS: Record<string, string[]> = {
  overview: ['G', 'O'],
  fleet: ['G', 'F'],
  lab: ['G', 'L'],
  maintenance: ['G', 'M'],
};

/* When the last shortcut acted. Menus and drawers that follow a shortcut skip their animation. */
let keyAt = -1e9;
function acted() {
  keyAt = performance.now();
}
/** True while handling the result of a keyboard shortcut (within a few frames of it). */
export function viaKeyboard(): boolean {
  return performance.now() - keyAt < 500;
}

/* The address a shortcut navigated to. The page area reads it once, after the (possibly slow) page render. */
let keyNav: { hash: string; at: number } | null = null;
function goByKey(go: () => void) {
  acted();
  go();
  keyNav = { hash: window.location.hash, at: performance.now() };
}
/** True (once) when the current page was reached by a keyboard shortcut: show it without the fade. */
export function takeKeyboardNav(): boolean {
  const k = keyNav;
  keyNav = null;
  return !!k && k.hash === window.location.hash && performance.now() - k.at < 3000;
}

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
        acted();
        if (local.findingsMenuOpen) return local.setFindingsMenuOpen(false);
        if (local.shortcutsOpen) return local.setShortcutsOpen(false);
        if (useAsk.getState().open) return useAsk.getState().close();
        if (ui.scenariosOpen) return ui.setScenariosOpen(false);
        goByKey(upOneLevel);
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
          goByKey(go[k]);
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
          goByKey(() => goRobot(r.id));
        }
        return;
      }
      // View keys apply wherever a 3D twin is on screen: robot pages and an open Test Lab.
      const route = getRoute();
      const onRobot = route.page === 'robot' || (route.page === 'lab' && !!route.robotId);
      switch (k) {
        case 's':
          e.preventDefault();
          acted();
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
          acted();
          local.setShortcutsOpen(!local.shortcutsOpen);
          break;
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [enabled]);
}
