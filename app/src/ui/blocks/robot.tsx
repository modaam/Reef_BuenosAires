/**
 * Robot blocks: status line (reason, maker codes, reset), key specs, joints table, joint health list,
 * live power, energy figures, supply and environment, repair-or-replace, next maintenance.
 */
import { useEffect, useState } from 'react';
import { getEngine, getOps } from '../../app/runtime';
import { useUi } from '../../app/uiStore';
import type { RobotSim } from '../../sim/contract';
import { LiveTraces } from '../charts/LiveTraces';
import { NB, dev, devFrac, duration, money, num, pct, stamp, u } from '../lib/format';
import { goMaintenance } from '../lib/nav';
import { findingsForRobot, jointLabel, recentRms, safe } from '../lib/sim';
import { MODE, STOP_REASON, WO_STATUS, healthTone, type Tone } from '../lib/words';
import { lifeText } from './joint';
import { IconArrowUpRight, IconReset } from '../components/Icons';
import { Button, Card, Chip, Code, Figure, HealthBar, Micro, cx } from '../components/Primitives';

/* ── Status ────────────────────────────────────────────────────────────────── */

/** Plain words for the robot's state: "Protective stop · supply voltage too low · Axis 2". */
export function statusText(r: RobotSim): { text: string; tone: Tone } {
  const s = r.state;
  const m = MODE[s.mode];
  const reason = s.stopReason ? STOP_REASON[s.stopReason] : null;
  if (s.mode === 'protective_stop' || s.mode === 'fault')
    return { text: reason ?? (s.mode === 'fault' ? 'Hardware fault' : 'Stopped by the controller'), tone: 'alert' };
  if (s.mode === 'reduced' || (s.mode === 'running' && s.speedScale < 0.995))
    return { text: `Running at ${pct(s.speedScale)} of programmed speed${reason ? ` · ${reason.toLowerCase()}` : ''}`, tone: 'warn' };
  if (s.mode === 'maintenance') return { text: 'Held in the service pose for maintenance', tone: 'twin' };
  if (s.mode === 'powered_off') return { text: 'No power at the controller', tone: 'off' };
  if (s.mode === 'idle') return { text: 'Waiting for a program', tone: 'off' };
  return { text: m.label, tone: 'ok' };
}

/** Status chip, reason in plain words, the real maker code(s) (`ops.codesFor`) and Reset in a protective stop. */
export function StatusLine({ r, showChip = true }: { r: RobotSim; showChip?: boolean }) {
  const s = r.state;
  const m = MODE[s.mode];
  const [msg, setMsg] = useState<string | null>(null);
  useEffect(() => {
    if (!msg) return;
    const id = window.setTimeout(() => setMsg(null), 4000);
    return () => window.clearTimeout(id);
  }, [msg]);
  const st = statusText(r);
  const codes = safe(() => getOps().codesFor(r.id), [] as { code: string; text: string }[]);
  const normal = s.mode === 'running' && s.speedScale >= 0.995 && codes.length === 0;
  return (
    <div className={cx('statusline', !normal && `statusline--${st.tone}`)}>
      {showChip && <Chip tone={m.tone}>{m.label}</Chip>}
      {!normal && (
        <span className="statusline__text">
          {st.text}
          {s.stopJoint >= 0 && (s.mode === 'protective_stop' || s.mode === 'fault' || s.mode === 'reduced') && (
            <span className="muted"> · {jointLabel(r, s.stopJoint)}</span>
          )}
        </span>
      )}
      {codes.slice(0, 2).map((c) => (
        <Code key={c.code} code={c.code} text={c.text} />
      ))}
      {s.mode === 'protective_stop' && (
        <Button
          size="s"
          variant="primary"
          icon={<IconReset size={14} />}
          onClick={() => {
            const ok = r.reset();
            setMsg(ok ? null : 'The cause is still present.');
          }}
        >
          Reset
        </Button>
      )}
      {msg && <span className="statusline__msg t-alert">{msg}</span>}
    </div>
  );
}

/* ── Key specs ─────────────────────────────────────────────────────────────── */

