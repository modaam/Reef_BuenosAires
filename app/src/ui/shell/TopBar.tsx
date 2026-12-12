/**
 * Top bar, inside the white panel: the breadcrumb (plant first; section and item only on nested pages) on the left,
 * then findings, Ask AI and the plant clock on the right. The plant clock opens time speed, scenarios and resets,
 * so the bar itself stays clean.
 */
import { useRef, useState } from 'react';
import { getEngine, getOps, useTick } from '../../app/runtime';
import { useUi } from '../../app/uiStore';
import type { Finding } from '../../sim/contract';
import { LAYOUT } from '../../sim/layout';
import { clockParts, elapsed } from '../lib/format';
import { useLocal } from '../lib/localStore';
import { goMaintenance, goToFinding } from '../lib/nav';
import { routeToHash, useRoute, type Route } from '../lib/router';
import { findingById, robotById, robotShort, sortFindings, useRevision, workOrderById } from '../lib/sim';
import { STAGE } from '../lib/words';
import { windowText } from '../blocks/findings';
import { IconBell, IconChat, IconChevronDown, IconClock, IconPause, IconPlay, IconSlash } from '../components/Icons';
import { Seg, StageBadge, cx } from '../components/Primitives';
import { useAsk } from '../ask/store';
import { Popover } from './Popover';

export function TopBar() {
  return (
    <header className="topbar">
      <Crumbs />
      <div className="topbar__spacer" />
      <div className="topbar__actions">
        <FindingsMenu />
        <AskButton />
        <DemoMenu />
      </div>
    </header>
  );
}

/* ── Breadcrumb ────────────────────────────────────────────────────────────── */

type Crumb = { label: string; to?: Route; title?: string };

function crumbsFor(route: Route): Crumb[] {
  const plant: Crumb = { label: LAYOUT.name, to: { page: 'overview' }, title: `${LAYOUT.name} · ${LAYOUT.lines.length} lines · ${LAYOUT.cells.length} robots` };
  switch (route.page) {
    case 'overview':
    case 'fleet':
      return [plant];
    case 'robot': {
      const r = robotById(route.robotId);
      return [plant, { label: 'Fleet', to: { page: 'fleet' } }, { label: r ? robotShort(r) : route.robotId }];
    }
    case 'lab': {
      if (!route.robotId) return [plant];
      const r = robotById(route.robotId);
      return [plant, { label: 'Test Lab', to: { page: 'lab', robotId: null } }, { label: r ? robotShort(r) : route.robotId }];
    }
    case 'maintenance': {
      const section: Crumb = { label: 'Maintenance', to: { page: 'maintenance', findingId: null, workOrderId: null } };
      if (route.findingId) {
        const f = findingById(route.findingId);
        return [plant, section, { label: f ? f.title : 'Finding' }];
      }
      if (route.workOrderId) {
        const w = workOrderById(route.workOrderId);
        const r = w ? robotById(w.robotId) : undefined;
        return [plant, section, { label: w ? `Work order, ${robotShort(r)}` : 'Work order' }];
      }
      return [plant];
    }
  }
}

