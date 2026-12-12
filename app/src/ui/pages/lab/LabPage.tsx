// OWNER: lab engineer. Test Lab: pick a robot, then tweak a copy of its twin and compare it live with the untouched baseline.
import { useEffect, useState } from 'react';
import { getEngine, getOps, useTick } from '../../../app/runtime';
import { RobotThumb } from '../../../scene';
import type { RobotSim } from '../../../sim/contract';
import { LAYOUT } from '../../../sim/layout';
import { NB, pct } from '../../lib/format';
import { navigate } from '../../lib/router';
import { MODE, PROGRAM, healthTone } from '../../lib/words';
import { IconArrowUpRight, IconBack } from '../../components/Icons';
import { Chip, HealthBar, cx } from '../../components/Primitives';
import { Guard } from '../../components/Guard';
import { LabCtx, useLab } from './context';
import { headline } from './metrics';
import { Results } from './Results';
import { LabContext } from './session';
import { TimeBar } from './TimeBar';
import { Twin } from './Twin';
import { Variables } from './Variables';
import './lab.css';

export interface LabPageProps {
  /** Fleet robot to open the lab on, from the route (#/lab/A2), or null to show the picker. */
  robotId: string | null;
}

export function LabPage({ robotId }: LabPageProps) {
  if (!robotId) return <Picker />;
  return <Room key={robotId} robotId={robotId} />;
}

/* ── Picker ────────────────────────────────────────────────────────────────── */

function short(r: RobotSim): string {
  return r.name.split('·')[0].trim() || r.id;
}

