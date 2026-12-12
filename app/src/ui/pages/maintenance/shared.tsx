/** Small pieces used across the Maintenance page. */
import type { ReactNode } from 'react';
import type { RobotSim, WorkOrderStatus } from '../../../sim/contract';
import type { Tone } from '../../lib/words';
import { navigate } from '../../lib/router';
import { IconClose } from '../../components/Icons';

export function safe<T>(fn: () => T, fallback: T): T {
  try {
    const v = fn();
    return v ?? fallback;
  } catch {
    return fallback;
  }
}

/** "ABB 2" from "ABB 2 · Line A". */
export function robotName(r: RobotSim | undefined): string {
  if (!r) return '–';
  return r.name.split('·')[0].trim() || r.id;
}

export const WO_LABEL: Record<WorkOrderStatus, { label: string; tone: Tone }> = {
  scheduled: { label: 'Scheduled', tone: 'info' },
  in_progress: { label: 'In progress', tone: 'twin' },
  done: { label: 'Done', tone: 'ok' },
  cancelled: { label: 'Cancelled', tone: 'off' },
};

export const WO_WORD: Record<WorkOrderStatus, string> = {
  scheduled: 'scheduled for the next planned stop',
  in_progress: 'work in progress',
  done: 'done, robot back in production',
  cancelled: 'cancelled',
};

export function DetailHead({ kicker, title, sub, right }: { kicker: ReactNode; title: ReactNode; sub?: ReactNode; right?: ReactNode }) {
  return (
    <header className="mt-dhead">
      <div className="mt-dhead__titles">
        <span className="micro">{kicker}</span>
        <h2 className="mt-dhead__title">{title}</h2>
        {sub && <p className="mt-dhead__sub">{sub}</p>}
      </div>
      {right && <div className="mt-dhead__right">{right}</div>}
      <button
        type="button"
        className="iconbtn iconbtn--s mt-dhead__close"
        onClick={() => navigate({ page: 'maintenance', findingId: null, workOrderId: null })}
        aria-label="Close"
        title="Close"
      >
        <IconClose size={14} />
      </button>
    </header>
  );
}
