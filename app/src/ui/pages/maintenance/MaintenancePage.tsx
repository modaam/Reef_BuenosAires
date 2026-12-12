// OWNER: maintenance. Plant-wide maintenance: findings and work orders as a list, the selected one in a side pane.
import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { AnimatePresence, motion, useIsPresent, useReducedMotion, type Variants } from 'motion/react';
import { getEngine, getOps, useTick } from '../../../app/runtime';
import { useUi } from '../../../app/uiStore';
import type { Finding, FindingStage, WorkOrder, WorkOrderStatus } from '../../../sim/contract';
import { countWord, moneyCompact, num, stamp } from '../../lib/format';
import { navigate } from '../../lib/router';
import { robotById, sortFindings, useRevision } from '../../lib/sim';
import { predictText } from '../../blocks/findings';
import { STAGE, WO_STATUS } from '../../lib/words';
import { IconCheck } from '../../components/Icons';
import { Button, Chip, Seg, StageBadge, cx } from '../../components/Primitives';
import { Guard } from '../../components/Guard';
import { FindingDetail } from './FindingDetail';
import { OrderDetail } from './OrderDetail';
import { EASE_IN_OUT, EASE_OUT, ageText, plural, robotName, simNow } from './shared';
import './maintenance.css';

export interface MaintenancePageProps {
  /** Finding or work order to open, from the route (#/maintenance/finding/f3, #/maintenance/order/w2), or null. */
  findingId: string | null;
  workOrderId: string | null;
}

const STAGES: FindingStage[] = ['watch', 'degrading', 'critical', 'failed'];
const STAGE_HINT: Record<FindingStage, string> = {
  watch: 'Early sign',
  degrading: 'Failure predicted',
  critical: 'Failure close',
  failed: 'Repair now',
};
const WO_ORDER: Record<WorkOrderStatus, number> = { in_progress: 0, scheduled: 1, done: 2, cancelled: 3 };

type View = 'findings' | 'orders';
type Filter = FindingStage | 'all';
/** How the last selection was made: keyboard moves are never animated. */
type Via = { current: 'pointer' | 'keyboard' };

export function MaintenancePage({ findingId, workOrderId }: MaintenancePageProps) {
  useRevision();
  useTick(2);
  const ops = getOps();
  const findings = sortFindings(ops.findings);
  const orders = [...ops.workOrders].sort(
    (a, b) => WO_ORDER[a.status] - WO_ORDER[b.status] || (b.finishedSimHours ?? b.startedSimHours ?? 0) - (a.finishedSimHours ?? a.startedSimHours ?? 0) || b.id.localeCompare(a.id),
  );
  const via = useRef<'pointer' | 'keyboard'>('pointer');
  const [view, setView] = useState<View>(workOrderId ? 'orders' : 'findings');
  const [filter, setFilter] = useState<Filter>('all');
  // Follow the route: opening a work order shows the work order list, opening a finding the findings.
  useEffect(() => {
    if (workOrderId) setView('orders');
    else if (findingId) setView('findings');
  }, [findingId, workOrderId]);

  const both = findings.length > 0 && orders.length > 0;
  const effView: View = findings.length === 0 ? 'orders' : orders.length === 0 ? 'findings' : view;
  const count = (s: FindingStage) => findings.filter((f) => f.stage === s).length;
  const effFilter: Filter = filter !== 'all' && count(filter) === 0 ? 'all' : filter;
  const shown = effFilter === 'all' ? findings : findings.filter((f) => f.stage === effFilter);
  const open = findingId !== null || workOrderId !== null;
  // After the first paint, the list or the empty state fades in when it replaces the other (first finding, last one closed).
  const still = !!useReducedMotion();
  const ready = useRef(false);
  useEffect(() => {
    ready.current = true;
  }, []);
  const enter = ready.current ? { opacity: 0, y: still ? 0 : 4 } : false;
  const enterT = { duration: 0.18, ease: EASE_OUT };
  // The severity strip is the filter: a cell shows that stage's findings, the same cell again shows all.
  const filtering = effView === 'findings' && effFilter !== 'all';
  const pickStage = (s: FindingStage) => {
    if (effView === 'findings' && effFilter === s) setFilter('all');
    else {
      setFilter(s);
      setView('findings');
    }
  };

  return (
    <div
      className={cx('mt', open && 'has-detail')}
      onPointerDownCapture={() => {
        via.current = 'pointer';
      }}
    >
      <section className="mt-list" aria-label="Findings and work orders">
        <Head findings={findings} orders={orders} />
        <SeverityStrip count={count} selected={effView === 'findings' ? effFilter : 'all'} onPick={pickStage} />

        {findings.length === 0 ? (
          <motion.div key="empty" initial={enter} animate={{ opacity: 1, y: 0 }} transition={enterT}>
            <EmptyFindings />
          </motion.div>
        ) : (
          (both || filtering) && (
            <motion.div key="list" className="mt-toolbar" initial={enter} animate={{ opacity: 1, y: 0 }} transition={enterT}>
              {both && (
                <Seg<View>
                  label="Show"
                  value={effView}
                  onChange={setView}
                  options={[
                    { value: 'findings', label: <SegLabel text="Findings" n={findings.length} /> },
                    { value: 'orders', label: <SegLabel text="Work orders" n={orders.length} /> },
                  ]}
                />
              )}
              {filtering && (
                <button type="button" className="linkbtn mt-showall" onClick={() => setFilter('all')}>
                  Show all
                </button>
              )}
            </motion.div>
          )
        )}

        {effView === 'findings' && findings.length > 0 && (
          <motion.div key="ftable" initial={enter} animate={{ opacity: 1, y: 0 }} transition={enterT}>
            {/* Keyed by filter: a filter change swaps the rows at once; only rows that appear or close later animate. */}
            <FindingsTable key={`f:${effFilter}`} list={shown} activeId={findingId} via={via} />
          </motion.div>
        )}
        {effView === 'orders' && orders.length > 0 && (
          <motion.div key="otable" initial={enter} animate={{ opacity: 1, y: 0 }} transition={enterT}>
            {findings.length === 0 && <h2 className="section-title mt-sectitle">Work orders</h2>}
            <OrdersTable list={orders} activeId={workOrderId} via={via} />
          </motion.div>
        )}
      </section>

      {open && <DetailPane findingId={findingId} workOrderId={workOrderId} via={via} />}
    </div>
  );
}

