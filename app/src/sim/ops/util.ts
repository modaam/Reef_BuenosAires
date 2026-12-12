/**
 * Small shared helpers for the operations layer (no DOM, no React).
 */
import type { ComponentKind, Finding, RobotSim } from '../contract';

export type Brand = 'ur' | 'abb';

/**
 * What a finding is about, finer than the contract's `component` (one contract component can have
 * several kinds, e.g. motor wear vs motor cooling).
 */
export type FindingKind =
  | 'gearbox'
  | 'bearing'
  | 'motor'
  | 'cooling'
  | 'brake'
  | 'encoder'
  | 'cable'
  | 'balancer'
  | 'mount'
  | 'cabinet'
  | 'supply'
  | 'phase'
  | 'power'
  | 'hot'
  | 'cold'
  | 'humidity'
  | 'vibration'
  | 'payload'
  | 'collision'
  | 'cycle'
  | 'energy'
  | 'accuracy';

/** Contract component reported for each finding kind. */
export const KIND_COMPONENT: Record<FindingKind, Finding['component']> = {
  gearbox: 'gearbox',
  bearing: 'bearing',
  motor: 'motor',
  cooling: 'motor',
  brake: 'brake',
  encoder: 'encoder',
  cable: 'cable',
  balancer: 'balancer',
  mount: 'mount',
  cabinet: 'controller',
  supply: 'supply',
  phase: 'supply',
  power: 'supply',
  hot: 'environment',
  cold: 'environment',
  humidity: 'environment',
  vibration: 'environment',
  payload: 'process',
  collision: 'process',
  cycle: 'process',
  energy: 'process',
  accuracy: 'process',
};

/** Finding kinds that live at line level (one finding per line, not per robot). */
export const LINE_KINDS: ReadonlySet<FindingKind> = new Set<FindingKind>(['supply', 'phase', 'power', 'hot', 'cold', 'humidity', 'vibration']);

/** Joint components that the twin can synthesise a fault for. */
export const JOINT_COMPONENTS: readonly ComponentKind[] = ['gearbox', 'bearing', 'motor', 'brake', 'encoder', 'cable'];
export const ALL_COMPONENTS: readonly ComponentKind[] = ['motor', 'gearbox', 'bearing', 'encoder', 'brake', 'cable', 'balancer', 'mount'];
export const COMPONENT_INDEX: Record<ComponentKind, number> = {
  motor: 0,
  gearbox: 1,
  bearing: 2,
  encoder: 3,
  brake: 4,
  cable: 5,
  balancer: 6,
  mount: 7,
};
export const NC = ALL_COMPONENTS.length;
export const NJ = 6;

export function brandOf(robot: { model: RobotSim['model'] }): Brand {
  return robot.model === 'ur10e' ? 'ur' : 'abb';
}

export function clamp(x: number, lo: number, hi: number): number {
  return x < lo ? lo : x > hi ? hi : x;
}

export function clamp01(x: number): number {
  return x < 0 ? 0 : x > 1 ? 1 : x;
}

export function isFiniteNum(x: unknown): x is number {
  return typeof x === 'number' && Number.isFinite(x);
}

/** "Axis 2" (ABB) or "Elbow" (UR); falls back to "Joint n". */
export function jointLabel(robot: RobotSim, joint: number): string {
  if (joint < 0) return '';
  return robot.spec?.joints?.[joint]?.label ?? `Joint ${joint + 1}`;
}

/** True when the robot is producing (moving through its program). */
export function isProducing(robot: RobotSim): boolean {
  const m = robot.state.mode;
  return m === 'running' || m === 'reduced';
}

export function isStopped(robot: RobotSim): boolean {
  const m = robot.state.mode;
  return m === 'protective_stop' || m === 'fault' || m === 'powered_off' || m === 'idle';
}

/** Format a number with a fixed number of decimals, dropping "-0". */
export function fmt(x: number, digits = 0): string {
  if (!Number.isFinite(x)) return '–';
  const s = x.toFixed(digits);
  return s === '-0' || /^-0\.0+$/.test(s) ? s.slice(1) : s;
}

/** Signed percentage: "+23 %". */
export function fmtSignedPct(fraction: number, digits = 0): string {
  const v = fraction * 100;
  const s = fmt(Math.abs(v), digits);
  return `${v >= 0 ? '+' : '−'}${s} %`;
}

export function fmtMoney(x: number): string {
  return `EUR ${Math.round(x).toLocaleString('en-US')}`;
}

/** Root mean square of an array slice. */
export function rms(a: ArrayLike<number>, n = a.length): number {
  if (n <= 0) return 0;
  let s = 0;
  for (let i = 0; i < n; i++) s += a[i] * a[i];
  return Math.sqrt(s / n);
}

/** Sum of squared differences. */
export function sse(a: ArrayLike<number>, b: ArrayLike<number>, n: number): number {
  let s = 0;
  for (let i = 0; i < n; i++) {
    const d = a[i] - b[i];
    s += d * d;
  }
  return s;
}

/** Least-squares slope and its standard error of y over x. */
export function linearFit(x: ArrayLike<number>, y: ArrayLike<number>, from: number, to: number): { slope: number; intercept: number; se: number } | null {
  const n = to - from;
  if (n < 3) return null;
  let sx = 0;
  let sy = 0;
  for (let i = from; i < to; i++) {
    sx += x[i];
    sy += y[i];
  }
  const mx = sx / n;
  const my = sy / n;
  let sxx = 0;
  let sxy = 0;
  for (let i = from; i < to; i++) {
    const dx = x[i] - mx;
    sxx += dx * dx;
    sxy += dx * (y[i] - my);
  }
  if (sxx <= 1e-12) return null;
  const slope = sxy / sxx;
  const intercept = my - slope * mx;
  let ssr = 0;
  for (let i = from; i < to; i++) {
    const r = y[i] - (intercept + slope * x[i]);
    ssr += r * r;
  }
  const se = n > 2 ? Math.sqrt(ssr / (n - 2) / sxx) : 0;
  return { slope, intercept, se };
}

/** Planar distance between two points (x, y). */
export function dist2d(a: readonly number[], b: readonly number[]): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1]);
}
