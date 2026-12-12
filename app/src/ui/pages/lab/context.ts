import { createContext, useContext, useSyncExternalStore } from 'react';
import type { LabContext } from './session';
import type { Val } from './settings';

export const LabCtx = createContext<LabContext | null>(null);

export function useLab(): LabContext {
  const c = useContext(LabCtx);
  if (!c) throw new Error('useLab outside a lab');
  return c;
}

/** One variable's value; re-renders only the calling row when it changes. */
export function useVal(key: string): Val | undefined {
  const ctx = useLab();
  return useSyncExternalStore(
    (cb) => ctx.store.subscribe(key, cb),
    () => ctx.store.get(key),
  );
}

/** Re-render when lab events or samples change. */
export function useLabRev(): number {
  const ctx = useLab();
  return useSyncExternalStore(
    (cb) => ctx.subscribe(cb),
    () => ctx.rev,
  );
}

/** Re-render on any variable change (cheap version counter). */
export function useStoreVersion(): number {
  const ctx = useLab();
  return useSyncExternalStore(
    (cb) => ctx.store.subscribeAny(cb),
    () => ctx.store.version,
  );
}
