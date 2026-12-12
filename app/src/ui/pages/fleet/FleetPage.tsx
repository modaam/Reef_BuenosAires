/** Fleet: every robot as a card (live picture, state, health, three numbers, twin match) or as a sortable table. */
import type { MouseEvent } from 'react';
import { useTick } from '../../../app/runtime';
import { useUi } from '../../../app/uiStore';
import type { Finding, RobotSim } from '../../../sim/contract';
import { RobotThumb } from '../../../scene';
import { NB, dev, devFrac, num, pct, u } from '../../lib/format';
import { useLocal, type FleetFilter, type FleetSortKey } from '../../lib/localStore';
import { goRobot } from '../../lib/nav';
import { routeToHash } from '../../lib/router';
import { robotShort, robots, safe, useRevision } from '../../lib/sim';
import { healthTone } from '../../lib/words';
import { statusText } from '../../blocks/robot';
import { windowText } from '../../blocks/findings';
import { RobotHead, modelName, opsOrNull, severity, worstFinding, type Severity } from '../../blocks/plant';
import { IconCards, IconSort, IconTable } from '../../components/Icons';
import { Button, Code, Empty, HealthBar, JointStrip, ModeBadge, Seg, StageBadge, cx } from '../../components/Primitives';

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

function loadTone(load: number): 'warn' | 'alert' | null {
  return load > 1.05 ? 'alert' : load > 0.95 ? 'warn' : null;
}

function plainClick(e: MouseEvent): boolean {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return false;
  e.preventDefault();
  return true;
}

export function FleetPage() {
  useTick(4);
  useRevision();
  const filter = useLocal((s) => s.fleetFilter);
  const view = useLocal((s) => s.fleetView);
  const setFilter = useLocal((s) => s.setFleetFilter);
  const setView = useLocal((s) => s.setFleetView);
  const ready = opsOrNull() !== null;
  const all = robots();
  const rows = all.map((r) => {
    const f = worstFinding(r);
    return { r, f, sev: severity(r, f) };
  });
  const counts: Record<FleetFilter, number> = {
    all: all.length,
    irb6700: all.filter((r) => r.model === 'irb6700').length,
    ur10e: all.filter((r) => r.model === 'ur10e').length,
    attention: rows.filter((x) => x.sev.tone !== null).length,
  };
  const list = rows.filter((x) => (filter === 'all' ? true : filter === 'attention' ? x.sev.tone !== null : x.r.model === filter));
  const lines = new Set(all.map((r) => r.lineId)).size;
  const filters: { value: FleetFilter; label: string }[] = [
    { value: 'all', label: 'All' },
    { value: 'irb6700', label: 'ABB' },
    { value: 'ur10e', label: 'UR' },
    { value: 'attention', label: 'Needs attention' },
  ];
  return (
    <div className="page page--scroll">
      <header className="pagehead">
        <div className="pagehead__titles">
          <h1 className="pagehead__title">Fleet</h1>
          <p className="pagehead__sub">
            {all.length} {all.length === 1 ? 'robot' : 'robots'} on {lines} {lines === 1 ? 'line' : 'lines'}
          </p>
        </div>
      </header>
      <div className="fleetbar">
        <Seg
          label="Filter robots"
          value={filter}
          onChange={setFilter}
          options={filters.map((o) => ({
            value: o.value,
            disabled: o.value !== 'all' && counts[o.value] === 0,
            label: (
              <span className="segcount">
                {o.label}
                <span className={cx('segcount__n num', o.value === 'attention' && counts.attention > 0 && 'segcount__n--alert')}>{counts[o.value]}</span>
              </span>
            ),
          }))}
        />
        <Seg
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
      {!ready ? (
        <div className="fleet-state">
          <Empty title="Fleet data is not available">The plant connection is not ready yet. Robots appear as soon as their controllers report.</Empty>
        </div>
      ) : all.length === 0 ? (
        <div className="fleet-state">
          <Empty title="No robots connected">Robots appear here as soon as their controllers report.</Empty>
        </div>
      ) : list.length === 0 ? (
        <div className="fleet-state">
          <Empty title={filter === 'attention' ? 'Nothing needs attention' : 'No robots match this filter'}>
            {filter === 'attention' ? 'Every robot runs at programmed speed and matches its twin.' : 'Try another filter.'}
          </Empty>
          <div className="fleet-state__actions">
            <Button size="s" onClick={() => setFilter('all')}>
              Show all robots
            </Button>
          </div>
        </div>
      ) : view === 'cards' ? (
        <div className="fgrid">
          {list.map((x) => (
            <RobotCard key={x.r.id} r={x.r} f={x.f} sev={x.sev} />
          ))}
        </div>
      ) : (
        <FleetTable list={list} />
      )}
    </div>
  );
}

/* ── Card ──────────────────────────────────────────────────────────────────── */

