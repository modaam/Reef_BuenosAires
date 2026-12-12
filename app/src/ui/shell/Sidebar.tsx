/**
 * Left sidebar on the grey shell: the Ayna lockup, the four pages, and at the foot the shortcuts list and the
 * collapse toggle. Collapsed, it is a 56 px icon rail with tooltips (the choice is remembered).
 */
import { useRef, type ReactElement } from 'react';
import { getOps, useTick } from '../../app/runtime';
import type { Finding } from '../../sim/contract';
import { useLocal } from '../lib/localStore';
import { goFleet, goLab, goMaintenance, goOverview } from '../lib/nav';
import { useRoute, type PageId } from '../lib/router';
import { robots, sortFindings, useRevision } from '../lib/sim';
import { STAGE, type Tone } from '../lib/words';
import { IconFleet, IconKeys, IconLab, IconMaintenance, IconOverview, IconSidebar, Wordmark } from '../components/Icons';
import { cx } from '../components/Primitives';
import { NAV_KEYS, SHORTCUT_GROUPS } from './keyboard';
import { Popover } from './Popover';

const NAV: { page: PageId; label: string; icon: (p: { size?: number }) => ReactElement; go: () => void }[] = [
  { page: 'overview', label: 'Overview', icon: IconOverview, go: goOverview },
  { page: 'fleet', label: 'Fleet', icon: IconFleet, go: goFleet },
  { page: 'lab', label: 'Test Lab', icon: IconLab, go: () => goLab(null) },
  { page: 'maintenance', label: 'Maintenance', icon: IconMaintenance, go: () => goMaintenance() },
];

type Badge = { n: number; tone: Tone; title: string };

/** Worst stage among findings, as a status tone. */
function worstTone(list: Finding[]): Tone {
  const w = sortFindings(list)[0];
  return w ? STAGE[w.stage].tone : 'off';
}

export function Sidebar() {
  const route = useRoute();
  useRevision();
  useTick(2);
  const ops = getOps();
  const collapsed = useLocal((s) => s.sidebarCollapsed);
  const setCollapsed = useLocal((s) => s.setSidebarCollapsed);
  const stopped = robots().filter((r) => r.state.mode === 'protective_stop' || r.state.mode === 'fault').length;
  const toPlan = ops.findings.filter((f) => !f.workOrderId);
  const running = ops.workOrders.filter((w) => w.status === 'in_progress').length;
  const active = route.page === 'robot' ? 'fleet' : route.page;

  const badge = (p: PageId): Badge | null => {
    if (p === 'fleet' && stopped > 0) return { n: stopped, tone: 'stop', title: `${stopped} stopped` };
    if (p === 'maintenance' && toPlan.length > 0)
      return { n: toPlan.length, tone: worstTone(toPlan), title: `${toPlan.length} ${toPlan.length === 1 ? 'finding' : 'findings'} to plan` };
    if (p === 'maintenance' && running > 0) return { n: running, tone: 'off', title: `${running} work ${running === 1 ? 'order' : 'orders'} in progress` };
    return null;
  };

  return (
    <aside className="sidebar" aria-label="Main navigation">
      <div className="sidebar__top">
        <button type="button" className="sidebar__brand" onClick={goOverview} aria-label="Ayna, go to Overview">
          <Wordmark size={16} />
        </button>
      </div>
      <nav className="sidebar__nav">
        {NAV.map((n) => {
          const b = badge(n.page);
          const I = n.icon;
          const on = active === n.page;
          return (
            <button
              key={n.page}
              type="button"
              className={cx('navitem', on && 'is-active')}
              onClick={n.go}
              aria-current={on ? 'page' : undefined}
              aria-label={collapsed ? (b ? `${n.label}, ${b.title}` : n.label) : undefined}
            >
              <span className="navitem__icon">
                <I size={16} />
              </span>
              <span className="navitem__label">{n.label}</span>
              {b && (
                <span className={cx('navitem__badge', `navitem__badge--${b.tone}`)} title={b.title}>
                  {b.n}
                </span>
              )}
              {collapsed && <Tip label={n.label} keys={NAV_KEYS[n.page]} />}
            </button>
          );
        })}
      </nav>
      <div className="sidebar__foot">
        <Shortcuts rail={collapsed} />
        <button
          type="button"
          className="navitem navitem--foot"
          onClick={() => setCollapsed(!collapsed)}
          aria-expanded={!collapsed}
          aria-label={collapsed ? 'Expand the sidebar' : 'Collapse the sidebar'}
        >
          <span className="navitem__icon">
            <IconSidebar size={16} />
          </span>
          <span className="navitem__label">Collapse</span>
          {collapsed && <Tip label="Expand the sidebar" />}
        </button>
      </div>
    </aside>
  );
}

/** Rail tooltip: the page name (and its shortcut) beside the icon. Shown on hover or keyboard focus. */
function Tip({ label, keys }: { label: string; keys?: string[] }) {
  return (
    <span className="railtip" role="tooltip" aria-hidden="true">
      {label}
      {keys && (
        <span className="railtip__keys">
          {keys.map((k) => (
            <kbd key={k} className="kbd kbd--inv">
              {k}
            </kbd>
          ))}
        </span>
      )}
    </span>
  );
}

function Shortcuts({ rail }: { rail: boolean }) {
  const open = useLocal((s) => s.shortcutsOpen);
  const setOpen = useLocal((s) => s.setShortcutsOpen);
  const btn = useRef<HTMLButtonElement>(null);
  return (
    <div className="keys">
      <button
        ref={btn}
        type="button"
        className={cx('navitem navitem--foot', open && 'is-open')}
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label="Keyboard shortcuts"
      >
        <span className="navitem__icon">
          <IconKeys size={16} />
        </span>
        <span className="navitem__label">Shortcuts</span>
        <kbd className="kbd navitem__kbd">?</kbd>
        {rail && !open && <Tip label="Keyboard shortcuts" keys={['?']} />}
      </button>
      <Popover open={open} onClose={() => setOpen(false)} anchor={btn} origin="bottom left" role="dialog" label="Keyboard shortcuts" className="keys__pop">
        <div className="pop__head">
          <span className="pop__title">Keyboard shortcuts</span>
        </div>
        {SHORTCUT_GROUPS.map((g) => (
          <div key={g.title} className="keys__group">
            <span className="pop__label">{g.title}</span>
            {g.items.map((s) => (
              <div key={s.what} className="keys__row">
                <span className="keys__what">{s.what}</span>
                <span className="keys__keys">
                  {s.keys.map((k, i) => (
                    <span key={k} className="keys__key">
                      {i > 0 && s.sequence && <span className="keys__then">then</span>}
                      <kbd className="kbd">{k}</kbd>
                    </span>
                  ))}
                </span>
              </div>
            ))}
          </div>
        ))}
      </Popover>
    </div>
  );
}
