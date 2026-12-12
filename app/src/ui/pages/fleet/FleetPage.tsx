/** Fleet: robot cards (live picture, status, health, three numbers, trend, finding line) or a sortable table. */
import { getOps, useTick } from '../../../app/runtime';
import { useUi } from '../../../app/uiStore';
import type { Finding, RobotSim } from '../../../sim/contract';
import { RobotThumb } from '../../../scene';
import { Sparkline } from '../../charts/Sparkline';
import { NB, dev, devFrac, num, pct, u } from '../../lib/format';
import { useLocal, type FleetFilter, type FleetSortKey } from '../../lib/localStore';
import { goRobot } from '../../lib/nav';
import { lineShort, robotShort, robots, safe, sortFindings, useRevision } from '../../lib/sim';
import { MODE, STAGE_ORDER, healthTone } from '../../lib/words';
import { statusText } from '../../blocks/robot';
import { windowText } from '../../blocks/findings';
import { IconCards, IconSort, IconTable } from '../../components/Icons';
import { Chip, HealthBar, JointStrip, Micro, Seg, cx } from '../../components/Primitives';

function worstFinding(r: RobotSim): Finding | undefined {
  return sortFindings(getOps().findings.filter((f) => f.robotId === r.id))[0];
}

function needsAttention(r: RobotSim): boolean {
  const m = r.state.mode;
  return !!worstFinding(r) || m === 'protective_stop' || m === 'fault' || m === 'reduced' || m === 'powered_off';
}

function hottest(r: RobotSim): { t: number; joint: number; warn: number } {
  let t = -Infinity;
  let joint = -1;
  r.state.joints.forEach((j, i) => {
    if (Number.isFinite(j.tempWinding) && j.tempWinding > t) {
      t = j.tempWinding;
      joint = i;
    }
  });
  return { t: Number.isFinite(t) ? t : NaN, joint, warn: joint >= 0 ? (r.spec.joints[joint]?.tempWarnC ?? NaN) : NaN };
}

function maxLoad(r: RobotSim): number {
  let m = -Infinity;
  for (const j of r.state.joints) if (Number.isFinite(j.loadFactor) && j.loadFactor > m) m = j.loadFactor;
  return Number.isFinite(m) ? m : NaN;
}

function powerText(w: number): string {
  return w < 1000 ? u(w, 0, 'W') : u(w / 1000, 2, 'kW');
}

export function FleetPage() {
  useTick(4);
  useRevision();
  const filter = useLocal((s) => s.fleetFilter);
  const view = useLocal((s) => s.fleetView);
  const setFilter = useLocal((s) => s.setFleetFilter);
  const setView = useLocal((s) => s.setFleetView);
  const all = robots();
  const counts: Record<FleetFilter, number> = {
    all: all.length,
    irb6700: all.filter((r) => r.model === 'irb6700').length,
    ur10e: all.filter((r) => r.model === 'ur10e').length,
    attention: all.filter(needsAttention).length,
  };
  const list = all.filter((r) => (filter === 'all' ? true : filter === 'attention' ? needsAttention(r) : r.model === filter));
  const tabs: { id: FleetFilter; label: string }[] = [
    { id: 'all', label: 'All' },
    { id: 'irb6700', label: 'ABB' },
    { id: 'ur10e', label: 'UR' },
    { id: 'attention', label: 'Needs attention' },
  ];
  return (
    <div className="page page--scroll">
      <header className="pagehead">
        <div className="pagehead__titles">
          <h1 className="pagehead__title">Fleet</h1>
          <p className="pagehead__sub">
            {all.length} robots on {new Set(all.map((r) => r.lineId)).size} lines. Each card is live from the robot controller, next to its twin.
          </p>
        </div>
      </header>
      <div className="toolbar">
        <div className="ftabs" role="tablist" aria-label="Filter">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={filter === t.id}
              className={cx('ftab', filter === t.id && 'is-on', t.id === 'attention' && counts.attention > 0 && 'ftab--alert')}
              onClick={() => setFilter(t.id)}
            >
              {t.label}
              <span className="ftab__n">{counts[t.id]}</span>
            </button>
          ))}
        </div>
        <Seg
          size="s"
          label="View"
          value={view}
          onChange={setView}
          options={[
            {
              value: 'cards',
              label: (
                <span className="segicon">
                  <IconCards size={14} /> Cards
                </span>
              ),
            },
            {
              value: 'table',
              label: (
                <span className="segicon">
                  <IconTable size={14} /> Table
                </span>
              ),
            },
          ]}
        />
      </div>
      {list.length === 0 ? (
        <div className="fleet-empty">
          <span className="fleet-empty__title">Nothing needs attention.</span>
          <span className="fleet-empty__sub">Every robot is running at programmed speed and matches its twin.</span>
        </div>
      ) : view === 'cards' ? (
        <div className="rgrid">
          {list.map((r) => (
            <RobotCard key={r.id} r={r} />
          ))}
        </div>
      ) : (
        <FleetTable list={list} />
      )}
    </div>
  );
}