/** What the robot is doing against its twin, in one line: a finding, a stop with its code, or a match. */
function TwinLine({ r, f, sev }: { r: RobotSim; f: Finding | undefined; sev: Severity }) {
  const ops = opsOrNull();
  const stopped = r.state.mode === 'protective_stop' || r.state.mode === 'fault';
  if (f)
    return (
      <span className={cx('fleetcard__twin', sev.tone && `fleetcard__twin--${sev.tone}`)}>
        <StageBadge stage={f.stage} />
        <span className="fleetcard__twin-text" title={`${f.title}: ${f.diagnosis}`}>
          {f.title}
        </span>
      </span>
    );
  if (stopped || r.state.mode !== 'running') {
    const st = statusText(r);
    const code = stopped && ops ? safe(() => ops.codesFor(r.id), [] as { code: string; text: string }[])[0] : undefined;
    return (
      <span className={cx('fleetcard__twin', sev.tone && `fleetcard__twin--${sev.tone}`)}>
        {code ? (
          <Code code={code.code} text={code.text} />
        ) : (
          <span className={cx('fleetcard__twin-text', st.tone !== 'ok' && st.tone !== 'off' && `t-${st.tone}`)}>{st.text}</span>
        )}
      </span>
    );
  }
  const joints = r.state.joints.map((_, i) => (ops ? safe(() => ops.jointHealth(r.id, i), NaN) : NaN));
  // All joints healthy: the sentence alone. The strip only appears when a joint is off, coloured by its status.
  const allOk = joints.every((h) => !Number.isFinite(h) || healthTone(h) === 'ok');
  return (
    <span className="fleetcard__twin">
      {!allOk && <JointStrip values={joints} />}
      <span className="fleetcard__twin-text muted">{allOk ? 'Every joint matches its twin' : 'Matches its twin'}</span>
    </span>
  );
}

export function RobotCard({ r, f, sev }: { r: RobotSim; f: Finding | undefined; sev: Severity }) {
  const ops = opsOrNull();
  const h = ops ? safe(() => ops.robotHealth(r.id), NaN) : NaN;
  const hot = hottest(r);
  const load = maxLoad(r);
  const lt = loadTone(load);
  const hotWarn = Number.isFinite(hot.warn) && hot.t >= hot.warn;
  const hover = useUi((s) => s.hoverRobotId === r.id);
  return (
    <a
      className={cx('fleetcard', sev.tone && `fleetcard--${sev.tone}`, r.state.mode === 'maintenance' && 'fleetcard--service', hover && 'is-hover')}
      href={routeToHash({ page: 'robot', robotId: r.id, tab: 'summary' })}
      aria-label={`${robotShort(r)}, open robot`}
      onClick={(e) => plainClick(e) && goRobot(r.id, 'summary')}
      onMouseEnter={() => useUi.getState().setHover(r.id)}
      onMouseLeave={() => useUi.getState().setHover(null)}
    >
      <span className="fleetcard__pic">
        <RobotThumb robotId={r.id} />
      </span>
      <RobotHead r={r} tone={sev.tone} />
      <span className="fleetcard__body">
        <span className="fleetcard__health">
          <span className="fleetcard__k">Health</span>
          <HealthBar value={h} thin />
          <span className={cx('fleetcard__hv num', healthTone(h) !== 'ok' && `t-${healthTone(h)}`)}>{pct(h)}</span>
        </span>
        <span className="fleetcard__figs">
          <span className="fleetcard__fig">
            <span className="fleetcard__k">Load</span>
            <span className={cx('fleetcard__v num', lt && `t-${lt}`)}>{pct(load)}</span>
          </span>
          <span className="fleetcard__fig">
            <span className="fleetcard__k">Hottest joint</span>
            <span className={cx('fleetcard__v num', hotWarn && 't-warn')}>
              {u(hot.t, 0, '°C')}
              {hot.joint >= 0 && <span className="fleetcard__tag mono">{r.spec.joints[hot.joint]?.tag}</span>}
            </span>
          </span>
          <span className="fleetcard__fig">
            <span className="fleetcard__k">Power</span>
            <span className="fleetcard__v num">{powerText(r.state.powerW)}</span>
          </span>
        </span>
      </span>
      <TwinLine r={r} f={f} sev={sev} />
    </a>
  );
}

/* ── Table ─────────────────────────────────────────────────────────────────── */

const COLS: { key: FleetSortKey; label: string; right?: boolean }[] = [
  { key: 'id', label: 'Robot' },
  { key: 'status', label: 'Status' },
  { key: 'health', label: 'Health' },
  { key: 'load', label: 'Max load', right: true },
  { key: 'winding', label: 'Hottest joint', right: true },
  { key: 'power', label: 'Power', right: true },
  { key: 'energy', label: 'Energy per cycle', right: true },
  { key: 'cycle', label: 'Cycle time', right: true },
];

