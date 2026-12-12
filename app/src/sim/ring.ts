/**
 * Ring-buffer time series used for all signal history. OWNER: coordinator (shared utility).
 */
import type { Series } from './contract';

export class RingSeries implements Series {
  readonly t: Float64Array;
  readonly v: Float32Array;
  head = 0;
  length = 0;
  readonly capacity: number;

  constructor(capacity: number) {
    this.capacity = capacity;
    this.t = new Float64Array(capacity);
    this.v = new Float32Array(capacity);
  }

  push(t: number, v: number): void {
    this.t[this.head] = t;
    this.v[this.head] = v;
    this.head = (this.head + 1) % this.capacity;
    if (this.length < this.capacity) this.length++;
  }

  clear(): void {
    this.head = 0;
    this.length = 0;
  }

  /** Most recent value, or `fallback` when empty. */
  last(fallback = 0): number {
    if (this.length === 0) return fallback;
    return this.v[(this.head - 1 + this.capacity) % this.capacity];
  }
}

/** Visit samples oldest → newest. */
export function forEachOrdered(s: Series, fn: (t: number, v: number, i: number) => void): void {
  const start = (s.head - s.length + s.capacity) % s.capacity;
  for (let i = 0; i < s.length; i++) {
    const k = (start + i) % s.capacity;
    fn(s.t[k], s.v[k], i);
  }
}

/** Copy to plain ordered arrays (oldest → newest). */
export function toArrays(s: Series): { t: Float64Array; v: Float32Array } {
  const t = new Float64Array(s.length);
  const v = new Float32Array(s.length);
  forEachOrdered(s, (tt, vv, i) => {
    t[i] = tt;
    v[i] = vv;
  });
  return { t, v };
}

/** Latest sample time, or 0 when empty. */
export function lastTime(s: Series): number {
  if (s.length === 0) return 0;
  return s.t[(s.head - 1 + s.capacity) % s.capacity];
}