/* ── Card ──────────────────────────────────────────────────────────────────── */

export function RobotCard({ r }: { r: RobotSim }) {
  const ops = getOps();
  const h = safe(() => ops.robotHealth(r.id), NaN);
  const m = MODE[r.state.mode];
  const f = worstFinding(r);
  const hot = hottest(r);
  const load = maxLoad(r);
  const stopped = r.state.mode === 'protective_stop' || r.state.mode === 'fault';
  const alert = !stopped && f && STAGE_ORDER[f.stage] >= 1;
  const warn = !stopped && !alert && (f || r.state.mode === 'reduced');
  const hover = useUi((s) => s.hoverRobotId === r.id);
  const st = statusText(r);
  const codes = stopped ? safe(() => ops.codesFor(r.id), [] as { code: string; text: string }[]) : [];
  const joints = r.state.joints.map((_, i) => safe(() => ops.jointHealth(r.id, i), NaN));
  return (
    <article
      className={cx('rcard', stopped && 'rcard--stop', alert && 'rcard--alert', warn && 'rcard--warn', r.state.mode === 'maintenance' && 'rcard--service', hover && 'is-hover')}
      role="link"
      tabIndex={0}
      aria-label={`${robotShort(r)}, ${m.label}`}
      onClick={() => goRobot(r.id, 'summary')}
      onKeyDown={(e) => {
        if (e.key === 'Enter') goRobot(r.id, 'summary');
      }}
      onMouseEnter={() => useUi.getState().setHover(r.id)}
      onMouseLeave={() => useUi.getState().setHover(null)}
    >
      <div className="rcard__pic">
        <RobotThumb robotId={r.id} />
        <span className="rcard__tag mono">{r.id}</span>
        <span className="rcard__chip">
          <Chip tone={m.tone} solid={stopped}>
            {m.short}
          </Chip>
        </span>
      </div>
      <div className="rcard__body">
        <div className="rcard__head">
          <span className="rcard__name">{robotShort(r)}</span>
          <span className="rcard__model">
            {r.spec.brand === 'Universal Robots' ? 'UR' : r.spec.brand} {r.spec.displayName} · {lineShort(r.lineId)}
          </span>
        </div>
        <div className="rcard__health">
          <Micro>Health</Micro>
          <HealthBar value={h} />
          <span className={cx('rcard__hv num', `t-${healthTone(h)}`)}>{pct(h)}</span>
        </div>
        <div className="rcard__figs">
          <span className="rcard__fig">
            <Micro>Load</Micro>
            <span className={cx('rcard__v num', load > 1.05 && 't-alert', load > 0.95 && load <= 1.05 && 't-warn')}>{pct(load)}</span>
          </span>
          <span className="rcard__fig">
            <Micro>Hottest</Micro>
            <span className={cx('rcard__v num', hot.t >= hot.warn && 't-warn')}>{u(hot.t, 0, '°C')}</span>
          </span>
          <span className="rcard__fig">
            <Micro>Power</Micro>
            <span className="rcard__v num">{powerText(r.state.powerW)}</span>
          </span>
        </div>
        <div className="rcard__trend">
          <Sparkline get={() => r.history.slow('power')} height={26} minSpan={r.state.powerExpectedW > 1000 ? 100 : 10} tone={alert ? 'alert' : 'ink'} k={1} />
          <span className="rcard__trend-l micro">power per cycle</span>
        </div>
        <div className={cx('rcard__line', stopped && 't-stop', alert && 't-alert', warn && 't-warn')}>
          {f ? (
            <>
              <span className="rcard__line-dot" />
              <span className="rcard__line-text">{f.title}</span>
              <span className="rcard__line-win mono">{windowText(f)}</span>
            </>
          ) : stopped || r.state.mode !== 'running' ? (
            <>
              <span className="rcard__line-dot" />
              <span className="rcard__line-text">{st.text}</span>
              {codes[0] && <span className="rcard__line-win mono">{codes[0].code}</span>}
            </>
          ) : (
            <>
              <JointStrip values={joints} />
              <span className="rcard__line-text muted">Matches its twin</span>
            </>
          )}
        </div>
      </div>
    </article>
  );
}

/* ── Table ─────────────────────────────────────────────────────────────────── */

const COLS: { key: FleetSortKey; label: string; right?: boolean }[] = [
  { key: 'id', label: 'Robot' },
  { key: 'status', label: 'Status' },
  { key: 'health', label: 'Health' },
  { key: 'load', label: 'Max load', right: true },
  { key: 'winding', label: 'Hottest winding', right: true },
  { key: 'power', label: 'Power', right: true },
  { key: 'energy', label: 'Energy / cycle vs twin', right: true },
  { key: 'cycle', label: 'Cycle time', right: true },
];

