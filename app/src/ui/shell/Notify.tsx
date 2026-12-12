/**
 * Watches the findings list and raises a quiet flag under the findings counter when a new finding appears
 * or an existing one gets worse. Clicking the flag opens the finding.
 */
import { useEffect, useRef } from 'react';
import { getOps, useTick } from '../../app/runtime';
import { failureWindow } from '../lib/format';
import { useLocal } from '../lib/localStore';
import { goToFinding } from '../lib/nav';
import { findingById, robotById, robotShort, useRevision } from '../lib/sim';
import { STAGE, STAGE_ORDER } from '../lib/words';
import { IconClose } from '../components/Icons';
import { cx } from '../components/Primitives';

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
        const win = f.stage === 'failed' ? 'failed now' : f.rulHours ? `failure ${failureWindow(f.rulHours)}` : null;
        push({
          findingId: f.id,
          title: prev === undefined ? `New finding · ${f.title}` : `${STAGE[f.stage].label} · ${f.title}`,
          detail: `${robotShort(r)}${win ? ` · ${win}` : ''}`,
          tone: f.stage === 'watch' ? 'warn' : 'alert',
        });
      }
      map.set(f.id, order);
    }
    for (const id of [...map.keys()]) if (!list.some((f) => f.id === id)) map.delete(id);
  }, [rev, tick, push]);
  return null;
}

export function Toasts() {
  const toasts = useLocal((s) => s.toasts);
  const dismiss = useLocal((s) => s.dismissToast);
  useEffect(() => {
    if (!toasts.length) return;
    const id = window.setInterval(() => {
      const now = performance.now();
      for (const t of useLocal.getState().toasts) if (now - t.at > 14000) dismiss(t.id);
    }, 1000);
    return () => window.clearInterval(id);
  }, [toasts.length, dismiss]);
  if (!toasts.length) return null;
  return (
    <div className="toasts" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className={cx('toast', `toast--${t.tone}`)}>
          <button
            type="button"
            className="toast__main"
            onClick={() => {
              const f = findingById(t.findingId);
              if (f) goToFinding(f);
              dismiss(t.id);
            }}
          >
            <span className="toast__title">{t.title}</span>
            <span className="toast__detail">{t.detail}</span>
            <span className="toast__cta micro">Open</span>
          </button>
          <button type="button" className="toast__x" onClick={() => dismiss(t.id)} aria-label="Dismiss">
            <IconClose size={12} />
          </button>
        </div>
      ))}
    </div>
  );
}
