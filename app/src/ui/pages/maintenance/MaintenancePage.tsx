// OWNER: lab engineer. Plant-wide maintenance: findings, work orders, procedures and their costs.
import { useState } from 'react';
import { getEngine, getOps, useTick } from '../../../app/runtime';
import type { Finding, FindingStage, WorkOrder, WorkOrderStatus } from '../../../sim/contract';
import { NB, cap, countWord, failureWindow, money, moneyCompact, num, pct, stamp } from '../../lib/format';
import { navigate } from '../../lib/router';
import { robotById, useRevision } from '../../lib/sim';
import { windowText } from '../../blocks/findings';
import { COMPONENT, STAGE, STAGE_ORDER, isComponentKind } from '../../lib/words';
import { IconCheck, IconChevron } from '../../components/Icons';
import { Guard } from '../../components/Guard';
import { cx } from '../../components/Primitives';
import { FindingDetail } from './FindingDetail';
import { OrderDetail } from './OrderDetail';
import { WO_LABEL, robotName } from './shared';
import './maintenance.css';

export interface MaintenancePageProps {
  /** Finding or work order to open, from the route (#/maintenance/finding/f3, #/maintenance/order/w2), or null. */
  findingId: string | null;
  workOrderId: string | null;
}

const STAGES: FindingStage[] = ['failed', 'critical', 'degrading', 'watch'];

export function MaintenancePage({ findingId, workOrderId }: MaintenancePageProps) {
  useRevision();
  useTick(2);
  const ops = getOps();
  const findings = ops.findings;
  const orders = ops.workOrders;
  const open = findingId !== null || workOrderId !== null;
  const healthy = findings.length === 0;
  return (
    <div className={cx('mt', open && 'has-detail')}>
      <header className="mt-head">
        <div className="mt-head__titles">
          <h1 className="mt-head__title">Maintenance</h1>
          <p className="mt-head__sub">Findings from the twin, the work to fix them, and what planning it saves.</p>
        </div>
        <Summary findings={findings} orders={orders} />
      </header>
      <div className="mt-main">
        <section className="mt-list" aria-label="Findings and work orders">
          {healthy ? <Calm orders={orders} /> : <FindingsTable findings={findings} activeId={findingId} />}
          {(orders.length > 0 || !healthy) && <Board orders={orders} activeId={workOrderId} />}
        </section>
        {open && (
          <aside className="mt-detail" aria-label="Detail">
            <Guard label="Detail" resetKey={findingId ?? workOrderId ?? ''}>
              {findingId ? <FindingDetail key={findingId} findingId={findingId} /> : <OrderDetail key={workOrderId!} workOrderId={workOrderId!} />}
            </Guard>
          </aside>
        )}
      </div>
    </div>
  );
}

/* ── Summary band ──────────────────────────────────────────────────────────── */

function Summary({ findings, orders }: { findings: Finding[]; orders: WorkOrder[] }) {
  const cur = getOps().kpis.currency;
  const by = (s: FindingStage) => findings.filter((f) => f.stage === s).length;
  const running = orders.filter((w) => w.status === 'in_progress').length;
  const scheduled = orders.filter((w) => w.status === 'scheduled').length;
  const done = orders.filter((w) => w.status === 'done');
  const planned = done.reduce((a, w) => a + (w.procedure.totalCost || 0), 0);
  const avoided = done.reduce((a, w) => a + Math.max(0, (w.procedure.runToFailureCost || 0) - (w.procedure.totalCost || 0)), 0);
  const severe = by('degrading') + by('critical') + by('failed');
  return (
    <div className="mt-sum">
      <div className="mt-sum__item">
        <span className="micro">Open findings</span>
        <span className={cx('mt-sum__v', severe > 0 && 't-alert')}>{findings.length}</span>
        <span className="mt-sum__stages mono">
          {(['watch', 'degrading', 'critical', 'failed'] as FindingStage[]).map((s) => (
            <span key={s} className={cx('mt-sum__stage', by(s) > 0 && `is-${s}`)}>
              {STAGE[s].label} {by(s)}
            </span>
          ))}
        </span>
      </div>
      <div className="mt-sum__item">
        <span className="micro">Work in progress</span>
        <span className="mt-sum__v">{running}</span>
        <span className="mt-sum__sub mono">
          {scheduled} scheduled · {done.length} done
        </span>
      </div>
      <div className="mt-sum__item">
        <span className="micro">Planned repairs</span>
        <span className="mt-sum__v">{money(planned, cur, 0)}</span>
        <span className="mt-sum__sub mono">{done.length ? `${done.length} order${done.length > 1 ? 's' : ''} done` : 'no repair done yet'}</span>
      </div>
      <div className="mt-sum__item mt-sum__item--save">
        <span className="micro">Saved vs failure</span>
        <span className="mt-sum__v">
          {avoided > 0 && <span className="mt-sum__dot" />}
          {moneyCompact(avoided, cur)}
        </span>
        <span className="mt-sum__sub mono">run to failure minus planned</span>
      </div>
    </div>
  );
}

