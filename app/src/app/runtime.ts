/**
 * Runtime: creates the engine + operations layer and drives them once per animation frame.
 * OWNER: coordinator.
 *
 * There is no stand-in simulation any more: if the physics fails to start, the app shows its error state.
 */
import { useEffect, useReducer, useSyncExternalStore } from 'react';
import type { Engine, Ops } from '../sim/contract';
import { useUi } from './uiStore';

export type RuntimeStatus = 'loading' | 'ready' | 'error';

let engine: Engine | null = null;
let ops: Ops | null = null;
let status: RuntimeStatus = 'loading';
let errorMessage: string | null = null;
const statusListeners = new Set<() => void>();

function setStatus(s: RuntimeStatus, err: string | null = null) {
  status = s;
  errorMessage = err;
  statusListeners.forEach((l) => l());
}

let started = false;

export async function startRuntime(): Promise<void> {
  if (started) return;
  started = true;
  try {
    const core = await import('../sim/core');
    engine = await core.createEngine();
    ops = (await import('../sim/ops')).createOps(engine);
    if (import.meta.env.DEV) {
      // Dev handle for scripts/shot.mjs --eval and the console.
      (window as unknown as Record<string, unknown>).__reef = { ui: useUi, engine: () => engine, ops: () => ops, isMock: () => false };
    }
    setStatus('ready');
    let last = performance.now();
    const MAX_STEP = 0.05; // s, largest step the physics takes at once
    const MAX_CATCH_UP = 1.0; // s of real time made up per frame when frames arrive late (slow or throttled tab)
    const frame = (now: number) => {
      let elapsed = Math.min(MAX_CATCH_UP, Math.max(0, (now - last) / 1000));
      last = now;
      try {
        // Keep sim time in step with real time even when the browser delivers few frames.
        while (elapsed > 1e-4) {
          const dt = Math.min(MAX_STEP, elapsed);
          engine!.step(dt);
          ops!.update(dt);
          elapsed -= dt;
        }
      } catch (err) {
        console.error('[reef] simulation step failed:', err);
      }
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  } catch (err) {
    console.error(err);
    setStatus('error', err instanceof Error ? err.message : String(err));
  }
}

/** The engine. Only call after the runtime is ready (see `useRuntimeStatus`). */
export function getEngine(): Engine {
  if (!engine) throw new Error('Runtime not ready');
  return engine;
}

/** The operations layer. Only call after the runtime is ready. */
export function getOps(): Ops {
  if (!ops) throw new Error('Runtime not ready');
  return ops;
}

/** Kept for compatibility: the mock simulation was removed. */
export function isMock(): boolean {
  return false;
}

export function getRuntimeError(): string | null {
  return errorMessage;
}

export function useRuntimeStatus(): RuntimeStatus {
  return useSyncExternalStore(
    (cb) => {
      statusListeners.add(cb);
      return () => statusListeners.delete(cb);
    },
    () => status,
  );
}

/**
 * Re-render the calling component `hz` times per second so it can read fresh simulation state.
 * The simulation objects are mutated in place, so React needs this nudge. Keep hz low (4–12) for
 * panels; charts that need smooth motion should draw on a canvas in their own requestAnimationFrame.
 */
export function useTick(hz = 8): number {
  const [n, bump] = useReducer((x: number) => x + 1, 0);
  useEffect(() => {
    const id = window.setInterval(bump, 1000 / hz);
    return () => window.clearInterval(id);
  }, [hz]);
  return n;
}
