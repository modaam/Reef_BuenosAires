/**
 * Joint and component blocks: parts list with health, measured vs twin table, the joints × components
 * health matrix, and the healthy-component view (role, what the twin compares, what would show wear).
 */
import type { ReactNode } from 'react';
import { getOps } from '../../app/runtime';
import { useUi } from '../../app/uiStore';
import type { ComponentKind, RobotSim } from '../../sim/contract';
import { dev, devFrac, num, pct } from '../lib/format';
import { findingFor, recentRms, safe } from '../lib/sim';
import { COMPONENT, COMPONENT_KINDS, COMPONENT_ROLE, STAGE, WEAR_SIGNS, healthTone, healthWord, type Tone } from '../lib/words';
import { IconChevron } from '../components/Icons';
import { Card, HealthBar, Micro, cx } from '../components/Primitives';

/* ── Parts of one joint ────────────────────────────────────────────────────── */

export function ComponentsCard({
  r,
  joint,
  onPick,
  label = 'Parts',
  activeComponent,
}: {
  r: RobotSim;
  joint: number;
  onPick?: (c: ComponentKind) => void;
  label?: string;
  activeComponent?: ComponentKind | null;
}) {
  const js = r.spec.joints[joint];
  const ops = getOps();
  const comps = js?.components ?? [];
  const pick = onPick ?? ((c: ComponentKind) => useUi.getState().selectComponent(r.id, joint, c));
  return (
    <Card label={label} meta={<span className="mono card__meta-text">{comps.length} parts · health</span>} flush>
      <ul className="clist">
        {comps.map((c) => {
          const h = safe(() => ops.componentHealth(r.id, joint, c), NaN);
          const f = findingFor(r.id, joint, c);
          return (
            <li key={c}>
              <button type="button" className={cx('crow', f && `crow--${f.stage}`, activeComponent === c && 'is-active')} onClick={() => pick(c)}>
                <span className="crow__name">{COMPONENT[c]}</span>
                <span className="crow__bar">
                  <HealthBar value={h} />
                </span>
                <span className={cx('crow__v num', `t-${healthTone(h)}`)}>{pct(h)}</span>
                <span className="crow__state">
                  {f ? <span className={cx('stagetag', `stagetag--${f.stage}`)}>{STAGE[f.stage].label}</span> : <span className="muted">{healthWord(h)}</span>}
                </span>
                <IconChevron size={12} className="crow__chev" />
              </button>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

/* ── Measured vs twin ──────────────────────────────────────────────────────── */

export interface TwinRow {
  key: string;
  label: string;
  unit: string;
  measured: number;
  twin: number;
  dp: number;
  /** Deviation that counts as warn / alert (fraction). */
  warn: number;
  alert: number;
}

/** Measured vs twin rows for one joint: friction, current, torque, winding, backlash, vibration (optionally a subset by key). */
export function twinRows(r: RobotSim, joint: number, only?: string[]): TwinRow[] {
  const j = r.state.joints[joint];
  if (!j) return [];
  const h = r.history;
  const rows: TwinRow[] = [
    {
      key: 'friction',
      label: 'Friction torque',
      unit: 'N·m',
      measured: j.friction,
      twin: j.frictionExpected,
      dp: j.frictionExpected < 10 ? 2 : 0,
      warn: 0.15,
      alert: 0.4,
    },
    {
      key: 'current',
      label: 'Motor current, RMS',
      unit: 'A',
      measured: recentRms(h.fast('current', joint), 4),
      twin: recentRms(h.fast('currentExpected', joint), 4),
      dp: 1,
      warn: 0.1,
      alert: 0.2,
    },
    {
      key: 'torque',
      label: 'Joint torque, RMS',
      unit: 'N·m',
      measured: recentRms(h.fast('torque', joint), 4),
      twin: recentRms(h.fast('torqueExpected', joint), 4),
      dp: 0,
      warn: 0.1,
      alert: 0.2,
    },
    { key: 'temp', label: 'Winding temperature', unit: '°C', measured: j.tempWinding, twin: j.tempExpected, dp: 1, warn: 0.12, alert: 0.25 },
    { key: 'backlash', label: 'Backlash', unit: 'arc-min', measured: j.backlashArcmin, twin: j.backlashExpectedArcmin, dp: 2, warn: 0.5, alert: 1.5 },
    { key: 'vibration', label: 'Vibration', unit: 'mm/s', measured: j.vibrationMmS, twin: j.vibrationExpectedMmS, dp: 2, warn: 0.5, alert: 1.5 },
  ];
  return only ? rows.filter((x) => only.includes(x.key)) : rows;
}

export function TwinTable({ rows }: { rows: TwinRow[] }) {
  return (
    <table className="ttable">
      <thead>
        <tr>
          <th>Parameter</th>
          <th className="ta-r">Measured</th>
          <th className="ta-r">Twin</th>
          <th className="ta-r">Δ</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((x) => {
          const d = Math.abs(devFrac(x.measured, x.twin));
          const tone: Tone = d >= x.alert ? 'alert' : d >= x.warn ? 'warn' : 'ok';
          return (
            <tr key={x.key}>
              <td>
                <span className="tt__label">{x.label}</span>
                <span className="tt__unit mono">{x.unit}</span>
              </td>
              <td className={cx('ta-r num tt__m', tone !== 'ok' && `t-${tone}`)}>{num(x.measured, x.dp)}</td>
              <td className="ta-r num tt__t">{num(x.twin, x.dp)}</td>
              <td className={cx('ta-r num tt__d', tone !== 'ok' && `t-${tone}`)}>{dev(x.measured, x.twin)}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

export function TwinCard({ r, joint, only, label = 'Digital twin · measured vs twin' }: { r: RobotSim; joint: number; only?: string[]; label?: string }) {
  return (
    <Card label={label} meta={<span className="mono card__meta-text">same motion, same load</span>}>
      <TwinTable rows={twinRows(r, joint, only)} />
    </Card>
  );
}

/** Which measured-vs-twin rows matter for each part. */
export const RELEVANT: Record<ComponentKind, string[]> = {
  motor: ['temp', 'current'],
  gearbox: ['friction', 'backlash', 'current'],
  bearing: ['vibration', 'friction'],
  encoder: ['current', 'torque'],
  brake: ['friction', 'current'],
  cable: ['current', 'temp'],
  balancer: ['torque', 'current'],
  mount: ['vibration', 'torque'],
};

/* ── Health matrix ─────────────────────────────────────────────────────────── */

/** Kinds present on at least one joint of this robot, in a fixed order. */
export function robotComponentKinds(r: RobotSim): ComponentKind[] {
  const present = new Set<ComponentKind>();
  r.spec.joints.forEach((j) => j.components.forEach((c) => present.add(c)));
  return COMPONENT_KINDS.filter((c) => present.has(c));
}

const SHORT: Record<ComponentKind, string> = {
  motor: 'Motor',
  gearbox: 'Gear',
  bearing: 'Bearing',
  encoder: 'Encoder',
  brake: 'Brake',
  cable: 'Cable',
  balancer: 'Balancer',
  mount: 'Mount',
};

/** Joints × components health matrix. Click a cell to select it. */
export function HealthMatrix({
  r,
  selJoint,
  selComponent,
  onPick,
}: {
  r: RobotSim;
  selJoint: number | null;
  selComponent: ComponentKind | null;
  onPick: (joint: number, c: ComponentKind) => void;
}) {
  const ops = getOps();
  const kinds = robotComponentKinds(r);
  return (
    <div className="hmatrix" style={{ gridTemplateColumns: `minmax(70px, 92px) repeat(${kinds.length}, minmax(30px, 1fr))` }}>
      <span />
      {kinds.map((k) => (
        <span key={k} className="hmatrix__col micro">
          {SHORT[k]}
        </span>
      ))}
      {r.spec.joints.map((js, i) => (
        <MatrixRow key={i}>
          <span className={cx('hmatrix__row', selJoint === i && 'is-sel')}>
            <span className="mono">{js.tag}</span> {js.label}
          </span>
          {kinds.map((k) => {
            if (!js.components.includes(k)) return <span key={k} className="hmatrix__cell is-na" aria-hidden="true" />;
            const h = safe(() => ops.componentHealth(r.id, i, k), NaN);
            const f = findingFor(r.id, i, k);
            const tone = f ? (f.stage === 'watch' ? 'warn' : 'alert') : healthTone(h);
            const sel = selJoint === i && selComponent === k;
            return (
              <button
                key={k}
                type="button"
                className={cx('hmatrix__cell', `hmatrix__cell--${tone}`, sel && 'is-sel', f && 'has-finding')}
                onClick={() => onPick(i, k)}
                title={`${js.label} · ${COMPONENT[k]} · ${pct(h)}${f ? ` · ${STAGE[f.stage].label}` : ''}`}
              >
                <span className="hmatrix__fill" style={{ transform: `scaleY(${Number.isFinite(h) ? Math.max(0.04, Math.min(1, h)) : 0})` }} />
                <span className="hmatrix__v num">{Number.isFinite(h) ? num(h * 100, 0) : '–'}</span>
              </button>
            );
          })}
        </MatrixRow>
      ))}
    </div>
  );
}

function MatrixRow({ children }: { children: ReactNode }) {
  return <>{children}</>;
}

/** Gear life in hours; the physics caps it at a million (no measurable wear at that duty). */
export function lifeText(h: number): string {
  if (!Number.isFinite(h)) return '–';
  if (h >= 999_999) return 'over 1 million h';
  return `${num(h, 0)} h`;
}

/* ── Healthy component ─────────────────────────────────────────────────────── */

/** A part without a finding: health, its role, the twin comparison that matters, and what would show wear. */
export function ComponentHealthy({ r, joint, component }: { r: RobotSim; joint: number; component: ComponentKind }) {
  const h = safe(() => getOps().componentHealth(r.id, joint, component), NaN);
  const j = r.state.joints[joint];
  const tone = healthTone(h);
  return (
    <>
      <section className="hcard">
        <div className="hcard__main">
          <Micro>Health</Micro>
          <span className={cx('hcard__v', tone !== 'ok' && `t-${tone}`)}>{pct(h)}</span>
          <HealthBar value={h} />
        </div>
        <div className="hcard__text">
          <span className="hcard__state">{tone === 'ok' ? 'No sign of wear.' : 'Wear is building up, below the alert level.'}</span>
          <span className="hcard__role">{COMPONENT_ROLE[component]}</span>
          {component === 'gearbox' && j && Number.isFinite(j.gearLifeUsed) && (
            <span className="hcard__extra mono">
              rated life used {pct(j.gearLifeUsed)}
              {Number.isFinite(j.gearLifeHours) ? ` · ${lifeText(j.gearLifeHours)} at this duty (twin ${lifeText(j.gearLifeHoursExpected)})` : ''}
            </span>
          )}
        </div>
      </section>
      <TwinCard r={r} joint={joint} only={RELEVANT[component]} label={`What the twin compares · ${COMPONENT[component].toLowerCase()}`} />
      <Card label="What would indicate wear">
        <ol className="signs">
          {WEAR_SIGNS[component].map((s, i) => (
            <li key={i}>
              <span className="signs__n mono">{String(i + 1).padStart(2, '0')}</span>
              <span>{s}</span>
            </li>
          ))}
        </ol>
      </Card>
    </>
  );
}