/* ── Findings table ────────────────────────────────────────────────────────── */

type SortKey = 'stage' | 'robot' | 'confidence' | 'window' | 'seen';

function partText(f: Finding): string {
  const r = robotById(f.robotId);
  const j = f.joint >= 0 && r ? r.spec.joints[f.joint] : undefined;
  const comp = isComponentKind(f.component) ? COMPONENT[f.component] : f.title.split('·').pop()?.trim() ?? f.title;
  return j ? `${j.label} · ${comp}` : comp;
}

function FindingsTable({ findings, activeId }: { findings: Finding[]; activeId: string | null }) {
  const [stage, setStage] = useState<FindingStage | 'all'>('all');
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: 'stage', dir: -1 });
  const ops = getOps();
  const now = getEngine().clock.simHours;
  const list = findings.filter((f) => stage === 'all' || f.stage === stage);
  const val = (f: Finding): number | string => {
    switch (sort.key) {
      case 'stage':
        return STAGE_ORDER[f.stage] * 1e6 - (f.rulHours?.low ?? 1e5);
      case 'robot':
        return `${f.robotId} ${partText(f)}`;
      case 'confidence':
        return f.confidence;
      case 'window':
        return f.stage === 'failed' ? -1 : f.rulHours?.low ?? 1e9;
      case 'seen':
        return f.firstSeenSimHours;
    }
  };
  list.sort((a, b) => {
    const x = val(a);
    const y = val(b);
    const c = typeof x === 'string' ? x.localeCompare(String(y)) : x - (y as number);
    return c * sort.dir || a.id.localeCompare(b.id);
  });
  const head = (key: SortKey, label: string, cls?: string, defDir: 1 | -1 = 1) => (
    <th className={cls} aria-sort={sort.key === key ? (sort.dir > 0 ? 'ascending' : 'descending') : 'none'}>
      <button
        type="button"
        className={cx('mt-th', sort.key === key && 'is-on')}
        onClick={() => setSort((s) => (s.key === key ? { key, dir: (s.dir * -1) as 1 | -1 } : { key, dir: defDir }))}
      >
        {label}
        <span className="mt-th__arrow">{sort.key === key ? (sort.dir > 0 ? '↑' : '↓') : ''}</span>
      </button>
    </th>
  );
  const count = (s: FindingStage) => findings.filter((f) => f.stage === s).length;
  return (
    <section className="mt-sec">
      <header className="mt-sec__head">
        <h2 className="mt-sec__title">Findings</h2>
        <div className="mt-chips" role="radiogroup" aria-label="Stage">
          <button type="button" role="radio" aria-checked={stage === 'all'} className={cx('mt-chip', stage === 'all' && 'is-on')} onClick={() => setStage('all')}>
            All <span className="mt-chip__n">{findings.length}</span>
          </button>
          {STAGES.map((s) => (
            <button
              key={s}
              type="button"
              role="radio"
              aria-checked={stage === s}
              disabled={count(s) === 0 && stage !== s}
              className={cx('mt-chip', `mt-chip--${s}`, stage === s && 'is-on')}
              onClick={() => setStage(stage === s ? 'all' : s)}
            >
              {STAGE[s].label} <span className="mt-chip__n">{count(s)}</span>
            </button>
          ))}
        </div>
      </header>
      <div className="mt-tablewrap">
        <table className="mt-table">
          <thead>
            <tr>
              {head('stage', 'Stage', 'c-stage', -1)}
              {head('robot', 'Robot · part', 'c-robot')}
              <th className="c-diag">
                <span className="mt-th mt-th--static">Diagnosis</span>
              </th>
              {head('confidence', 'Match', 'c-conf ta-r', -1)}
              {head('window', 'Failure', 'c-win')}
              <th className="c-action">
                <span className="mt-th mt-th--static">Action</span>
              </th>
              <th className="c-code">
                <span className="mt-th mt-th--static">Code</span>
              </th>
              <th className="c-conf2">
                <span className="mt-th mt-th--static">Confirmed</span>
              </th>
              <th className="c-wo">
                <span className="mt-th mt-th--static">Work order</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {list.map((f) => {
              const r = robotById(f.robotId);
              const wo = f.workOrderId ? ops.workOrders.find((w) => w.id === f.workOrderId) : undefined;
              const win = f.stage === 'failed' ? 'Failed' : failureWindow(f.rulHours);
              return (
                <tr
                  key={f.id}
                  className={cx('mt-row', activeId === f.id && 'is-active')}
                  onClick={() => navigate({ page: 'maintenance', findingId: f.id, workOrderId: null })}
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      navigate({ page: 'maintenance', findingId: f.id, workOrderId: null });
                    }
                  }}
                >
                  <td className="c-stage">
                    <span className={cx('stagetag', `stagetag--${f.stage}`)}>{STAGE[f.stage].label}</span>
                  </td>
                  <td className="c-robot">
                    <span className="mt-robot">
                      <span className="mono mt-robot__id">{f.robotId}</span>
                      <span className="mt-robot__name">{robotName(r)}</span>
                    </span>
                    <span className="mt-part">{partText(f)}</span>
                  </td>
                  <td className="c-diag">
                    <span className="mt-diag" title={f.diagnosis}>
                      {f.diagnosis}
                    </span>
                    <span className="mt-seen mono">since {stamp(f.firstSeenSimHours, now)}</span>
                  </td>
                  <td className="c-conf ta-r">
                    <span className="mt-conf">
                      <span className="mt-conf__v">{pct(f.confidence)}</span>
                      <span className="mt-conf__bar">
                        <span style={{ transform: `scaleX(${Math.max(0, Math.min(1, f.confidence))})` }} />
                      </span>
                    </span>
                  </td>
                  <td className={cx('c-win', f.stage !== 'watch' && win && 't-alert')}>{win ?? <span className="muted">{windowText(f)}</span>}</td>
                  <td className="c-action">
                    <span className="mt-action" title={f.action}>
                      {f.action}
                    </span>
                  </td>
                  <td className="c-code">
                    {f.codes[0] ? (
                      <span className="mt-code mono" title={f.codes[0].text}>
                        {f.codes[0].code}
                      </span>
                    ) : (
                      <span className="muted">–</span>
                    )}
                  </td>
                  <td className="c-conf2">{f.confirmed ? <IconCheck size={14} /> : <span className="muted">–</span>}</td>
                  <td className="c-wo">
                    {wo ? (
                      <span className={cx('mt-wotag mono', `is-${wo.status}`)}>
                        {wo.id} · {WO_LABEL[wo.status].label.toLowerCase()}
                      </span>
                    ) : (
                      <span className="muted">–</span>
                    )}
                  </td>
                </tr>
              );
            })}
            {list.length === 0 && (
              <tr>
                <td colSpan={9} className="mt-table__none">
                  No {stage === 'all' ? '' : STAGE[stage as FindingStage].label.toLowerCase() + ' '}findings.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

/* ── Work order board ──────────────────────────────────────────────────────── */

function Board({ orders, activeId }: { orders: WorkOrder[]; activeId: string | null }) {
  const cols: WorkOrderStatus[] = ['scheduled', 'in_progress', 'done'];
  if (orders.some((w) => w.status === 'cancelled')) cols.push('cancelled');
  return (
    <section className="mt-sec">
      <header className="mt-sec__head">
        <h2 className="mt-sec__title">Work orders</h2>
        <span className="mt-sec__meta mono">{orders.length ? `${orders.length} this session` : 'none yet'}</span>
      </header>
      <div className={cx('mt-board', cols.length === 4 && 'mt-board--4')}>
        {cols.map((c) => {
          const list = orders.filter((w) => w.status === c);
          if (c === 'done') list.sort((a, b) => (b.finishedSimHours ?? 0) - (a.finishedSimHours ?? 0));
          return (
            <div key={c} className="mt-col">
              <header className="mt-col__head">
                <span className="micro">{WO_LABEL[c].label}</span>
                <span className="mt-col__n mono">{list.length}</span>
              </header>
              {list.length === 0 ? (
                <p className="mt-col__empty">{c === 'scheduled' ? 'Nothing waiting.' : c === 'in_progress' ? 'No work running.' : 'Nothing finished yet.'}</p>
              ) : (
                list.slice(0, c === 'done' ? 6 : 20).map((w) => <OrderCard key={w.id} w={w} active={activeId === w.id} />)
              )}
              {c === 'done' && list.length > 6 && <p className="mt-col__more mono">and {list.length - 6} more</p>}
            </div>
          );
        })}
      </div>
    </section>
  );
}

function OrderCard({ w, active }: { w: WorkOrder; active: boolean }) {
  const r = robotById(w.robotId);
  const now = getEngine().clock.simHours;
  const cur = getOps().kpis.currency;
  const when =
    w.status === 'done'
      ? `done ${stamp(w.finishedSimHours ?? now, now)}`
      : w.status === 'in_progress'
        ? `step ${Math.min(w.stepIndex + 1, w.procedure.steps.length)} of ${w.procedure.steps.length}`
        : w.when === 'now'
          ? 'starts now'
          : 'at the next planned stop';
  return (
    <button
      type="button"
      className={cx('mt-card', `is-${w.status}`, active && 'is-active')}
      onClick={() => navigate({ page: 'maintenance', findingId: null, workOrderId: w.id })}
    >
      <span className="mt-card__top">
        <span className="mono mt-card__id">{w.id}</span>
        <span className="mt-card__robot">
          {w.robotId} · {robotName(r)}
        </span>
        {w.status === 'in_progress' && <span className="spin" aria-hidden="true" />}
        {w.status === 'done' && <IconCheck size={13} className="mt-card__ok" />}
      </span>
      <span className="mt-card__title">{w.title}</span>
      <span className="mt-card__bar">
        <span style={{ transform: `scaleX(${w.status === 'done' ? 1 : Math.max(0, Math.min(1, w.progress))})` }} />
      </span>
      <span className="mt-card__meta mono">
        <span>{when}</span>
        <span>{w.status === 'done' ? `saved ${moneyCompact(Math.max(0, w.procedure.runToFailureCost - w.procedure.totalCost), cur)}` : `${num(w.progress * 100, 0)}${NB}%`}</span>
      </span>
      <IconChevron size={12} className="mt-card__chev" />
    </button>
  );
}

/* ── Healthy plant ─────────────────────────────────────────────────────────── */

const HOW: [string, string][] = [
  ['Compare', 'Every cycle, the measured motor currents are compared with what the healthy twin expects for the same motion.'],
  ['Diagnose', 'A drift is matched against the twin’s synthetic faults: the part, the confidence and the time left before it fails.'],
  ['Plan', 'The maker’s procedure, parts and hours, with the cost of a planned repair next to the cost of letting it fail.'],
];

function Calm({ orders }: { orders: WorkOrder[] }) {
  const n = getEngine().robots.length;
  const done = orders.filter((w) => w.status === 'done');
  return (
    <>
      <section className="mt-calmhero">
        <span className="mt-calmhero__mark" aria-hidden="true">
          <IconCheck size={20} />
        </span>
        <div>
          <h2 className="mt-calmhero__title">No open findings.</h2>
          <p className="mt-calmhero__sub">
            {cap(countWord(n))} robots are within their twin's expectations.
            {done.length ? ` ${done.length} repair${done.length > 1 ? 's' : ''} finished this session; the most recent are below.` : ''}
          </p>
        </div>
      </section>
      {done.length === 0 && (
        <ol className="mt-how">
          {HOW.map(([t, d], i) => (
            <li key={t} className="mt-how__step">
              <span className="mt-how__n mono">{String(i + 1).padStart(2, '0')}</span>
              <span className="mt-how__t">{t}</span>
              <span className="mt-how__d">{d}</span>
            </li>
          ))}
        </ol>
      )}
    </>
  );
}