function Picker({ missing }: { missing?: string }) {
  useTick(2);
  const robots = getEngine().robots;
  return (
    <div className="lab-picker">
      <header className="lab-picker__head">
        <h1 className="lab-picker__title">Test Lab</h1>
        <p className="lab-picker__lede">
          Try a change on a copy of a robot before you make it on the real machine: more payload, a weak supply, a hot room, a worn gearbox. Watch load, heat,
          energy, gear life and the controller's reaction against the untouched original. The copy starts in the robot's present condition; the fleet is not
          affected.
        </p>
        {missing && <p className="lab-picker__missing">There is no robot “{missing}” in this plant. Pick one below.</p>}
      </header>
      {LAYOUT.lines.map((line) => {
        const list = robots.filter((r) => r.lineId === line.id);
        if (!list.length) return null;
        return (
          <section key={line.id} className="lab-picker__line">
            <header className="lab-picker__lhead">
              <span className="micro">{line.name}</span>
              <span className="lab-picker__lsub">{line.product}</span>
            </header>
            <div className="lab-picker__grid">
              {list.map((r) => (
                <PickCard key={r.id} r={r} />
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}

function PickCard({ r }: { r: RobotSim }) {
  let health = NaN;
  try {
    health = getOps().robotHealth(r.id);
  } catch {
    health = NaN;
  }
  const m = MODE[r.state.mode] ?? MODE.idle;
  const tone = healthTone(health);
  return (
    <button type="button" className="lab-pick" onClick={() => navigate({ page: 'lab', robotId: r.id })}>
      <span className="lab-pick__pic">
        <Guard label="Robot picture" resetKey={r.id}>
          <RobotThumb robotId={r.id} />
        </Guard>
      </span>
      <span className="lab-pick__body">
        <span className="lab-pick__top">
          <span className="lab-pick__id mono">{r.id}</span>
          <span className="lab-pick__name">{short(r)}</span>
          <Chip tone={m.tone}>{m.short}</Chip>
        </span>
        <span className="lab-pick__model">
          {r.spec.displayName} · {PROGRAM[r.state.task.program] ?? r.state.task.program}
        </span>
        <span className="lab-pick__health">
          <span className="micro">Health</span>
          <HealthBar value={health} />
          <span className={cx('lab-pick__hv', tone !== 'ok' && `t-${tone}`)}>{pct(health)}</span>
        </span>
        <span className="lab-pick__go">
          Open a copy in the lab
          <IconArrowUpRight size={12} />
        </span>
      </span>
    </button>
  );
}

/* ── Room: one open lab ────────────────────────────────────────────────────── */

function Room({ robotId }: { robotId: string }) {
  const [ctx, setCtx] = useState<LabContext | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  useEffect(() => {
    const exists = getEngine().robots.some((r) => r.id === robotId);
    if (!exists) {
      setFailed('missing');
      return;
    }
    let c: LabContext | null = null;
    try {
      c = new LabContext(robotId);
      // Dev handle for scripted screenshots (scripts/shot.mjs --eval "window.__lab…").
      if (import.meta.env.DEV) (window as unknown as Record<string, unknown>).__lab = c;
      setCtx(c);
      setFailed(null);
    } catch (err) {
      console.error('[reef lab] could not open the lab', err);
      setFailed(err instanceof Error ? err.message : String(err));
    }
    return () => {
      c?.dispose();
      setCtx(null);
    };
  }, [robotId]);

  if (failed === 'missing') return <Picker missing={robotId} />;
  if (failed)
    return (
      <div className="lab-fail">
        <span className="micro">Test Lab</span>
        <p>The lab could not open a copy of {robotId}.</p>
        <button type="button" className="linkbtn" onClick={() => navigate({ page: 'lab', robotId: null })}>
          Choose another robot
        </button>
      </div>
    );
  if (!ctx) return <div className="lab lab--opening" />;
  return (
    <LabCtx.Provider value={ctx}>
      <Layout />
    </LabCtx.Provider>
  );
}

function Layout() {
  const ctx = useLab();
  const src = ctx.source;
  const name = short(src);
  const robots = getEngine().robots;
  return (
    <div className="lab">
      <header className="lab-head">
        <button type="button" className="iconbtn iconbtn--s lab-head__back" onClick={() => navigate({ page: 'lab', robotId: null })} title="All robots" aria-label="All robots">
          <IconBack size={14} />
        </button>
        <span className="lab-head__id mono">{src.id}</span>
        <div className="lab-head__titles">
          <div className="lab-head__row">
            <h1 className="lab-head__title">{name}</h1>
            <Chip tone="twin">Lab copy</Chip>
          </div>
          <p className="lab-head__sub">
            <span className="lab-head__model">
              {src.spec.brand} {src.spec.displayName} · {PROGRAM[src.state.task.program] ?? src.state.task.program} · Line{NB}
              {src.lineId}
            </span>
            <span className="lab-head__copy">Testing a copy of {name}. The fleet is not affected.</span>
          </p>
        </div>
        <nav className="lab-head__switch" aria-label="Open another robot">
          {robots.map((r) => (
            <button
              key={r.id}
              type="button"
              className={cx('lab-head__rb mono', r.id === src.id && 'is-on')}
              onClick={() => r.id !== src.id && navigate({ page: 'lab', robotId: r.id })}
              title={`${short(r)} · ${r.spec.displayName}`}
            >
              {r.id}
            </button>
          ))}
        </nav>
      </header>
      <Headline />
      <div className="lab-main">
        <aside className="lab-col lab-col--vars" aria-label="Variables">
          <Guard label="Variables" resetKey={src.id}>
            <Variables />
          </Guard>
        </aside>
        <section className="lab-col lab-col--twin" aria-label="Twin">
          <Twin />
        </section>
        <aside className="lab-col lab-col--results" aria-label="Results">
          <Guard label="Results" resetKey={src.id}>
            <Results />
          </Guard>
        </aside>
      </div>
      <Guard label="Time" resetKey={src.id}>
        <TimeBar />
      </Guard>
    </div>
  );
}

function Headline() {
  const ctx = useLab();
  useTick(2);
  const { parts, note } = headline(ctx);
  const alert = parts.some((p) => p.tone === 'alert');
  const mode = ctx.test.state.mode;
  const stopped = mode === 'protective_stop' || mode === 'fault';
  return (
    <div className={cx('lab-headline', alert && 'is-alert', stopped && 'is-stop', parts.length === 0 && 'is-calm')} aria-live="polite">
      <span className="micro lab-headline__k">What changed</span>
      <p className="lab-headline__text">
        {parts.length === 0
          ? ctx.store.changedKeys().length
            ? 'No clear difference yet. The per-cycle figures follow at the end of this cycle.'
            : 'Nothing yet: the test copy runs like the baseline. Drag a variable or pick a preset.'
          : parts.map((p, i) => (
              <span key={i} className={cx('lab-headline__part', `is-${p.tone}`)}>
                {i === 0 ? p.text[0].toUpperCase() + p.text.slice(1) : p.text}
              </span>
            ))}
      </p>
      {note && <span className="lab-headline__note">{note}</span>}
    </div>
  );
}