function SegLabel({ text, n }: { text: string; n: number }) {
  return (
    <span className="mt-seglabel">
      {text}
      <span className="mt-seglabel__n">{n}</span>
    </span>
  );
}

/* ── Header and severity strip ─────────────────────────────────────────────── */

function Head({ findings, orders }: { findings: Finding[]; orders: WorkOrder[] }) {
  const cur = getOps().kpis.currency;
  const nRobots = getEngine().robots.length;
  const active = orders.filter((w) => w.status === 'scheduled' || w.status === 'in_progress').length;
  const done = orders.filter((w) => w.status === 'done');
  const saved = done.reduce((a, w) => a + Math.max(0, (w.procedure.runToFailureCost || 0) - (w.procedure.totalCost || 0)), 0);
  const hit = new Set(findings.map((f) => f.robotId)).size;
  const parts: string[] = [];
  parts.push(findings.length ? `${plural(findings.length, 'open finding')} on ${plural(hit, 'robot')}` : `No open findings. All ${countWord(nRobots)} robots match their twin`);
  if (active) parts.push(`${plural(active, 'work order')} open`);
  if (done.length) parts.push(`${plural(done.length, 'repair')} done`);
  return (
    <header className="pagehead mt-pagehead">
      <div className="pagehead__titles">
        <h1 className="pagehead__title">Maintenance</h1>
        <p className="pagehead__sub">{parts.join('. ')}.</p>
      </div>
      {saved > 0 && (
        <div className="pagehead__actions">
          <span className="mt-saved" title="Run-to-failure cost minus planned repair cost, for the repairs done this session">
            <span className="mt-saved__v">{moneyCompact(saved, cur)}</span> saved by planned repairs
          </span>
        </div>
      )}
    </header>
  );
}

