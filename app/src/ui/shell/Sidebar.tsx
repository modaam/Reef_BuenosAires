/** Slim left sidebar: the Ayna lockup, the four pages, the plant at the foot. A toggle collapses it to an icon rail (remembered). */
import { useEffect, useRef } from 'react';
import { getOps, useTick } from '../../app/runtime';
import { LAYOUT } from '../../sim/layout';
import { useLocal } from '../lib/localStore';
import { goFleet, goLab, goMaintenance, goOverview } from '../lib/nav';
import { useRoute, type PageId } from '../lib/router';
import { robots, useRevision } from '../lib/sim';
import { IconFleet, IconKeys, IconLab, IconMaintenance, IconOverview, IconSidebar, Wordmark } from '../components/Icons';
import { cx } from '../components/Primitives';
import { SHORTCUTS } from './keyboard';

const NAV: { page: PageId; label: string; key: string; icon: (p: { size?: number }) => React.ReactElement; go: () => void }[] = [
  { page: 'overview', label: 'Overview', key: 'g o', icon: IconOverview, go: goOverview },
  { page: 'fleet', label: 'Fleet', key: 'g f', icon: IconFleet, go: goFleet },
  { page: 'lab', label: 'Test Lab', key: 'g l', icon: IconLab, go: () => goLab(null) },
  { page: 'maintenance', label: 'Maintenance', key: 'g m', icon: IconMaintenance, go: () => goMaintenance() },
];

export function Sidebar() {
  const route = useRoute();
  useRevision();
  useTick(2);
  const ops = getOps();
  const collapsed = useLocal((s) => s.sidebarCollapsed);
  const setCollapsed = useLocal((s) => s.setSidebarCollapsed);
  const stopped = robots().filter((r) => r.state.mode === 'protective_stop' || r.state.mode === 'fault').length;
  const toPlan = ops.findings.filter((f) => !f.workOrderId).length;
  const running = ops.workOrders.filter((w) => w.status === 'in_progress').length;
  const active = route.page === 'robot' ? 'fleet' : route.page;
  const badge = (p: PageId): { n: number; tone: 'alert' | 'stop' | 'twin' } | null => {
    if (p === 'fleet' && stopped > 0) return { n: stopped, tone: 'stop' };
    if (p === 'maintenance' && toPlan > 0) return { n: toPlan, tone: 'alert' };
    if (p === 'maintenance' && running > 0) return { n: running, tone: 'twin' };
    return null;
  };
  return (
    <aside className="sidebar" aria-label="Main navigation">
      <div className="sidebar__top">
        <button type="button" className="sidebar__brand" onClick={goOverview} title="Ayna · Overview" aria-label="Ayna, overview">
          <Wordmark size={20} tagline />
        </button>
        <button
          type="button"
          className="sidebar__toggle"
          onClick={() => setCollapsed(!collapsed)}
          aria-expanded={!collapsed}
          aria-label={collapsed ? 'Expand the sidebar' : 'Collapse the sidebar'}
          title={collapsed ? 'Expand the sidebar' : 'Collapse the sidebar'}
        >
          <IconSidebar size={16} />
        </button>
      </div>
      <nav className="sidebar__nav">
        {NAV.map((n) => {
          const b = badge(n.page);
          const I = n.icon;
          return (
            <button
              key={n.page}
              type="button"
              className={cx('navitem', active === n.page && 'is-active')}
              onClick={n.go}
              aria-current={active === n.page ? 'page' : undefined}
              title={`${n.label} (${n.key})`}
            >
              <span className="navitem__icon">
                <I size={18} />
              </span>
              <span className="navitem__label">{n.label}</span>
              {b && <span className={cx('navitem__badge', `navitem__badge--${b.tone}`)}>{b.n}</span>}
            </button>
          );
        })}
      </nav>
      <div className="sidebar__foot">
        <Shortcuts />
        <div className="sidebar__plant" title={`${LAYOUT.name} · ${LAYOUT.lines.length} lines · ${LAYOUT.cells.length} robots`}>
          <span className="sidebar__plant-name">{LAYOUT.name}</span>
          <span className="sidebar__plant-sub mono">
            {LAYOUT.lines.length} lines · {LAYOUT.cells.length} robots
          </span>
        </div>
      </div>
    </aside>
  );
}

function Shortcuts() {
  const open = useLocal((s) => s.shortcutsOpen);
  const setOpen = useLocal((s) => s.setShortcutsOpen);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener('pointerdown', onDown);
    return () => window.removeEventListener('pointerdown', onDown);
  }, [open, setOpen]);
  return (
    <div className="keys" ref={ref}>
      {open && (
        <div className="keys__panel" role="dialog" aria-label="Keyboard shortcuts">
          <span className="micro keys__title">Keyboard</span>
          {SHORTCUTS.map((s) => (
            <div key={s.keys} className="keys__row">
              <kbd className="kbd">{s.keys}</kbd>
              <span>{s.what}</span>
            </div>
          ))}
        </div>
      )}
      <button
        type="button"
        className={cx('navitem navitem--quiet', open && 'is-active')}
        onClick={() => setOpen(!open)}
        title="Keyboard shortcuts (?)"
        aria-expanded={open}
      >
        <span className="navitem__icon">
          <IconKeys size={18} />
        </span>
        <span className="navitem__label">Shortcuts</span>
        <kbd className="kbd navitem__kbd">?</kbd>
      </button>
    </div>
  );
}