function sortValue(r: RobotSim, key: FleetSortKey): number | string {
  const ops = opsOrNull();
  switch (key) {
    case 'id':
      return r.id;
    case 'status': {
      const order = { protective_stop: 0, fault: 0, powered_off: 1, reduced: 2, maintenance: 3, idle: 4, running: 5 } as const;
      return order[r.state.mode] ?? 9;
    }
    case 'health':
      return ops ? safe(() => ops.robotHealth(r.id), 1) : 1;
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

function FleetTable({ list }: { list: { r: RobotSim; f: Finding | undefined; sev: Severity }[] }) {
  const sort = useLocal((s) => s.fleetSort);
  const sortBy = useLocal((s) => s.sortFleetBy);
  const ops = opsOrNull();
  const rows = [...list].sort((a, b) => {
    const va = sortValue(a.r, sort.key);
    const vb = sortValue(b.r, sort.key);
    if (typeof va === 'string' && typeof vb === 'string') return va.localeCompare(vb) * sort.dir;
    const na = Number.isFinite(va as number) ? (va as number) : -Infinity;
    const nb = Number.isFinite(vb as number) ? (vb as number) : -Infinity;
    return (na - nb) * sort.dir;
  });
  return (
    <div className="ftable-wrap">
      <table className="ftable">
        <thead>
          <tr>
            {COLS.map((c) => (
              <th
                key={c.key}
                scope="col"
                className={cx(c.right && 'ta-r', sort.key === c.key && 'is-sorted')}
                aria-sort={sort.key === c.key ? (sort.dir === 1 ? 'ascending' : 'descending') : 'none'}
              >
                <button type="button" className="ftable__sort" onClick={() => sortBy(c.key)}>
                  {c.label}
                  <IconSort size={12} />
                </button>
              </th>
            ))}
            <th scope="col" className="ftable__plain">
              Open finding
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ r, f, sev }) => {
            const h = ops ? safe(() => ops.robotHealth(r.id), NaN) : NaN;
            const hot = hottest(r);
            const s = r.state;
            const load = maxLoad(r);
            const lt = loadTone(load);
            const eDev = devFrac(s.cycleEnergyWh, s.cycleEnergyExpectedWh);
            const firstCycle = s.task.cycles < 1 || !(s.cycleTimeS > 0);
            const href = routeToHash({ page: 'robot', robotId: r.id, tab: 'summary' });
            return (
              <tr
                key={r.id}
                className={cx(sev.tone && `ftable__row--${sev.tone}`)}
                onClick={() => goRobot(r.id, 'summary')}
                onMouseEnter={() => useUi.getState().setHover(r.id)}
                onMouseLeave={() => useUi.getState().setHover(null)}
              >
                <td>
                  <a
                    className="ftable__robot"
                    href={href}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (plainClick(e)) goRobot(r.id, 'summary');
                    }}
                  >
                    <span className="ftable__name">{robotShort(r)}</span>
                    <span className="ftable__id mono">{r.id}</span>
                    <span className="ftable__model">{modelName(r)}</span>
                  </a>
                </td>
                <td>
                  <ModeBadge mode={s.mode} />
                </td>
                <td>
                  <span className="ftable__health">
                    <HealthBar value={h} width={44} thin />
                    <span className={cx('num', healthTone(h) !== 'ok' && `t-${healthTone(h)}`)}>{pct(h)}</span>
                  </span>
                </td>
                <td className={cx('ta-r num', lt && `t-${lt}`)}>{pct(load)}</td>
                <td className={cx('ta-r num', Number.isFinite(hot.warn) && hot.t >= hot.warn && 't-warn')}>
                  {u(hot.t, 0, '°C')}
                  {hot.joint >= 0 && <span className="ftable__sub mono">{r.spec.joints[hot.joint]?.tag}</span>}
                </td>
                <td className="ta-r num">{powerText(s.powerW)}</td>
                <td className={cx('ta-r num', !firstCycle && (Math.abs(eDev) > 0.15 ? 't-alert' : Math.abs(eDev) > 0.06 ? 't-warn' : ''))}>
                  {firstCycle ? (
                    <span className="ftable__sub">First cycle</span>
                  ) : (
                    <>
                      {num(s.cycleEnergyWh, 1)}
                      {NB}Wh<span className="ftable__sub">{dev(s.cycleEnergyWh, s.cycleEnergyExpectedWh)}</span>
                    </>
                  )}
                </td>
                <td
                  className={cx('ta-r num', !firstCycle && s.cycleTimeNominalS > 0 && s.cycleTimeS > s.cycleTimeNominalS * 1.03 && 't-warn')}
                  title={`Planned ${u(s.cycleTimeNominalS, 1, 's')}`}
                >
                  {firstCycle ? '–' : u(s.cycleTimeS, 1, 's')}
                </td>
                <td className="ftable__finding">
                  {f ? (
                    <span className="ftable__find">
                      <StageBadge stage={f.stage} />
                      <span className="ftable__find-text" title={`${f.title}: ${f.diagnosis}`}>
                        {f.title}
                        {f.rulHours && f.stage !== 'failed' ? ` · ${windowText(f)}` : ''}
                      </span>
                    </span>
                  ) : (
                    <span className="ftable__none">None</span>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