/** Open findings by severity. Each cell is also the list's filter (a stage with no findings cannot be picked). */
function SeverityStrip({ count, selected, onPick }: { count: (s: FindingStage) => number; selected: Filter; onPick: (s: FindingStage) => void }) {
  return (
    <div className="mt-sev" role="group" aria-label="Open findings by severity. Pick one to filter the list">
      {STAGES.map((s) => {
        const n = count(s);
        const on = selected === s;
        return (
          <button
            key={s}
            type="button"
            className={cx('mt-sev__cell', n > 0 && `is-${s}`, on && 'is-on')}
            aria-pressed={on}
            disabled={n === 0}
            title={n === 0 ? undefined : on ? 'Show all findings' : `Show only ${STAGE[s].label.toLowerCase()} findings`}
            onClick={() => onPick(s)}
          >
            <span className="mt-sev__label">
              <span className={cx('dot', `dot--${n > 0 ? STAGE[s].tone : 'off'}`)} aria-hidden="true" />
              {STAGE[s].label}
            </span>
            <span className="mt-sev__row">
              <span className="mt-sev__n">{n}</span>
              <span className="mt-sev__hint">{STAGE_HINT[s]}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

function EmptyFindings() {
  return (
    <div className="mt-empty">
      <span className="mt-empty__mark" aria-hidden="true">
        <IconCheck size={16} />
      </span>
      <h2 className="mt-empty__title">No open findings</h2>
      <p className="mt-empty__body">When a robot drifts from its twin, the finding appears here with its cause and the maker's procedure.</p>
      <Button variant="secondary" onClick={() => useUi.getState().setScenariosOpen(true)}>
        Open scenarios <span className="kbd">S</span>
      </Button>
    </div>
  );
}

/* ── Lists ─────────────────────────────────────────────────────────────────── */

/** Arrow keys (and j / k) move the selection through the rows, without animation. */
function useRowKeys(via: Via, onPick: (id: string) => void) {
  const ref = useRef<HTMLUListElement>(null);
  const onKeyDown = (e: KeyboardEvent<HTMLUListElement>) => {
    const down = e.key === 'ArrowDown' || e.key === 'j';
    const up = e.key === 'ArrowUp' || e.key === 'k';
    if (!down && !up) return;
    const rows = Array.from(ref.current?.querySelectorAll<HTMLButtonElement>('.mt-row') ?? []);
    if (!rows.length) return;
    const i = rows.indexOf(document.activeElement as HTMLButtonElement);
    const next = rows[i < 0 ? 0 : Math.max(0, Math.min(rows.length - 1, i + (down ? 1 : -1)))];
    e.preventDefault();
    if (!next || next === rows[i]) return;
    next.focus();
    via.current = 'keyboard';
    if (next.dataset.id) onPick(next.dataset.id);
  };
  return { ref, onKeyDown };
}

const ROW: Variants = {
  hidden: (still: boolean) => ({ opacity: 0, y: still ? 0 : 4 }),
  shown: { opacity: 1, y: 0, transition: { duration: 0.18, ease: EASE_OUT } },
  gone: (still: boolean) => ({ opacity: 0, y: still ? 0 : -4, transition: { duration: 0.14, ease: EASE_OUT } }),
};

function Rows({ children, label, via, onPick }: { children: ReactNode; label: string; via: Via; onPick: (id: string) => void }) {
  const keys = useRowKeys(via, onPick);
  return (
    <ul className="mt-rows" aria-label={label} ref={keys.ref} onKeyDown={keys.onKeyDown}>
      {children}
    </ul>
  );
}

function RowItem({ children }: { children: ReactNode }) {
  const still = !!useReducedMotion();
  return (
    <motion.li
      className="mt-rows__item"
      layout={still ? false : 'position'}
      custom={still}
      variants={ROW}
      initial="hidden"
      animate="shown"
      exit="gone"
      transition={{ layout: { duration: 0.2, ease: EASE_IN_OUT } }}
    >
      {children}
    </motion.li>
  );
}

function FindingsTable({ list, activeId, via }: { list: Finding[]; activeId: string | null; via: Via }) {
  const ops = getOps();
  const now = simNow();
  const pick = (id: string) => navigate({ page: 'maintenance', findingId: id, workOrderId: null });
  return (
    <div className="mt-table" role="region" aria-label="Findings">
      <div className="mt-thead mt-grid mt-grid--f" aria-hidden="true">
        <span>Severity</span>
        <span>Finding</span>
        <span className="c-robot">Robot</span>
        <span className="c-fail">Predicted failure</span>
        <span className="c-wo">Work order</span>
        <span className="c-age">Age</span>
      </div>
      <Rows label="Findings" via={via} onPick={pick}>
        <AnimatePresence initial={false}>
          {list.map((f) => {
            const r = robotById(f.robotId);
            const wo = f.workOrderId ? ops.workOrders.find((w) => w.id === f.workOrderId) : undefined;
            const active = activeId === f.id;
            return (
              <RowItem key={f.id}>
                <button
                  type="button"
                  className={cx('mt-row mt-grid mt-grid--f', active && 'is-active')}
                  data-id={f.id}
                  aria-current={active ? 'true' : undefined}
                  onClick={(e) => {
                    via.current = e.detail === 0 ? 'keyboard' : 'pointer';
                    pick(f.id);
                  }}
                >
                  <span className="c-stage">
                    <StageBadge stage={f.stage} />
                  </span>
                  <span className="c-main">
                    <span className="mt-row__title">{f.title}</span>
                    <span className="mt-row__desc">{f.diagnosis}</span>
                  </span>
                  <span className="c-robot">
                    <span className="mt-row__robot">{robotName(r)}</span>
                    <span className="mt-id mono">{f.robotId}</span>
                  </span>
                  <span className="c-fail">{f.stage === 'failed' ? 'Now' : predictText(f).text}</span>
                  <span className="c-wo">{wo ? <Chip tone={WO_STATUS[wo.status].tone}>{WO_STATUS[wo.status].label}</Chip> : <span className="mt-none">Not planned</span>}</span>
                  <span className="c-age" title={`First seen ${stamp(f.firstSeenSimHours, now)}`}>
                    {ageText(now - f.firstSeenSimHours)}
                  </span>
                </button>
              </RowItem>
            );
          })}
        </AnimatePresence>
      </Rows>
    </div>
  );
}

function orderProgress(w: WorkOrder, now: number): string {
  const n = w.procedure.steps.length;
  switch (w.status) {
    case 'in_progress':
      return `Step ${Math.min(w.stepIndex + 1, n)} of ${n} · ${num(w.progress * 100, 0)} %`;
    case 'scheduled':
      return w.when === 'now' ? 'Starts now' : 'Next planned stop';
    case 'done':
      return `Done ${stamp(w.finishedSimHours ?? now, now)}`;
    case 'cancelled':
      return 'Withdrawn';
  }
}

function OrdersTable({ list, activeId, via }: { list: WorkOrder[]; activeId: string | null; via: Via }) {
  const now = simNow();
  const pick = (id: string) => navigate({ page: 'maintenance', findingId: null, workOrderId: id });
  return (
    <div className="mt-table" role="region" aria-label="Work orders">
      <div className="mt-thead mt-grid mt-grid--w" aria-hidden="true">
        <span>Status</span>
        <span>Work order</span>
        <span className="c-robot">Robot</span>
        <span className="c-prog">Progress</span>
        <span className="c-age">Age</span>
      </div>
      <Rows label="Work orders" via={via} onPick={pick}>
        <AnimatePresence initial={false}>
          {list.map((w) => {
            const r = robotById(w.robotId);
            const active = activeId === w.id;
            const since = w.finishedSimHours ?? w.startedSimHours;
            return (
              <RowItem key={w.id}>
                <button
                  type="button"
                  className={cx('mt-row mt-grid mt-grid--w', active && 'is-active')}
                  data-id={w.id}
                  aria-current={active ? 'true' : undefined}
                  onClick={(e) => {
                    via.current = e.detail === 0 ? 'keyboard' : 'pointer';
                    pick(w.id);
                  }}
                >
                  <span className="c-stage">
                    <Chip tone={WO_STATUS[w.status].tone}>{WO_STATUS[w.status].label}</Chip>
                  </span>
                  <span className="c-main">
                    <span className="mt-row__title">{w.title}</span>
                    <span className="mt-id mono">{w.id}</span>
                  </span>
                  <span className="c-robot">
                    <span className="mt-row__robot">{robotName(r)}</span>
                    <span className="mt-id mono">{w.robotId}</span>
                  </span>
                  <span className="c-prog">{orderProgress(w, now)}</span>
                  <span className="c-age">{since !== null ? ageText(now - since) : ''}</span>
                </button>
              </RowItem>
            );
          })}
        </AnimatePresence>
      </Rows>
    </div>
  );
}

/* ── Detail pane ───────────────────────────────────────────────────────────── */

const LAYER: Variants = {
  hidden: { opacity: 0 },
  shown: { opacity: 1, transition: { duration: 0.14, ease: EASE_OUT } },
  gone: (instant: boolean) => ({ opacity: 0, transition: { duration: instant ? 0 : 0.12, ease: EASE_OUT } }),
};

function DetailPane({ findingId, workOrderId, via }: { findingId: string | null; workOrderId: string | null; via: Via }) {
  const still = !!useReducedMotion();
  const instant = via.current === 'keyboard';
  const key = findingId ? `f:${findingId}` : `w:${workOrderId}`;
  // The pane opens with a short slide from its edge; a keyboard open is instant.
  const [first] = useState(() => (instant ? false : { opacity: 0, x: still ? 0 : 12 }));
  return (
    <motion.aside className="mt-detail" aria-label="Detail" initial={first} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.22, ease: EASE_OUT }}>
      <AnimatePresence initial={false} custom={instant}>
        <DetailLayer key={key} instant={instant}>
          <Guard label="Detail" resetKey={key}>
            {findingId ? <FindingDetail findingId={findingId} /> : <OrderDetail workOrderId={workOrderId!} />}
          </Guard>
        </DetailLayer>
      </AnimatePresence>
    </motion.aside>
  );
}

/** One selection's content. A new selection fades in over the old one (opacity only). */
function DetailLayer({ children, instant }: { children: ReactNode; instant: boolean }) {
  const present = useIsPresent();
  return (
    <motion.div
      className="mt-dlayer"
      custom={instant}
      variants={LAYER}
      initial={instant ? false : 'hidden'}
      animate="shown"
      exit="gone"
      style={{ zIndex: present ? 1 : 0, pointerEvents: present ? undefined : 'none' }}
    >
      {children}
    </motion.div>
  );
}
