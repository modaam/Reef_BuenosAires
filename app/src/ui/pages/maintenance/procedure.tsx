/** Procedure pieces shared by the finding detail and the work order: summary, steps, parts, planned vs run to failure. */
import type { Procedure, WorkOrder } from '../../../sim/contract';
import { NB, duration, minutes, money, num, pct } from '../../lib/format';
import { STEP_KIND } from '../../lib/words';
import { IconCheck, StepIcon } from '../../components/Icons';
import { cx } from '../../components/Primitives';

export function ProcSummary({ proc }: { proc: Procedure }) {
  const total = proc.steps.reduce((a, s) => a + (Number.isFinite(s.minutes) ? s.minutes : 0), 0);
  const items: [string, string, string][] = [
    ['Work', minutes(total), `${proc.steps.length} steps`],
    ['Crew', num(proc.crew, 0), proc.crew === 1 ? 'technician' : 'technicians'],
    ['Labour', `${num(proc.labourHours, 1)}${NB}h`, 'person-hours'],
    ['Downtime', `${num(proc.downtimeHours, 1)}${NB}h`, 'robot out of production'],
  ];
  return (
    <div className="mt-psum">
      {items.map(([k, v, sub]) => (
        <div key={k} className="mt-psum__item">
          <span className="micro">{k}</span>
          <span className="mt-psum__v">{v}</span>
          <span className="mt-psum__sub">{sub}</span>
        </div>
      ))}
    </div>
  );
}

/** Numbered steps; with a work order the current one is highlighted and the done ones ticked. */
export function Steps({ proc, wo }: { proc: Procedure; wo?: WorkOrder }) {
  const running = wo?.status === 'in_progress';
  const done = wo?.status === 'done';
  return (
    <ol className="mt-steps">
      {proc.steps.map((s, i) => {
        const state = done ? 'done' : running ? (i < wo!.stepIndex ? 'done' : i === wo!.stepIndex ? 'current' : 'todo') : 'plan';
        return (
          <li key={i} className={cx('mt-step', `mt-step--${state}`)}>
            <span className="mt-step__n mono">{String(i + 1).padStart(2, '0')}</span>
            <span className="mt-step__mark" aria-hidden="true">
              {state === 'done' ? <IconCheck size={14} /> : state === 'current' ? <span className="spin" /> : <StepIcon kind={s.kind} />}
            </span>
            <span className="mt-step__main">
              <span className="mt-step__title">{s.title}</span>
              {(state === 'current' || state === 'plan') && s.detail && <span className="mt-step__detail">{s.detail}</span>}
            </span>
            <span className="mt-step__kind micro">{STEP_KIND[s.kind] ?? s.kind}</span>
            <span className="mt-step__min mono">{minutes(s.minutes)}</span>
          </li>
        );
      })}
    </ol>
  );
}

export function Parts({ proc, currency }: { proc: Procedure; currency: string }) {
  return (
    <table className="mt-parts">
      <thead>
        <tr>
          <th>Part</th>
          <th className="ta-r">Qty</th>
          <th className="ta-r">Unit</th>
          <th className="ta-r">Total</th>
        </tr>
      </thead>
      <tbody>
        {proc.parts.map((p, i) => (
          <tr key={i}>
            <td className="mt-parts__name">{p.name}</td>
            <td className="ta-r num">{num(p.qty, 0)}</td>
            <td className="ta-r num">{money(p.unitCost, currency, 0)}</td>
            <td className="ta-r num">{money(p.unitCost * p.qty, currency, 0)}</td>
          </tr>
        ))}
        {proc.parts.length === 0 && (
          <tr>
            <td colSpan={4} className="mt-parts__none">
              No parts needed.
            </td>
          </tr>
        )}
      </tbody>
      <tfoot>
        <tr>
          <td>Parts</td>
          <td />
          <td />
          <td className="ta-r num">{money(proc.partsCost, currency, 0)}</td>
        </tr>
      </tfoot>
    </table>
  );
}

export function CostCompare({ proc, currency }: { proc: Procedure; currency: string }) {
  const max = Math.max(proc.totalCost, proc.runToFailureCost, 1);
  const saving = proc.runToFailureCost - proc.totalCost;
  return (
    <div className="mt-cost">
      <div className="mt-cost__rows">
        <div className="mt-cost__row">
          <span>Parts</span>
          <span className="num">{money(proc.partsCost, currency, 0)}</span>
        </div>
        <div className="mt-cost__row">
          <span>
            Labour <span className="mono muted">{`${num(proc.labourHours, 1)}${NB}h`}</span>
          </span>
          <span className="num">{money(proc.labourCost, currency, 0)}</span>
        </div>
        <div className="mt-cost__row">
          <span>
            Lost production <span className="mono muted">{`${num(proc.downtimeHours, 1)}${NB}h out`}</span>
          </span>
          <span className="num">{money(proc.downtimeCost, currency, 0)}</span>
        </div>
      </div>
      <div className="mt-cost__bars">
        <div className="mt-cost__bar">
          <span className="mt-cost__label">Planned repair</span>
          <span className="mt-cost__track">
            <span className="is-plan" style={{ width: `${(proc.totalCost / max) * 100}%` }} />
          </span>
          <span className="mt-cost__v num">{money(proc.totalCost, currency, 0)}</span>
        </div>
        <div className="mt-cost__bar">
          <span className="mt-cost__label">Run to failure</span>
          <span className="mt-cost__track">
            <span className="is-rtf" style={{ width: `${(proc.runToFailureCost / max) * 100}%` }} />
          </span>
          <span className="mt-cost__v num t-alert">{money(proc.runToFailureCost, currency, 0)}</span>
        </div>
      </div>
      {saving > 0 && (
        <p className="mt-cost__save">
          Planning the repair saves <strong>{money(saving, currency, 0)}</strong>
          <span className="muted">
            {' '}
            · {pct(saving / proc.runToFailureCost)} less than an unplanned failure, {duration(proc.downtimeHours)} of downtime
          </span>
        </p>
      )}
    </div>
  );
}