/** Plant first; on nested pages the section and the item. Every crumb but the current item is a link. */
function Crumbs() {
  const route = useRoute();
  useRevision();
  const crumbs = crumbsFor(route);
  const nested = crumbs.length > 1;
  return (
    <nav className="tcrumbs" aria-label="Breadcrumb">
      <ol className="tcrumbs__list">
        {crumbs.map((c, i) => {
          const last = i === crumbs.length - 1;
          return (
            <li key={i} className={cx('tcrumbs__item', last && 'is-last')}>
              {i > 0 && <IconSlash size={14} className="tcrumbs__sep" />}
              {c.to && !(last && nested) ? (
                <a className={cx('tcrumb', last && 'is-current')} href={routeToHash(c.to)} title={c.title}>
                  {c.label}
                </a>
              ) : (
                <span className={cx('tcrumb', last && 'is-current')} aria-current={last ? 'page' : undefined} title={c.label}>
                  {c.label}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

/* ── Findings ──────────────────────────────────────────────────────────────── */

function FindingsMenu() {
  useRevision();
  useTick(2);
  const open = useLocal((s) => s.findingsMenuOpen);
  const setOpen = useLocal((s) => s.setFindingsMenuOpen);
  const list = sortFindings(getOps().findings);
  const worst = list[0];
  const btn = useRef<HTMLButtonElement>(null);
  const label = list.length === 0 ? 'No open findings' : `${list.length} open ${list.length === 1 ? 'finding' : 'findings'}`;
  return (
    <div className="popwrap">
      <button
        ref={btn}
        type="button"
        className={cx('barbtn barbtn--icon', open && 'is-open')}
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={`Findings: ${label}`}
        title={label}
      >
        <IconBell size={16} />
        {worst && <span className={cx('countpill', `countpill--${STAGE[worst.stage].tone}`)}>{list.length}</span>}
      </button>
      <Popover open={open} onClose={() => setOpen(false)} anchor={btn} label="Open findings" className="pop--findings">
        <div className="pop__head">
          <span className="pop__title">Open findings</span>
          <a
            className="linkbtn"
            href="#/maintenance"
            onClick={(e) => {
              e.preventDefault();
              setOpen(false);
              goMaintenance();
            }}
          >
            View all
          </a>
        </div>
        {list.length === 0 ? (
          <p className="pop__empty">No open findings. Every robot matches its twin.</p>
        ) : (
          <div className="pop__list">
            {list.map((f) => {
              const r = robotById(f.robotId);
              return (
                <button
                  key={f.id}
                  type="button"
                  role="menuitem"
                  className="fitem"
                  onClick={() => {
                    setOpen(false);
                    goToFinding(f);
                  }}
                >
                  <span className="fitem__main">
                    <span className="fitem__title">{f.title}</span>
                    <span className="fitem__sub">
                      {robotShort(r)}
                      {f.stage !== 'failed' && ` · ${whenText(f)}`}
                    </span>
                  </span>
                  <StageBadge stage={f.stage} />
                </button>
              );
            })}
          </div>
        )}
      </Popover>
    </div>
  );
}

/** "failure in 2–3 weeks", or the plain prediction word ("Stable for now", "Not predictable"). */
function whenText(f: Finding): string {
  const w = windowText(f);
  return /^(in|within) /.test(w) ? `failure ${w}` : w;
}

/* ── Ask AI ────────────────────────────────────────────────────────────────── */

/** The one way into the assistant: opens the side panel, about the robot on screen when there is one. */
function AskButton() {
  const route = useRoute();
  const open = useAsk((s) => s.open);
  return (
    <button
      type="button"
      className={cx('btn btn--secondary barbtn--ask', open && 'is-open')}
      aria-pressed={open}
      onClick={() => (open ? useAsk.getState().close() : useAsk.getState().openPanel(route.page === 'robot' ? route.robotId : null))}
    >
      <IconChat size={16} />
      <span>Ask AI</span>
    </button>
  );
}

/* ── Plant clock menu: plant time, speed, scenarios, resets ─────────────────── */

const SPEEDS: { value: number; label: string; title: string }[] = [
  { value: 1, label: 'Live', title: 'Real time' },
  { value: 60, label: '1 min/s', title: 'One plant minute per second' },
  { value: 3600, label: '1 h/s', title: 'One plant hour per second' },
  { value: 86400, label: '1 day/s', title: 'One plant day per second' },
];

function speedLabel(scale: number): string {
  const s = SPEEDS.find((x) => Math.abs(x.value - scale) < 1e-6);
  return s ? s.label : `${Math.round(scale)}×`;
}

function DemoMenu() {
  useTick(4);
  useRevision();
  const [open, setOpen] = useState(false);
  const btn = useRef<HTMLButtonElement>(null);
  const engine = getEngine();
  const { paused, timeScale, simHours } = engine.clock;
  const c = clockParts(simHours);
  return (
    <div className="popwrap">
      <button
        ref={btn}
        type="button"
        className={cx('btn btn--secondary demobtn', open && 'is-open')}
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-haspopup="dialog"
        title="Plant time, speed and scenarios"
        aria-label={`Plant time ${c.hm}, ${paused ? 'paused' : speedLabel(timeScale)}. Speed and scenarios`}
      >
        <IconClock size={14} className="demobtn__icon" />
        <span className="demobtn__time">{c.hm}</span>
        <span className={cx('demobtn__speed', paused && 'is-paused')}>{paused ? 'Paused' : speedLabel(timeScale)}</span>
        <IconChevronDown size={12} className="demobtn__chev" />
      </button>
      <Popover open={open} onClose={() => setOpen(false)} anchor={btn} role="dialog" label="Plant time and scenarios" className="pop--demo">
        <DemoPanel close={() => setOpen(false)} />
      </Popover>
    </div>
  );
}

function DemoPanel({ close }: { close: () => void }) {
  useTick(5);
  useRevision();
  const engine = getEngine();
  const ops = getOps();
  const { paused, timeScale, simHours } = engine.clock;
  const c = clockParts(simHours);
  const current = SPEEDS.find((s) => Math.abs(s.value - timeScale) < 1e-6)?.value ?? null;
  const scenariosOpen = useUi((s) => s.scenariosOpen);
  const asked = useAsk((s) => s.turns.length);
  const [confirm, setConfirm] = useState(false);
  const active = ops.active.length;
  const nothingToReset = active === 0 && ops.findings.length === 0 && ops.workOrders.every((w) => w.status === 'done');
  return (
    <>
      <div className="demo__clock">
        <div className="demo__clock-main">
          <span className="demo__time">{c.time}</span>
          <span className="demo__date">
            {c.day} {c.date}
          </span>
        </div>
        <span className="demo__elapsed">Plant time, {elapsed(simHours)} since start</span>
      </div>
      <div className="demo__speed">
        <button
          type="button"
          className="iconbtn demo__play"
          onClick={() => engine.setPaused(!paused)}
          aria-label={paused ? 'Resume' : 'Pause'}
          title={paused ? 'Resume (Space)' : 'Pause (Space)'}
        >
          {paused ? <IconPlay size={14} /> : <IconPause size={14} />}
        </button>
        <Seg
          size="s"
          label="Time speed"
          value={current}
          onChange={(v) => {
            engine.setTimeScale(v);
            if (engine.clock.paused) engine.setPaused(false);
          }}
          options={SPEEDS.map((s) => ({ value: s.value, label: s.label, title: s.title }))}
        />
      </div>
      <div className="pop__sep" />
      <button
        type="button"
        className="pop__item"
        onClick={() => {
          close();
          useUi.getState().setScenariosOpen(!scenariosOpen);
        }}
      >
        <span className="pop__item-text">{scenariosOpen ? 'Close failure scenarios' : 'Failure scenarios'}</span>
        {active > 0 && <span className="pop__item-meta">{active} running</span>}
        <kbd className="kbd">S</kbd>
      </button>
      <div className="pop__sep" />
      {!confirm ? (
        <button type="button" className="pop__item" disabled={nothingToReset} onClick={() => setConfirm(true)}>
          <span className="pop__item-text">Reset the plant</span>
        </button>
      ) : (
        <div className="demo__confirm" role="group" aria-label="Reset the plant">
          <p>Stop every scenario and restore all robots, the supply and the room?</p>
          <div className="demo__confirm-actions">
            <button type="button" className="btn btn--s btn--ghost" onClick={() => setConfirm(false)}>
              Cancel
            </button>
            <button
              type="button"
              className="btn btn--s btn--danger"
              onClick={() => {
                ops.resetAll();
                setConfirm(false);
              }}
            >
              Reset
            </button>
          </div>
        </div>
      )}
      <button type="button" className="pop__item" disabled={asked === 0} onClick={() => useAsk.getState().clear()}>
        <span className="pop__item-text">Clear the Ask AI conversation</span>
      </button>
    </>
  );
}
