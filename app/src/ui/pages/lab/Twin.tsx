/**
 * Centre column: the 3D twin of the test copy with the untouched baseline as a blue ghost, compact view
 * controls, the controller status strip (mode, speed scaling, maker code, reset) and a drawer with
 * live traces and the lab's controller log.
 */
import { useEffect } from 'react';
import { useTick } from '../../../app/runtime';
import { useUi, type ViewMode } from '../../../app/uiStore';
import { RobotStage } from '../../../scene';
import type { RobotSim } from '../../../sim/contract';
import { LiveTraces, type TraceRow } from '../../charts/LiveTraces';
import { NB, elapsed, num } from '../../lib/format';
import { MODE, STOP_REASON } from '../../lib/words';
import { IconChevronDown, IconExplode, IconRecentre } from '../../components/Icons';
import { Button, Code, Dot, Seg, cx } from '../../components/Primitives';
import { Guard } from '../../components/Guard';
import { useLab, useLabRev } from './context';
import { resetController } from './actions';

export function Twin() {
  const ctx = useLab();
  const testId = ctx.test.id;
  const baseId = ctx.base.id;
  const ghost = ctx.view((s) => s.ghost);
  useJointSync(testId);
  return (
    <div className="lab-twin">
      <div className="lab-stage">
        <Guard label="3D twin" resetKey={testId}>
          <RobotStage robotId={testId} ghostRobotId={ghost ? baseId : null} />
        </Guard>
        <ViewControls />
        <div className="lab-stage__legend mono">
          <span className="lab-stage__lt">Test copy</span>
          {ghost && <span className="lab-stage__lb">Baseline · ghost</span>}
        </div>
      </div>
      <StatusStrip />
      <Drawer />
    </div>
  );
}

/**
 * Keep the lab's joint and the 3D view in step. The camera follows a joint only after an explicit pick
 * (selector, joint row, preset, or a click on the robot); otherwise it frames the whole robot.
 */
function useJointSync(testId: string) {
  const ctx = useLab();
  useEffect(() => {
    const push = () => {
      const v = ctx.view.getState();
      const j = v.focus && v.joint >= 0 ? v.joint : null;
      const s = useUi.getState();
      if (s.robotId === testId && s.joint === j) return;
      useUi.setState({ robotId: testId, lineId: null, joint: j, component: null, findingId: null, workOrderId: null });
    };
    // The view mode and explode state are shared with the Robot page: give them back on the way out.
    const saved = { viewMode: useUi.getState().viewMode, exploded: useUi.getState().exploded };
    push();
    const offA = ctx.view.subscribe((s, p) => {
      if (s.joint !== p.joint || s.focus !== p.focus) push();
    });
    const offB = useUi.subscribe((s, p) => {
      if (s.robotId !== testId || s.joint === p.joint) return;
      const v = ctx.view.getState();
      if (s.joint === null) {
        if (v.focus) ctx.view.setState({ focus: false });
      } else if (s.joint !== v.joint || !v.focus) ctx.view.setState({ joint: s.joint, focus: true });
    });
    return () => {
      offA();
      offB();
      const s = useUi.getState();
      if (s.robotId === testId) useUi.setState({ robotId: null, joint: null, component: null });
      useUi.setState(saved);
    };
  }, [ctx, testId]);
}

function ViewControls() {
  const ctx = useLab();
  const mode = useUi((s) => s.viewMode);
  const exploded = useUi((s) => s.exploded);
  const ghost = ctx.view((s) => s.ghost);
  return (
    <div className="lab-stage__controls">
      <Seg<ViewMode>
        size="s"
        label="View"
        value={mode}
        onChange={(v) => useUi.getState().setViewMode(v)}
        options={[
          { value: 'solid', label: 'Solid' },
          { value: 'twin', label: 'Twin' },
          { value: 'heat', label: 'Heat' },
        ]}
      />
      <button type="button" className={cx('lab-vbtn', exploded && 'is-on')} onClick={() => useUi.getState().toggleExploded()} aria-pressed={exploded} title="Explode the selected joint">
        <IconExplode size={14} />
        <span>Explode</span>
      </button>
      <button type="button" className={cx('lab-vbtn', ghost && 'is-on is-twin')} onClick={() => ctx.view.setState({ ghost: !ghost })} aria-pressed={ghost} title="Show the untouched baseline as a blue ghost">
        <span className="lab-vbtn__ghost" aria-hidden="true" />
        <span>Ghost</span>
      </button>
      <button
        type="button"
        className="lab-vbtn"
        onClick={() => {
          ctx.view.setState({ focus: false });
          useUi.getState().reframe();
        }}
        title="Frame the whole robot again"
      >
        <IconRecentre size={14} />
        <span>Recentre</span>
      </button>
    </div>
  );
}

/* ── Status strip ──────────────────────────────────────────────────────────── */

