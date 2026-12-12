/** Small pieces used across the Maintenance page. */
import type { ReactNode } from 'react';
import { getEngine } from '../../../app/runtime';
import type { Finding, RobotSim, WorkOrderStatus } from '../../../sim/contract';
import { NB } from '../../lib/format';
import { goRobot } from '../../lib/nav';
import { navigate } from '../../lib/router';
import { robotById } from '../../lib/sim';
import { COMPONENT, WO_STATUS, isComponentKind, type Tone } from '../../lib/words';
import { IconClose } from '../../components/Icons';
import { ModeBadge } from '../../components/Primitives';

/** Motion curves from tokens.css, as arrays for `motion`. */
export const EASE_OUT = [0.23, 1, 0.32, 1] as const;
export const EASE_IN_OUT = [0.77, 0, 0.175, 1] as const;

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

/** Work order status words and tones (same as lib/words WO_STATUS). */
export const WO_LABEL: Record<WorkOrderStatus, { label: string; tone: Tone }> = WO_STATUS;

export const WO_WORD: Record<WorkOrderStatus, string> = {
  scheduled: 'Waiting for the next planned stop',
  in_progress: 'Work in progress',
  done: 'Done',
  cancelled: 'Cancelled',
};

/** The part a finding is about: "Gearbox" (with the joint as a second line), or the robot-level cause. */
export function partOf(f: Finding): { part: string; where: string | null } {
  const r = robotById(f.robotId);
  const j = f.joint >= 0 && r ? r.spec.joints[f.joint] : undefined;
  const part = isComponentKind(f.component) ? COMPONENT[f.component] : (f.title.split('·')[0]?.trim() ?? f.title);
  return { part, where: j ? `${j.label} (${j.tag})` : null };
}

/** Compact age for lists: "now", "12 min", "3 h", "2 d". */
export function ageText(hours: number): string {
  if (!Number.isFinite(hours) || hours < 0) return '–';
  if (hours < 1 / 60) return 'now';
  if (hours < 1) return `${Math.round(hours * 60)}${NB}min`;
  if (hours < 48) return `${Math.floor(hours)}${NB}h`;
  return `${Math.floor(hours / 24)}${NB}d`;
}

export function simNow(): number {
  return safe(() => getEngine().clock.simHours, 0);
}

/** "1 finding", "2 findings". */
export function plural(n: number, one: string, many = `${one}s`): string {
  return `${n} ${n === 1 ? one : many}`;
}

/** Ensure a sentence ends with a full stop. */
export function sentence(s: string): string {
  const t = s.trim();
  if (!t) return t;
  return /[.!?…]$/.test(t) ? t : `${t}.`;
}

/** Robot name as a link, its ID small, and its machine state. */
export function RobotRef({ robotId }: { robotId: string }) {
  const r = robotById(robotId);
  return (
    <span className="mt-robotref">
      <button type="button" className="linkbtn" onClick={() => goRobot(robotId, 'summary')}>
        {robotName(r)}
      </button>
      <span className="mt-id mono">{robotId}</span>
      {r && <ModeBadge mode={r.state.mode} />}
    </span>
  );
}

/** Detail pane header: badges and close on the first line, the title, then robot and context. */
export function DetailHead({ badges, title, meta }: { badges?: ReactNode; title: ReactNode; meta?: ReactNode }) {
  return (
    <header className="mt-dhead">
      <div className="mt-dhead__top">
        <div className="mt-dhead__badges">{badges}</div>
        <button
          type="button"
          className="iconbtn iconbtn--s"
          onClick={() => navigate({ page: 'maintenance', findingId: null, workOrderId: null })}
          aria-label="Close detail"
          title="Close (Esc)"
        >
          <IconClose size={14} />
        </button>
      </div>
      <h2 className="mt-dhead__title">{title}</h2>
      {meta && <div className="mt-dhead__meta">{meta}</div>}
    </header>
  );
}

/** A titled section of the detail pane (no card: sections are separated by hairlines). */
export function DSection({ title, meta, children, className }: { title?: ReactNode; meta?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={className ? `mt-dsec ${className}` : 'mt-dsec'}>
      {(title || meta) && (
        <header className="mt-dsec__head">
          {title && <h3 className="mt-dsec__title">{title}</h3>}
          {meta && <span className="mt-dsec__meta">{meta}</span>}
        </header>
      )}
      {children}
    </section>
  );
}
