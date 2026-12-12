/** Top bar: the Ayna lockup, page title / breadcrumb, then date, time and place. Everything else (time controls, fleet status, Scenarios, findings) is in the controls menu. */
import { useEffect, useRef } from 'react';
import { getEngine, getOps, useTick } from '../../app/runtime';
import { useUi } from '../../app/uiStore';
import { clockParts, elapsed } from '../lib/format';
import { LAYOUT } from '../../sim/layout';
import { useLocal } from '../lib/localStore';
import { goFleet, goLab, goMaintenance, goOverview, goRobot, goToFinding } from '../lib/nav';
import { useRoute, type Route } from '../lib/router';
import { findingById, robotById, robotShort, robots, sortFindings, useRevision, workOrderById } from '../lib/sim';
import { STAGE, type Tone } from '../lib/words';
import { modeCounts } from '../blocks/plant';
import { StageTag, windowText } from '../blocks/findings';
import { IconChevron, IconPause, IconPlay, IconSettings, Wordmark } from '../components/Icons';
import { Dot, Seg, cx } from '../components/Primitives';
import { useAsk } from '../ask/store';
import { Toasts } from './Notify';

export function TopBar() {
  // The Overview greets the user itself; its name in the bar would only repeat the sidebar.
  const onOverview = useRoute().page === 'overview';
  return (
    <header className="topbar">
      <button type="button" className="topbar__brand" onClick={goOverview} title="Ayna · Overview" aria-label="Ayna, overview">
        <Wordmark size={20} tagline />
      </button>
      {!onOverview && (
        <>
          <span className="topbar__rule" />
          <PageCrumbs />
        </>
      )}
      <div className="topbar__spacer" />
      <SimClock />
      <span className="topbar__rule" />
      <span className="topbar__place" title={`${LAYOUT.name} · ${LAYOUT.lines.length} lines · ${LAYOUT.cells.length} robots`}>
        {LAYOUT.name}
      </span>
      <AskButton />
      <ControlsMenu />
    </header>
  );
}

/* ── Ask AI ────────────────────────────────────────────────────────────────── */

/** The one way into the assistant: opens the side panel, about the robot on screen when there is one. */
function AskButton() {
  const route = useRoute();
  const open = useAsk((s) => s.open);
  return (
    <button
      type="button"
      className={cx('askbtn', open && 'is-open')}
      aria-pressed={open}
      onClick={() => (open ? useAsk.getState().close() : useAsk.getState().openPanel(route.page === 'robot' ? route.robotId : null))}
    >
      <span className="askorb" aria-hidden="true" />
      Ask AI
    </button>
  );
}

/* ── Title / breadcrumb ────────────────────────────────────────────────────── */

const TAB_LABEL: Record<string, string> = {
  summary: 'Summary',
  twin: '3D twin',
  signals: 'Signals',
  health: 'Health',
  maintenance: 'Maintenance',
  costs: 'Costs',
};

function crumbsFor(route: Route): { label: string; onClick?: () => void }[] {
  switch (route.page) {
    case 'overview':
      return [{ label: 'Overview' }];
    case 'fleet':
      return [{ label: 'Fleet' }];
    case 'robot': {
      const r = robotById(route.robotId);
      return [
        { label: 'Fleet', onClick: goFleet },
        { label: r ? robotShort(r) : route.robotId, onClick: () => goRobot(route.robotId, 'summary') },
        { label: TAB_LABEL[route.tab] ?? route.tab },
      ];
    }
    case 'lab': {
      if (!route.robotId) return [{ label: 'Test Lab' }];
      const r = robotById(route.robotId);
      return [{ label: 'Test Lab', onClick: () => goLab(null) }, { label: r ? robotShort(r) : route.robotId }];
    }
    case 'maintenance': {
      if (route.findingId) {
        const f = findingById(route.findingId);
        return [{ label: 'Maintenance', onClick: () => goMaintenance() }, { label: f ? f.title : 'Finding' }];
      }
      if (route.workOrderId) {
        const w = workOrderById(route.workOrderId);
        return [{ label: 'Maintenance', onClick: () => goMaintenance() }, { label: w ? `Work order · ${w.robotId}` : 'Work order' }];
      }
      return [{ label: 'Maintenance' }];
    }
  }
}

function PageCrumbs() {
  const route = useRoute();
  useRevision();
  const crumbs = crumbsFor(route);
  return (
    <nav className="pcrumbs" aria-label="Breadcrumb">
      {crumbs.map((c, i) => {
        const last = i === crumbs.length - 1;
        return (
          <span key={i} className="pcrumbs__item">
            {i > 0 && <IconChevron size={12} className="pcrumbs__sep" />}
            {last || !c.onClick ? (
              <span className={cx('pcrumb', last && 'is-current')} aria-current={last ? 'page' : undefined}>
                {c.label}
              </span>
            ) : (
              <button type="button" className="pcrumb" onClick={c.onClick}>
                {c.label}
              </button>
            )}
          </span>
        );
      })}
    </nav>
  );
}

/* ── Clock and time ────────────────────────────────────────────────────────── */

function SimClock() {
  useTick(5);
  const clock = getEngine().clock;
  const c = clockParts(clock.simHours);
  return (
    <div className="clock" title={`Plant time · ${elapsed(clock.simHours)} since start`}>
      <span className="clock__date">
        {c.day} {c.date}
      </span>
      <span className="clock__day">{c.day}</span>
      <span className="clock__time">{c.time}</span>
      <span className="clock__elapsed mono">+{elapsed(clock.simHours)}</span>
    </div>
  );
}