function StatusStrip() {
  const ctx = useLab();
  useTick(4);
  const note = ctx.view((s) => s.resetNote);
  const s = ctx.session;
  if (!s) return null;
  const t = s.test;
  const st = t.state;
  const m = MODE[st.mode] ?? MODE.idle;
  const stopped = st.mode === 'protective_stop' || st.mode === 'fault';
  const off = st.mode === 'powered_off' || st.mode === 'idle';
  const codes = ctx.codes();
  const reason = st.stopReason ? STOP_REASON[st.stopReason] : null;
  const where = st.stopJoint >= 0 ? t.spec.joints[st.stopJoint]?.label : null;
  const bm = MODE[s.baseline.state.mode] ?? MODE.idle;
  return (
    <div className={cx('lab-status', stopped && 'is-stop', st.mode === 'reduced' && 'is-reduced', off && 'is-off')}>
      <div className="lab-status__main">
        <span className="lab-status__mode">
          <Dot tone={m.tone} />
          <span className="lab-status__word">{m.label}</span>
        </span>
        {(stopped || reason) && reason && (
          <span className="lab-status__why">
            {reason}
            {where ? ` · ${where}` : ''}
          </span>
        )}
        {!stopped && (
          <span className="lab-status__speed mono">
            controller speed{' '}
            <b className={cx(st.speedScale < 0.97 && 't-warn')}>
              {num(st.speedScale * 100, 0)}
              {NB}%
            </b>
          </span>
        )}
        <span className="lab-status__codes">
          {codes.slice(0, 2).map((c) => (
            <Code key={c.code} code={c.code} text={c.text} />
          ))}
        </span>
        <span className="lab-status__base mono" title="The untouched baseline copy">
          <span className="lab-status__bdot" />
          baseline {bm.short.toLowerCase()}
        </span>
        {(stopped || off) && (
          <Button size="s" variant={stopped ? 'primary' : 'secondary'} onClick={() => resetController(ctx)}>
            Reset controller
          </Button>
        )}
      </div>
      {note && (stopped || off || note.startsWith('Controller reset')) && <p className="lab-status__note">{note}</p>}
    </div>
  );
}

/* ── Drawer: live traces + controller log ──────────────────────────────────── */

function Drawer() {
  const ctx = useLab();
  const open = ctx.view((s) => s.traces);
  const joint = ctx.view((s) => s.joint);
  useLabRev();
  const n = ctx.events.length;
  return (
    <div className={cx('lab-drawer', open && 'is-open')}>
      <button type="button" className="lab-drawer__head" onClick={() => ctx.view.setState({ traces: !open })} aria-expanded={open}>
        <span className="micro">Live traces · test vs baseline</span>
        <span className="lab-drawer__meta mono">{joint >= 0 ? ctx.m.spec.joints[joint].tag : 'all joints'} · 10 s</span>
        <span className="lab-drawer__log mono">{n ? `${n} controller event${n > 1 ? 's' : ''}` : 'no controller events'}</span>
        <IconChevronDown size={14} className="lab-drawer__chev" />
      </button>
      {open && (
        <div className="lab-drawer__body">
          <Traces />
          <EventLog />
        </div>
      )}
    </div>
  );
}

function Traces() {
  const ctx = useLab();
  const sel = ctx.view((s) => s.joint);
  const j = sel >= 0 ? sel : 1;
  const abb = ctx.m.abb;
  const t = () => ctx.session?.test as RobotSim | undefined;
  const b = () => ctx.session?.baseline as RobotSim | undefined;
  const rows: TraceRow[] = [
    {
      key: `i${j}`,
      label: `Current ${ctx.m.spec.joints[j].tag}`,
      unit: 'A',
      dp: 1,
      minSpan: 0.5,
      refLabel: 'baseline',
      get: () => ({ measured: t()?.history.fast('current', j), expected: b()?.history.fast('current', j) }),
    },
    {
      key: 'p',
      label: 'Robot power',
      unit: abb ? 'kW' : 'W',
      k: abb ? 0.001 : 1,
      dp: abb ? 2 : 0,
      minSpan: abb ? 0.2 : 20,
      refLabel: 'baseline',
      get: () => ({ measured: t()?.history.fast('power', -1), expected: b()?.history.fast('power', -1) }),
    },
  ];
  return (
    <div className="lab-traces">
      <LiveTraces key={`${ctx.test.id}:${j}`} rows={rows} windowS={10} height={44} />
    </div>
  );
}

function EventLog() {
  const ctx = useLab();
  const list = ctx.events.slice(-12).reverse();
  return (
    <div className="lab-log">
      <span className="micro lab-log__title">Controller log</span>
      {list.length === 0 ? (
        <p className="lab-log__empty">Warnings and stops of both copies appear here, with the maker's code.</p>
      ) : (
        <ol className="lab-log__list">
          {list.map((e) => {
            const sev = e.pe?.severity ?? (e.raw.kind === 'stop' ? 'alarm' : e.raw.kind === 'warning' ? 'warning' : 'info');
            return (
              <li key={e.id} className={cx('lab-log__row', `is-${sev}`)} title={e.pe?.detail}>
                <span className="lab-log__time mono">{elapsed(e.labH)}</span>
                <span className={cx('lab-log__who mono', e.who === 'baseline' && 't-twin')}>{e.who === 'test' ? 'test' : 'base'}</span>
                <span className="lab-log__text">
                  <span className="lab-log__t">{e.pe ? e.pe.title.replace(/^(LAB:[^·]*|Test copy|Baseline copy|Lab test|Lab baseline)\s*·\s*/i, '') : e.raw.reason}</span>
                  {e.pe?.detail && <span className="lab-log__d">{e.pe.detail}</span>}
                </span>
                {e.pe?.code ? <span className="lab-log__code mono">{e.pe.code}</span> : <span />}
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