function sortValue(r: RobotSim, key: FleetSortKey): number | string {
  const ops = getOps();
  switch (key) {
    case 'id':
      return r.id;
    case 'status': {
      const order = { protective_stop: 0, fault: 0, powered_off: 1, reduced: 2, maintenance: 3, idle: 4, running: 5 } as const;
      return order[r.state.mode] ?? 9;
    }
    case 'health':
      return safe(() => ops.robotHealth(r.id), 1);
    case 'load':
      return maxLoad(r);
    case 'winding':
      return hottest(r).t;
    case 'power':
      return r.state.powerW;
    case 'energy':
      return devFrac(r.state.cycleEnergyWh, r.state.cycleEnergyExpectedWh);
    case 'cycle':
      return r.state.cycleTimeS;
  }
}

function FleetTable({ list }: { list: RobotSim[] }) {
  const sort = useLocal((s) => s.fleetSort);
  const sortBy = useLocal((s) => s.sortFleetBy);
  const ops = getOps();
  const rows = [...list].sort((a, b) => {
    const va = sortValue(a, sort.key);
    const vb = sortValue(b, sort.key);
    if (typeof va === 'string' && typeof vb === 'string') return va.localeCompare(vb) * sort.dir;
    const na = Number.isFinite(va as number) ? (va as number) : -Infinity;
    const nb = Number.isFinite(vb as number) ? (vb as number) : -Infinity;
    return (na - nb) * sort.dir;
  });
  return (
    <div className="card card--flush ftable-wrap">
      <table className="ftable">
        <thead>
          <tr>
            {COLS.map((c) => (
              <th
                key={c.key}
                className={cx(c.right && 'ta-r', sort.key === c.key && 'is-sorted')}
                aria-sort={sort.key === c.key ? (sort.dir === 1 ? 'ascending' : 'descending') : 'none'}
              >
                <button type="button" className="ftable__sort" onClick={() => sortBy(c.key)}>
                  {c.label}
                  <IconSort size={12} />
                </button>
              </th>
            ))}
            <th>Open finding</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => {
            const h = safe(() => ops.robotHealth(r.id), NaN);
            const m = MODE[r.state.mode];
            const f = worstFinding(r);
            const hot = hottest(r);
            const s = r.state;
            const eDev = devFrac(s.cycleEnergyWh, s.cycleEnergyExpectedWh);
            const firstCycle = s.task.cycles < 1 || !(s.cycleTimeS > 0);
            return (
              <tr
                key={r.id}
                onClick={() => goRobot(r.id, 'summary')}
                onMouseEnter={() => useUi.getState().setHover(r.id)}
                onMouseLeave={() => useUi.getState().setHover(null)}
              >
                <td>
                  <span className="ftable__id mono">{r.id}</span>
                  <span className="ftable__name">
                    {robotShort(r)}
                    <span className="ftable__model">{r.spec.displayName}</span>
                  </span>
                </td>
                <td>
                  <span className={cx('ftable__mode', m.tone !== 'ok' && `t-${m.tone}`)}>
                    <span className={`dot dot--${m.tone}`} /> {m.label}
                  </span>
                </td>
                <td>
                  <span className="ftable__health">
                    <HealthBar value={h} width={48} />
                    <span className={cx('num', `t-${healthTone(h)}`)}>{pct(h)}</span>
                  </span>
                </td>
                <td className="ta-r num">{pct(maxLoad(r))}</td>
                <td className={cx('ta-r num', hot.t >= hot.warn && 't-warn')}>
                  {u(hot.t, 0, '°C')}
                  {hot.joint >= 0 && <span className="ftable__sub mono"> {r.spec.joints[hot.joint]?.tag}</span>}
                </td>
                <td className="ta-r num">{powerText(s.powerW)}</td>
                <td className={cx('ta-r num', !firstCycle && (Math.abs(eDev) > 0.15 ? 't-alert' : Math.abs(eDev) > 0.06 ? 't-warn' : ''))}>
                  {firstCycle ? (
                    <span className="ftable__sub">first cycle running</span>
                  ) : (
                    <>
                      {num(s.cycleEnergyWh, 1)}
                      {NB}Wh <span className="ftable__sub">{dev(s.cycleEnergyWh, s.cycleEnergyExpectedWh)}</span>
                    </>
                  )}
                </td>
                <td className="ta-r num">
                  {firstCycle ? '–' : u(s.cycleTimeS, 1, 's')} <span className="ftable__sub">/ {num(s.cycleTimeNominalS, 1)}</span>
                </td>
                <td className={cx('ftable__finding', f && STAGE_ORDER[f.stage] >= 1 && 't-alert')}>
                  {f ? `${f.title} · ${windowText(f)}` : <span className="muted">–</span>}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
