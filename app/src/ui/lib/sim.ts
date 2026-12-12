/** Helpers that read the live simulation for the UI. Everything here uses only the shared contract. */
import { useSyncExternalStore } from 'react';
import { getEngine, getOps } from '../../app/runtime';
import type { ComponentKind, Finding, RobotSim, Series, WorkOrder } from '../../sim/contract';
import { LAYOUT } from '../../sim/layout';
import { STAGE_ORDER } from './words';

/* One shared poller for `ops.revision`; components subscribe through useSyncExternalStore. */
const revListeners = new Set<() => void>();
let revValue = -1;
let revTimer = 0;

function safeRevision(): number {
  try {
    return getOps().revision;
  } catch {
    return -1;
  }
}

function subscribeRevision(cb: () => void): () => void {
  revListeners.add(cb);
  if (!revTimer) {
    revValue = safeRevision();
    revTimer = window.setInterval(() => {
      const r = safeRevision();
      if (r !== revValue) {
        revValue = r;
        revListeners.forEach((l) => l());
      }
    }, 160);
  }
  return () => {
    revListeners.delete(cb);
    if (!revListeners.size && revTimer) {
      window.clearInterval(revTimer);
      revTimer = 0;
    }
  };
}

/** Re-render when `ops.revision` changes (findings, work orders, scenarios, events). */
export function useRevision(): number {
  return useSyncExternalStore(subscribeRevision, () => (revTimer ? revValue : safeRevision()));
}

/** Test Lab copies use ids like `LAB:A2:test`; they are not fleet robots. */
export function isLabId(id: string | null | undefined): boolean {
  return !!id && id.startsWith('LAB:');
}

/** The fleet robot behind an id: a lab copy maps to its source robot. */
export function fleetRobotId(id: string | null | undefined): string | null {
  if (!id) return null;
  if (isLabId(id)) return id.split(':')[1] || null;
  return id;
}

export function robotById(id: string | null | undefined): RobotSim | undefined {
  if (!id) return undefined;
  try {
    return getEngine().getRobot(id);
  } catch {
    return undefined;
  }
}

export function robots(): RobotSim[] {
  try {
    return getEngine().robots;
  } catch {
    return [];
  }
}

export function lineName(lineId: string): string {
  return LAYOUT.lines.find((l) => l.id === lineId)?.name ?? `Line ${lineId}`;
}

/** "Line A" from "Line A · Body shop". */
export function lineShort(lineId: string): string {
  return `Line ${lineId}`;
}

/** "ABB 2" from "ABB 2 · Line A". */
export function robotShort(r: RobotSim | undefined): string {
  if (!r) return '–';
  return r.name.split('·')[0].trim() || r.id;
}

export function jointLabel(r: RobotSim | undefined, j: number): string {
  if (!r || j < 0) return 'Robot';
  return r.spec.joints[j]?.label ?? `Joint ${j + 1}`;
}

export function openFindings(): Finding[] {
  try {
    return getOps().findings;
  } catch {
    return [];
  }
}

export function sortFindings(list: Finding[]): Finding[] {
  return [...list].sort((a, b) => STAGE_ORDER[b.stage] - STAGE_ORDER[a.stage] || (a.rulHours?.low ?? 1e9) - (b.rulHours?.low ?? 1e9));
}

export function findingById(id: string | null | undefined): Finding | undefined {
  if (!id) return undefined;
  return openFindings().find((f) => f.id === id);
}

export function findingFor(robotId: string, joint: number, component: ComponentKind): Finding | undefined {
  return openFindings().find((f) => f.robotId === robotId && f.joint === joint && f.component === component);
}

export function findingsForRobot(robotId: string): Finding[] {
  return sortFindings(openFindings().filter((f) => f.robotId === robotId));
}

export function workOrderById(id: string | null | undefined): WorkOrder | undefined {
  if (!id) return undefined;
  try {
    return getOps().workOrders.find((w) => w.id === id);
  } catch {
    return undefined;
  }
}

/* ── Series statistics (no allocation) ─────────────────────────────────────── */

/** Latest value of a series, or NaN. */
export function lastValue(s: Series | undefined): number {
  if (!s || s.length === 0) return NaN;
  return s.v[(s.head - 1 + s.capacity) % s.capacity];
}

/** First (oldest) value of a series, or NaN. */
export function firstValue(s: Series | undefined): number {
  if (!s || s.length === 0) return NaN;
  return s.v[(s.head - s.length + s.capacity) % s.capacity];
}

/** RMS of samples within the last `seconds` of the series' own time axis. */
export function recentRms(s: Series | undefined, seconds: number): number {
  if (!s || s.length === 0) return NaN;
  const lastI = (s.head - 1 + s.capacity) % s.capacity;
  const tEnd = s.t[lastI];
  let sum = 0;
  let n = 0;
  for (let i = 0; i < s.length; i++) {
    const k = (lastI - i + s.capacity) % s.capacity;
    if (tEnd - s.t[k] > seconds) break;
    const v = s.v[k];
    sum += v * v;
    n++;
  }
  return n ? Math.sqrt(sum / n) : NaN;
}

/** Mean of samples within the last `window` of the series' time axis. */
export function recentMean(s: Series | undefined, window: number): number {
  if (!s || s.length === 0) return NaN;
  const lastI = (s.head - 1 + s.capacity) % s.capacity;
  const tEnd = s.t[lastI];
  let sum = 0;
  let n = 0;
  for (let i = 0; i < s.length; i++) {
    const k = (lastI - i + s.capacity) % s.capacity;
    if (tEnd - s.t[k] > window) break;
    sum += s.v[k];
    n++;
  }
  return n ? sum / n : NaN;
}

/** Busiest joint right now (highest load factor). */
export function busiestJoint(r: RobotSim): number {
  let best = 0;
  let bv = -Infinity;
  r.state.joints.forEach((j, i) => {
    const v = Number.isFinite(j.loadFactor) ? j.loadFactor : 0;
    if (v > bv) {
      bv = v;
      best = i;
    }
  });
  return best;
}

/** Residual of measured vs twin current over the last recorded cycle, per joint (0 = identical). */
export function cycleResidual(r: RobotSim, joint: number): number {
  const c = r.lastCycle;
  if (!c) return NaN;
  const m = c.current[joint];
  const e = c.currentExpected[joint];
  if (!m || !e) return NaN;
  let se = 0;
  let sd = 0;
  const n = Math.min(m.length, e.length);
  for (let k = 0; k < n; k++) {
    const d = m[k] - e[k];
    sd += d * d;
    se += e[k] * e[k];
  }
  if (se <= 1e-12) return NaN;
  return Math.sqrt(sd / se);
}

export function safe<T>(fn: () => T, fallback: T): T {
  try {
    const v = fn();
    return v ?? fallback;
  } catch {
    return fallback;
  }
}
