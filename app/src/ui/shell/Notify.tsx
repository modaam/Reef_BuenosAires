/**
 * Finding notifications. The watcher raises a toast when a finding appears or gets worse. Toasts stack in a corner
 * of the page that holds no page buttons (bottom right by default), slide in from that side and leave the same way.
 * Their timers pause while the tab is hidden or the pointer is over the stack.
 */
import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { getOps, useTick } from '../../app/runtime';
import { failureWindow } from '../lib/format';
import { useLocal, type Toast } from '../lib/localStore';
import { goToFinding } from '../lib/nav';
import { findingById, robotById, robotShort, useRevision } from '../lib/sim';
import { STAGE_ORDER } from '../lib/words';
import { IconClose } from '../components/Icons';
import { StageBadge, cx } from '../components/Primitives';
import { useUi } from '../../app/uiStore';
import { useAsk } from '../ask/store';
import { useRoute } from '../lib/router';

const SHOW_MS = 12000;
const EASE_OUT = [0.23, 1, 0.32, 1] as const;

export function FindingWatcher() {
  const rev = useRevision();
  const tick = useTick(1);
  const seen = useRef<Map<string, number> | null>(null);
  const push = useLocal((s) => s.pushToast);

  useEffect(() => {
    const list = getOps().findings;
    if (!seen.current) {
      seen.current = new Map(list.map((f) => [f.id, STAGE_ORDER[f.stage]]));
      return;
    }
    const map = seen.current;
    for (const f of list) {
      const order = STAGE_ORDER[f.stage];
      const prev = map.get(f.id);
      if (prev === undefined || order > prev) {
        const r = robotById(f.robotId);
        const win = f.stage === 'failed' ? 'repair now' : f.rulHours ? failureWindow(f.rulHours) : null;
        const when = win ? (f.stage === 'failed' ? win : `failure ${win}`) : null;
        push({
          findingId: f.id,
          title: f.title,
          detail: `${prev === undefined ? 'New finding' : 'Got worse'} on ${robotShort(r)}${when ? ` · ${when}` : ''}`,
          tone: f.stage === 'watch' ? 'warn' : 'alert',
        });
      }
      map.set(f.id, order);
    }
    for (const id of [...map.keys()]) if (!list.some((f) => f.id === id)) map.delete(id);
  }, [rev, tick, push]);
  return null;
}

function usePageHidden(): boolean {
  const [hidden, setHidden] = useState(() => typeof document !== 'undefined' && document.visibilityState === 'hidden');
  useEffect(() => {
    const on = () => setHidden(document.visibilityState === 'hidden');
    document.addEventListener('visibilitychange', on);
    return () => document.removeEventListener('visibilitychange', on);
  }, []);
  return hidden;
}

type Corner = 'br' | 'tr' | 'bl';
type Box = { left: number; right: number; top: number; bottom: number };

const TOAST_W = 360;
const TOAST_H = 62;
const INSET = 16;

/**
 * Where the stack goes: bottom right of the page by default; if a page button (a detail pane's footer actions,
 * a page header's actions) would be under it, top right under the top bar, else bottom left. Measured when a
 * toast appears, the page changes, a drawer opens or the window resizes, never while the stack is on screen.
 */
function placeToasts(n: number): { corner: Corner; style: React.CSSProperties } {
  const area = document.querySelector('.pagearea')?.getBoundingClientRect();
  if (!area) return { corner: 'br', style: {} };
  const drawer = document.querySelector('.shellpanel__body > .drawer')?.getBoundingClientRect();
  const right = (drawer ? drawer.left : area.right) - INSET;
  const left = area.left + INSET;
  const h = n * TOAST_H + (n - 1) * 8;
  const boxes: Record<Corner, Box> = {
    br: { left: right - TOAST_W, right, top: area.bottom - INSET - h, bottom: area.bottom - INSET },
    tr: { left: right - TOAST_W, right, top: area.top + INSET, bottom: area.top + INSET + h },
    bl: { left, right: left + TOAST_W, top: area.bottom - INSET - h, bottom: area.bottom - INSET },
  };
  const buttons = Array.from(document.querySelectorAll('.pagearea .page-layer:not(.is-leaving) .btn'))
    .map((e) => e.getBoundingClientRect())
    .filter((r) => r.width > 0 && r.height > 0 && r.bottom > area.top && r.top < area.bottom);
  const free = (b: Box) => !buttons.some((r) => r.right > b.left - 8 && r.left < b.right + 8 && r.bottom > b.top - 8 && r.top < b.bottom + 8);
  const corner = (['br', 'tr', 'bl'] as Corner[]).find((c) => free(boxes[c])) ?? 'br';
  const b = boxes[corner];
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const style: React.CSSProperties =
    corner === 'tr'
      ? { top: b.top, right: vw - b.right, bottom: 'auto', left: 'auto' }
      : corner === 'br'
        ? { bottom: vh - b.bottom, right: vw - b.right, top: 'auto', left: 'auto' }
        : { bottom: vh - b.bottom, left: b.left, top: 'auto', right: 'auto' };
  return { corner, style };
}