export function specItems(r: RobotSim): [string, string][] {
  const sp = r.spec;
  return [
    ['Payload', u(sp.payloadKg, sp.payloadKg < 20 ? 1 : 0, 'kg')],
    ['Reach', u(sp.reachM, 2, 'm')],
    ['Mass', u(sp.massKg, sp.massKg < 100 ? 1 : 0, 'kg')],
    ['Supply', `${sp.supply.phases === 3 ? '3 × ' : ''}${sp.supply.nominalV}${NB}V · ${sp.supply.frequencyHz}${NB}Hz`],
    ['Repeatability', `±${u(sp.repeatabilityMm, 2, 'mm')}`],
    ['Controller', sp.controller],
    ['Typical power', u(sp.typicalPowerW / 1000, sp.typicalPowerW < 1000 ? 2 : 1, 'kW')],
    ['Rated room', `${sp.ambientMinC}–${sp.ambientMaxC}${NB}°C`],
  ];
}

export function SpecsCard({ r }: { r: RobotSim }) {
  return (
    <Card label="Key specifications" meta={<span className="mono card__meta-text">{r.spec.brand}</span>}>
      <dl className="speclist">
        {specItems(r).map(([k, v]) => (
          <div key={k} className="speclist__row">
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}

/* ── Joint health (compact) ────────────────────────────────────────────────── */

export function JointHealthCard({ r, onPick, label = 'Joint health' }: { r: RobotSim; onPick?: (j: number) => void; label?: string }) {
  const ops = getOps();
  const hoverJ = useUi((s) => (s.hoverRobotId === r.id ? s.hoverJoint : null));
  return (
    <Card label={label} meta={<span className="mono card__meta-text">health · winding</span>} flush>
      <ul className="jhealth">
        {r.spec.joints.map((js, i) => {
          const h = safe(() => ops.jointHealth(r.id, i), NaN);
          const j = r.state.joints[i];
          const f = ops.findings.find((x) => x.robotId === r.id && x.joint === i);
          return (
            <li key={i}>
              <button
                type="button"
                className={cx('jhealth__row', hoverJ === i && 'is-hover', f && 'has-finding')}
                onClick={() => onPick?.(i)}
                onMouseEnter={() => useUi.getState().setHover(r.id, i)}
                onMouseLeave={() => useUi.getState().setHover(null)}
              >
                <span className="jhealth__tag mono">{js.tag}</span>
                <span className="jhealth__label">{js.label}</span>
                <HealthBar value={h} />
                <span className={cx('jhealth__v num', `t-${healthTone(h)}`)}>{pct(h)}</span>
                <span className={cx('jhealth__t num', j && j.tempWinding >= js.tempWarnC && 't-warn')}>{u(j?.tempWinding, 0, '°C')}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

/* ── Joints table ──────────────────────────────────────────────────────────── */

export function JointsTable({ r, onPick, label = 'Joints' }: { r: RobotSim; onPick?: (j: number) => void; label?: string }) {
  const ops = getOps();
  const hoverJ = useUi((s) => (s.hoverRobotId === r.id ? s.hoverJoint : null));
  const selJ = useUi((s) => (s.robotId === r.id ? s.joint : null));
  const ui = useUi.getState();
  return (
    <Card label={label} meta={<span className="mono card__meta-text">measured · twin</span>} flush>
      <table className="jtable">
        <thead>
          <tr>
            <th>Joint</th>
            <th>Health</th>
            <th className="ta-r">Load</th>
            <th className="ta-r">Winding °C</th>
            <th className="ta-r">Current A</th>
            <th className="ta-r">Friction</th>
            <th className="ta-r">Backlash ′</th>
          </tr>
        </thead>
        <tbody>
          {r.state.joints.map((j, i) => {
            const js = r.spec.joints[i];
            const h = safe(() => ops.jointHealth(r.id, i), NaN);
            const iM = recentRms(r.history.fast('current', i), 2);
            const iE = recentRms(r.history.fast('currentExpected', i), 2);
            const fr = j.frictionExpected > 0 ? j.friction / j.frictionExpected : NaN;
            const tTone: Tone =
              j.tempWinding >= js.tempStopC - 2 ? 'alert' : j.tempWinding >= js.tempWarnC ? 'warn' : j.tempWinding - j.tempExpected > 8 ? 'warn' : 'ok';
            const iTone: Tone = Math.abs(devFrac(iM, iE)) > 0.2 ? 'alert' : Math.abs(devFrac(iM, iE)) > 0.1 ? 'warn' : 'ok';
            const fTone: Tone = fr > 1.4 ? 'alert' : fr > 1.15 ? 'warn' : 'ok';
            const blTone: Tone = Number.isFinite(j.backlashExpectedArcmin) && j.backlashArcmin > j.backlashExpectedArcmin * 2 ? 'warn' : 'ok';
            return (
              <tr
                key={i}
                className={cx(hoverJ === i && 'is-hover', selJ === i && 'is-selected', !onPick && 'is-static')}
                onMouseEnter={() => ui.setHover(r.id, i)}
                onMouseLeave={() => ui.setHover(null)}
                onClick={onPick ? () => onPick(i) : undefined}
              >
                <td>
                  <span className="jt__tag mono">{js.tag}</span>
                  <span className="jt__label">{js.label}</span>
                </td>
                <td>
                  <span className="jt__health">
                    <HealthBar value={h} width={34} />
                    <span className={cx('jt__hv', `t-${healthTone(h)}`)}>{num(h * 100, 0)}</span>
                  </span>
                </td>
                <td className="ta-r num">{pct(j.loadFactor)}</td>
                <td className="ta-r">
                  <span className="jt__pair">
                    <span className={cx('num', tTone !== 'ok' && `t-${tTone}`)}>{num(j.tempWinding, 0)}</span>
                    <span className="jt__twin">{num(j.tempExpected, 0)}</span>
                  </span>
                  <TempGauge v={j.tempWinding} warn={js.tempWarnC} stop={js.tempStopC} ambient={r.env.ambientC} />
                </td>
                <td className="ta-r">
                  <span className="jt__pair">
                    <span className={cx('num', iTone !== 'ok' && `t-${iTone}`)}>{num(iM, 1)}</span>
                    <span className="jt__twin">{num(iE, 1)}</span>
                  </span>
                </td>
                <td className={cx('ta-r num', fTone !== 'ok' && `t-${fTone}`)}>×{num(fr, 2)}</td>
                <td className="ta-r">
                  <span className="jt__pair">
                    <span className={cx('num', blTone !== 'ok' && `t-${blTone}`)}>{num(j.backlashArcmin, 1)}</span>
                    <span className="jt__twin">{num(j.backlashExpectedArcmin, 1)}</span>
                  </span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </Card>
  );
}

/** Tiny gauge under a temperature: ambient → stop, with the warn mark. */
export function TempGauge({ v, warn, stop, ambient }: { v: number; warn: number; stop: number; ambient: number }) {
  const lo = Math.min(ambient, v) - 2;
  const hi = stop + 5;
  const p = (x: number) => `${Math.max(0, Math.min(100, ((x - lo) / (hi - lo || 1)) * 100))}%`;
  const tone = v >= stop ? 'alert' : v >= warn ? 'warn' : 'ok';
  return (
    <span className="tgauge" aria-hidden="true">
      <span className={cx('tgauge__fill', `t-bg-${tone}`)} style={{ width: p(v) }} />
      <span className="tgauge__mark tgauge__mark--warn" style={{ left: p(warn) }} />
      <span className="tgauge__mark tgauge__mark--stop" style={{ left: p(stop) }} />
    </span>
  );
}

/* ── Power and energy ──────────────────────────────────────────────────────── */

function DevSub({ text, m, e }: { text: string; m: number; e: number }) {
  const v = devFrac(m, e);
  const tone = Math.abs(v) > 0.15 ? 't-alert' : Math.abs(v) > 0.06 ? 't-warn' : '';
  return (
    <>
      {text} · <span className={tone}>{dev(m, e)}</span>
    </>
  );
}

/** Live electrical power vs the twin, with the two numbers. */
export function PowerCard({ r, height = 56 }: { r: RobotSim; height?: number }) {
  const s = r.state;
  const h = r.history;
  return (
    <Card label="Power · live" meta={<span className="mono card__meta-text">measured vs twin</span>}>
      <div className="powerhead">
        <Figure label="Now" value={num(s.powerW / 1000, 2)} unit="kW" size="s" />
        <Figure label="Twin" value={num(s.powerExpectedW / 1000, 2)} unit="kW" tone="twin" size="s" />
        <Figure
          label="Difference"
          value={dev(s.powerW, s.powerExpectedW)}
          tone={Math.abs(devFrac(s.powerW, s.powerExpectedW)) > 0.1 ? 'alert' : undefined}
          size="s"
        />
      </div>
      <LiveTraces
        windowS={10}
        height={height}
        axis={false}
        head={false}
        rows={[
          {
            key: 'p',
            label: 'Electrical power',
            unit: 'kW',
            k: 1 / 1000,
            dp: 2,
            minSpan: 0.1,
            get: () => ({ measured: h.fast('power'), expected: h.fast('powerExpected') }),
          },
        ]}
      />
      <div className="traces__axis mono">
        <span>−10 s</span>
        <span>kW · measured in ink, twin in blue</span>
        <span>now</span>
      </div>
    </Card>
  );
}

/** Energy and money: power, energy per cycle, cycle time, cost and waste per hour, energy so far. */
export function EnergyCard({ r, live = true }: { r: RobotSim; live?: boolean }) {
  const s = r.state;
  const eco = safe(() => getOps().economics(r.id), null);
  const k = getOps().kpis;
  const cur = k.currency;
  const h = r.history;
  const waste = eco?.energyWasteHour ?? NaN;
  const first = s.task.cycles < 1 || !(s.cycleTimeS > 0);
  return (
    <Card label="Power and energy" meta={<span className="mono card__meta-text">measured vs twin</span>}>
      {live && (
        <LiveTraces
          windowS={10}
          height={44}
          axis={false}
          rows={[
            {
              key: 'p',
              label: 'Electrical power',
              unit: 'kW',
              k: 1 / 1000,
              dp: 2,
              minSpan: 0.1,
              get: () => ({ measured: h.fast('power'), expected: h.fast('powerExpected') }),
            },
          ]}
        />
      )}
      <div className={cx('figgrid', !live && 'figgrid--3')}>
        <Figure
          label="Power now"
          value={num(s.powerW / 1000, 2)}
          unit="kW"
          sub={<DevSub text={`twin ${num(s.powerExpectedW / 1000, 2)}${NB}kW`} m={s.powerW} e={s.powerExpectedW} />}
          size="s"
        />
        <Figure
          label="Energy per cycle"
          value={first ? '–' : num(s.cycleEnergyWh, 1)}
          unit={first ? undefined : 'Wh'}
          sub={
            first ? (
              'after the first full cycle'
            ) : (
              <DevSub text={`twin ${num(s.cycleEnergyExpectedWh, 1)}${NB}Wh`} m={s.cycleEnergyWh} e={s.cycleEnergyExpectedWh} />
            )
          }
          size="s"
        />
        <Figure
          label="Cycle time"
          value={first ? '–' : num(s.cycleTimeS, 1)}
          unit={first ? undefined : 's'}
          sub={
            first ? (
              `nominal ${num(s.cycleTimeNominalS, 1)}${NB}s`
            ) : (
              <DevSub text={`nominal ${num(s.cycleTimeNominalS, 1)}${NB}s`} m={s.cycleTimeS} e={s.cycleTimeNominalS} />
            )
          }
          size="s"
        />
        <Figure label="Energy cost" value={money(eco?.energyCostHour, cur, 2)} unit="/h" sub={`at ${money(k.pricePerKWh, cur, 3)} per kWh`} size="s" />
        <Figure
          label="Waste above twin"
          value={money(waste, cur, 2)}
          unit="/h"
          tone={waste > 0.01 ? 'alert' : undefined}
          sub={waste > 0.01 ? `${money(waste * 24, cur, 2)} per day at this rate` : 'none'}
          size="s"
        />
        <Figure
          label="Energy so far"
          value={num(s.energyKWh, s.energyKWh < 100 ? 1 : 0)}
          unit="kWh"
          sub={`${money(s.energyKWh * k.pricePerKWh, cur)} since start`}
          size="s"
        />
      </div>
    </Card>
  );
}

/* ── Supply and environment ────────────────────────────────────────────────── */

export function SupplyCard({ r }: { r: RobotSim }) {
  const s = r.state;
  const env = r.env;
  const sp = r.spec;
  const pu = s.supplyV / sp.supply.nominalV;
  const supTone: Tone =
    !env.powerOn || env.phaseLoss
      ? 'alert'
      : pu < 1 - sp.supply.tolMinusPct / 100 || pu > 1 + sp.supply.tolPlusPct / 100
        ? 'alert'
        : Math.abs(pu - 1) > 0.05
          ? 'warn'
          : 'ok';
  const busPu = s.busV / sp.busNominalV;
  const busTone: Tone = Math.abs(busPu - 1) > 0.12 ? 'alert' : Math.abs(busPu - 1) > 0.05 ? 'warn' : 'ok';
  const ambTone: Tone = env.ambientC > sp.ambientMaxC || env.ambientC < sp.ambientMinC ? 'alert' : env.ambientC > 35 || env.ambientC < 10 ? 'warn' : 'ok';
  const humTone: Tone = env.humidityPct >= 90 ? 'alert' : env.humidityPct >= 80 ? 'warn' : 'ok';
  const vibTone: Tone = env.floorVibrationMmS >= 4.5 ? 'alert' : env.floorVibrationMmS >= 2.8 ? 'warn' : 'ok';
  const ctlTone: Tone = s.controllerTempC >= 45 ? 'alert' : s.controllerTempC >= 40 ? 'warn' : 'ok';
  const dustWord = env.dust >= 0.5 ? 'Heavy' : env.dust >= 0.2 ? 'Light' : 'Clean';
  const dustTone: Tone = env.dust >= 0.5 ? 'alert' : env.dust >= 0.2 ? 'warn' : 'ok';
  const cells: { k: string; v: string; sub: string; tone: Tone }[] = [
    {
      k: 'Supply',
      v: !env.powerOn ? 'Off' : u(s.supplyV, 0, 'V'),
      sub: env.phaseLoss ? 'phase lost' : `${pct(pu, 1)} of nominal · −${sp.supply.tolMinusPct} / +${sp.supply.tolPlusPct}${NB}%`,
      tone: supTone,
    },
    { k: 'DC bus', v: u(s.busV, 0, 'V'), sub: `nominal ${sp.busNominalV}${NB}V`, tone: busTone },
    sp.supply.phases === 3
      ? {
          k: 'Phase unbalance',
          v: env.phaseLoss ? 'Phase lost' : u(env.phaseUnbalancePct, 1, '%'),
          sub: 'between the three phases',
          tone: (env.phaseLoss || env.phaseUnbalancePct > 2 ? 'alert' : env.phaseUnbalancePct > 1 ? 'warn' : 'ok') as Tone,
        }
      : { k: 'Mains', v: env.powerOn ? 'On' : 'Off', sub: `single phase · ${sp.supply.frequencyHz}${NB}Hz`, tone: (env.powerOn ? 'ok' : 'alert') as Tone },
    { k: 'Controller', v: u(s.controllerTempC, 0, '°C'), sub: `${sp.controller} cabinet`, tone: ctlTone },
    { k: 'Room', v: u(env.ambientC, 1, '°C'), sub: `rated ${sp.ambientMinC}–${sp.ambientMaxC}${NB}°C`, tone: ambTone },
    { k: 'Humidity', v: u(env.humidityPct, 0, '%'), sub: 'relative', tone: humTone },
    { k: 'Floor vibration', v: u(env.floorVibrationMmS, 2, 'mm/s'), sub: 'at the base, RMS', tone: vibTone },
    { k: 'Dust', v: dustWord, sub: `${num(env.dust * 100, 0)}${NB}% of heavy`, tone: dustTone },
  ];
  return (
    <Card label="Supply and environment" meta={<span className="mono card__meta-text">as seen by {r.id}</span>}>
      <div className="cells">
        {cells.map((c) => (
          <div key={c.k} className={cx('cell', c.tone !== 'ok' && `cell--${c.tone}`)}>
            <span className="micro">{c.k}</span>
            <span className={cx('cell__v', c.tone !== 'ok' && `t-${c.tone}`)}>{c.v}</span>
            <span className="cell__sub">{c.sub}</span>
          </div>
        ))}
      </div>
    </Card>
  );
}

/* ── Repair or replace ─────────────────────────────────────────────────────── */

const REC_WORD = { keep: 'Keep', repair: 'Repair', replace: 'Replace' } as const;

export function RepairReplaceCard({ r }: { r: RobotSim }) {
  const eco = safe(() => getOps().economics(r.id), null);
  const cur = getOps().kpis.currency;
  if (!eco) return null;
  const max = Math.max(eco.keepCostYear, eco.replaceCostYear, 1);
  const keepCheaper = eco.keepCostYear <= eco.replaceCostYear;
  const rec = eco.recommendation;
  return (
    <Card label="Repair or replace" meta={<span className="mono card__meta-text">next 12 months</span>} tone={rec === 'replace' ? 'warn' : undefined}>
      <div className="rr">
        <div className="rr__rec">
          <Micro>Recommendation</Micro>
          <span className={cx('rr__word', rec === 'replace' && 't-alert')}>{REC_WORD[rec] ?? rec}</span>
          <span className="rr__reason">{eco.reason}</span>
        </div>
        <div className="rr__figs">
          <Figure label="Value today" value={money(eco.currentValue, cur, 0)} size="s" />
          <Figure label="New robot" value={money(eco.replacementCost, cur, 0)} size="s" />
          <Figure label="Age" value={num(eco.ageHours, 0)} unit="h" sub={`${pct(eco.ageHours / r.spec.designLifeHours)} of design life`} size="s" />
        </div>
      </div>
      <div className="rr__bars">
        <div className="rr__bar">
          <span className="rr__bar-label">Keep</span>
          <span className="rr__track">
            <span className={keepCheaper ? 'is-best' : ''} style={{ width: `${(eco.keepCostYear / max) * 100}%` }} />
          </span>
          <span className="rr__bar-v num">{money(eco.keepCostYear, cur, 0)}</span>
        </div>
        <div className="rr__bar">
          <span className="rr__bar-label">Replace</span>
          <span className="rr__track">
            <span className={!keepCheaper ? 'is-best' : ''} style={{ width: `${(eco.replaceCostYear / max) * 100}%` }} />
          </span>
          <span className="rr__bar-v num">{money(eco.replaceCostYear, cur, 0)}</span>
        </div>
      </div>
      <p className="rr__be">
        {eco.breakEvenMonth !== null && Number.isFinite(eco.breakEvenMonth)
          ? `Replacing becomes cheaper than keeping from month ${Math.max(1, Math.round(eco.breakEvenMonth))}.`
          : 'Replacing does not become cheaper within the next 12 months.'}
      </p>
    </Card>
  );
}

/* ── Next maintenance ──────────────────────────────────────────────────────── */

/** The robot's running or scheduled work order, else the most urgent finding to plan, else the gear life outlook. */
export function NextMaintenanceCard({ r }: { r: RobotSim }) {
  const ops = getOps();
  const now = getEngine().clock.simHours;
  const wo =
    ops.workOrders.find((w) => w.robotId === r.id && w.status === 'in_progress') ?? ops.workOrders.find((w) => w.robotId === r.id && w.status === 'scheduled');
  const f = findingsForRobot(r.id).find((x) => !x.workOrderId);
  const lastDone = [...ops.workOrders].reverse().find((w) => w.robotId === r.id && w.status === 'done');
  if (wo) {
    const st = WO_STATUS[wo.status];
    return (
      <Card label="Next maintenance" meta={<Chip tone={st.tone}>{st.label}</Chip>}>
        <button type="button" className="nextmaint" onClick={() => goMaintenance(null, wo.id)}>
          <span className="nextmaint__title">{wo.title}</span>
          <span className="wocard__bar">
            <span style={{ transform: `scaleX(${Math.max(0, Math.min(1, wo.progress))})` }} />
          </span>
          <span className="nextmaint__meta mono">
            {wo.status === 'scheduled'
              ? `at the next planned stop · ${duration(wo.procedure.downtimeHours)} downtime`
              : `step ${wo.stepIndex + 1} of ${wo.procedure.steps.length} · ${pct(wo.progress)}`}
          </span>
          <span className="nextmaint__link">
            Open work order <IconArrowUpRight size={12} />
          </span>
        </button>
      </Card>
    );
  }
  if (f) {
    return (
      <Card label="Next maintenance" meta={<Chip tone="alert">To plan</Chip>}>
        <button type="button" className="nextmaint" onClick={() => goMaintenance(f.id)}>
          <span className="nextmaint__title">{f.title}</span>
          <span className="nextmaint__meta">{f.action}</span>
          <span className="nextmaint__link">
            Plan the repair <IconArrowUpRight size={12} />
          </span>
        </button>
      </Card>
    );
  }
  // Nothing to do: show the gearbox outlook of the most used joint and the last service.
  let worst = -1;
  let used = -1;
  r.state.joints.forEach((j, i) => {
    if (Number.isFinite(j.gearLifeUsed) && j.gearLifeUsed > used) {
      used = j.gearLifeUsed;
      worst = i;
    }
  });
  const jw = worst >= 0 ? r.state.joints[worst] : undefined;
  return (
    <Card label="Next maintenance" meta={<Chip tone="ok">Nothing due</Chip>}>
      <div className="nextmaint nextmaint--calm">
        <span className="nextmaint__title">No repair needed</span>
        <span className="nextmaint__meta">
          {jw
            ? `Most used gearbox: ${jointLabel(r, worst)}, ${pct(jw.gearLifeUsed)} of rated life used${Number.isFinite(jw.gearLifeHours) ? `, ${lifeText(jw.gearLifeHours)} at this duty` : ''}.`
            : 'Every joint matches its twin.'}
        </span>
        <span className="nextmaint__meta mono">
          {lastDone ? `last service ${stamp(lastDone.finishedSimHours ?? now, now)} · ${lastDone.title}` : 'no service since start'}
        </span>
      </div>
    </Card>
  );
}