const SPEEDS: { value: number; label: string; title: string }[] = [
  { value: 1, label: 'Live', title: 'Real time' },
  { value: 60, label: '1 min/s', title: 'One plant minute per second' },
  { value: 3600, label: '1 h/s', title: 'One plant hour per second' },
  { value: 86400, label: '1 day/s', title: 'One plant day per second' },
];

function TimeControls() {
  useTick(4);
  const engine = getEngine();
  const { paused, timeScale } = engine.clock;
  const current = SPEEDS.find((s) => Math.abs(s.value - timeScale) < 1e-6)?.value ?? null;
  return (
    <div className="timectl">
      <button
        type="button"
        className={cx('iconbtn', paused && 'is-paused')}
        onClick={() => engine.setPaused(!paused)}
        title={paused ? 'Resume (Space)' : 'Pause (Space)'}
        aria-label={paused ? 'Resume' : 'Pause'}
      >
        {paused ? <IconPlay /> : <IconPause />}
      </button>
      <Seg
        size="s"
        label="Time speed"
        value={current}
        onChange={(v) => {
          engine.setTimeScale(v);
          if (engine.clock.paused) engine.setPaused(false);
        }}
        options={SPEEDS.map((s) => ({ value: s.value, label: <span className="mono">{s.label}</span>, title: s.title }))}
      />
    </div>
  );
}

/* ── Fleet status ──────────────────────────────────────────────────────────── */

function PlantStatus() {
  useTick(3);
  const c = modeCounts(robots());
  const items: { n: number; label: string; tone: Tone }[] = [
    { n: c.running, label: 'running', tone: 'ok' },
    { n: c.reduced, label: 'reduced', tone: 'warn' },
    { n: c.stopped, label: 'stopped', tone: 'stop' },
    { n: c.service, label: 'in service', tone: 'twin' },
  ];
  return (
    <button type="button" className="pstatus" aria-label="Fleet status" onClick={goFleet} title="Open the fleet">
      {items.map((it) => (
        <span key={it.label} className={cx('pstatus__item', it.n === 0 && 'is-zero', it.n > 0 && it.tone !== 'ok' && `pstatus__item--${it.tone}`)}>
          <Dot tone={it.n === 0 ? 'off' : it.tone} />
          <span className="pstatus__n">{it.n}</span>
          <span className="pstatus__label">{it.label}</span>
        </span>
      ))}
    </button>
  );
}

/* ── Controls menu: time, fleet status, Scenarios, findings ────────────────── */

function ControlsMenu() {
  useRevision();
  useTick(2);
  const open = useLocal((s) => s.findingsMenuOpen);
  const setOpen = useLocal((s) => s.setFindingsMenuOpen);
  const pulse = useLocal((s) => s.findingPulse);
  const list = sortFindings(getOps().findings);
  const worst = list[0];
  const tone: Tone = !worst ? 'off' : STAGE[worst.stage].tone;
  const ref = useRef<HTMLDivElement>(null);
  const btn = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener('pointerdown', onDown);
    return () => window.removeEventListener('pointerdown', onDown);
  }, [open, setOpen]);

  useEffect(() => {
    if (!pulse || !btn.current) return;
    const el = btn.current;
    el.classList.remove('is-pulsing');
    void el.offsetWidth;
    el.classList.add('is-pulsing');
  }, [pulse]);

  return (
    <div className="bell" ref={ref}>
      <button
        ref={btn}
        type="button"
        className={cx('bell__btn ctl__btn', list.length > 0 && `bell__btn--${tone}`, open && 'is-open')}
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label="Controls and findings"
        title="Controls and findings"
      >
        <IconSettings size={16} />
        {list.length > 0 && <span className="bell__n has">{list.length}</span>}
      </button>
      {open && (
        <div className="menu bell__menu ctl" role="menu">
          <div className="ctl__row">
            <span className="micro">Time</span>
            <TimeControls />
          </div>
          <div className="ctl__row">
            <span className="micro">Robots</span>
            <PlantStatus />
          </div>
          <div className="ctl__row" onClick={() => setOpen(false)}>
            <span className="micro">Failure scenarios</span>
            <ScenariosButton />
          </div>
          <div className="menu__head">
            <span className="micro">Open findings</span>
            <button type="button" className="linkbtn" onClick={() => (setOpen(false), goMaintenance())}>
              All in Maintenance
            </button>
          </div>
          {list.length === 0 && <div className="menu__empty">No open findings. Every robot matches its twin.</div>}
          {list.map((f) => {
            const r = robotById(f.robotId);
            return (
              <button
                key={f.id}
                type="button"
                role="menuitem"
                className="menu__item frow"
                onClick={() => {
                  setOpen(false);
                  goToFinding(f);
                }}
              >
                <StageTag f={f} />
                <span className="frow__main">
                  <span className="frow__title">{f.title}</span>
                  <span className="frow__sub">
                    {robotShort(r)} · {f.robotId}
                    {f.confirmed ? ' · confirmed' : ''}
                    {f.workOrderId ? ' · work order' : ''}
                  </span>
                </span>
                <span className="frow__win mono">{windowText(f)}</span>
              </button>
            );
          })}
        </div>
      )}
      <Toasts />
    </div>
  );
}

/* ── Scenarios ─────────────────────────────────────────────────────────────── */

function ScenariosButton() {
  useRevision();
  const open = useUi((s) => s.scenariosOpen);
  const setOpen = useUi((s) => s.setScenariosOpen);
  const n = getOps().active.length;
  return (
    <button type="button" className={cx('scenbtn', open && 'is-open')} onClick={() => setOpen(!open)} aria-pressed={open} title="Scenarios (S)">
      <span>Scenarios</span>
      {n > 0 && <span className="scenbtn__n">{n} active</span>}
      <kbd className="kbd kbd--inv">S</kbd>
    </button>
  );
}