export function Toasts() {
  useRevision();
  const toasts = useLocal((s) => s.toasts);
  const route = useRoute();
  const scenarios = useUi((s) => s.scenariosOpen);
  const asking = useAsk((s) => s.open);
  const drawer = scenarios || asking;
  const [hover, setHover] = useState(false);
  const hidden = usePageHidden();
  const reduce = useReducedMotion();
  const paused = hover || hidden;
  const shown = toasts.length > 0;
  const [place, setPlace] = useState<{ corner: Corner; style: React.CSSProperties }>({ corner: 'br', style: {} });
  // Re-measure when the stack appears or the page under it changes, after the drawer has settled.
  useEffect(() => {
    if (!shown) return;
    const measure = () => setPlace(placeToasts(Math.min(3, useLocal.getState().toasts.length || 1)));
    measure();
    const late = window.setTimeout(measure, 360);
    window.addEventListener('resize', measure);
    return () => {
      window.clearTimeout(late);
      window.removeEventListener('resize', measure);
    };
  }, [shown, route, drawer]);
  useEffect(() => {
    if (!shown) setHover(false);
  }, [shown]);
  const dx = reduce ? 0 : place.corner === 'bl' ? -24 : 24;
  return (
    <section
      className={cx('toasts', `toasts--${place.corner}`)}
      style={place.style}
      aria-label="Notifications"
      aria-live="polite"
      onPointerEnter={() => setHover(true)}
      onPointerLeave={() => setHover(false)}
    >
      <AnimatePresence initial={false} mode="popLayout" custom={dx}>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            layout={!reduce}
            className="toast"
            custom={dx}
            initial={{ opacity: 0, x: dx }}
            animate={{ opacity: 1, x: 0, transition: { duration: 0.24, ease: EASE_OUT } }}
            exit={{ opacity: 0, x: dx, transition: { duration: 0.18, ease: EASE_OUT } }}
            transition={{ layout: { duration: 0.22, ease: EASE_OUT } }}
          >
            <ToastBody t={t} paused={paused} />
          </motion.div>
        ))}
      </AnimatePresence>
    </section>
  );
}

function ToastBody({ t, paused }: { t: Toast; paused: boolean }) {
  const dismiss = useLocal((s) => s.dismissToast);
  const live = findingById(t.findingId);
  // Keep showing the last known finding while the toast slides out after the finding is gone.
  const last = useRef(live);
  if (live) last.current = live;
  const f = live ?? last.current;
  const left = useRef(SHOW_MS);

  // Count down only while shown and not paused; the time left survives a pause.
  useEffect(() => {
    if (paused) return;
    const started = performance.now();
    const id = window.setTimeout(() => dismiss(t.id), Math.max(0, left.current));
    return () => {
      window.clearTimeout(id);
      left.current -= performance.now() - started;
    };
  }, [paused, dismiss, t.id]);

  // The finding was closed or the plant was reset: the toast has nothing left to open.
  useEffect(() => {
    if (!live) dismiss(t.id);
  }, [live, dismiss, t.id]);

  if (!f) return null;
  return (
    <>
      <div className="toast__head">
        <StageBadge stage={f.stage} />
        <span className="toast__title">{f.title}</span>
      </div>
      <button type="button" className="iconbtn iconbtn--s toast__x" onClick={() => dismiss(t.id)} aria-label="Dismiss" title="Dismiss">
        <IconClose size={12} />
      </button>
      <span className="toast__detail">{t.detail}</span>
      <a
        className="linkbtn toast__open"
        href="#"
        onClick={(e) => {
          e.preventDefault();
          if (live) goToFinding(live);
          dismiss(t.id);
        }}
      >
        Open
      </a>
    </>
  );
}
