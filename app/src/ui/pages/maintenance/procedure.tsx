/** Procedure pieces shared by the finding detail and the work order: plan facts, cost facts, steps and parts. */
import type { Procedure, WorkOrder } from '../../../sim/contract';
import { NB, duration, minutes, money, num, pct } from '../../lib/format';
import { StepList } from '../../blocks/procedure';
import { KV } from '../../components/Primitives';
import { DSection } from './shared';

/** What the maker's procedure asks for: crew, labour, time out of production. */
export function PlanFacts({ proc }: { proc: Procedure }) {
  const work = proc.steps.reduce((a, s) => a + (Number.isFinite(s.minutes) ? s.minutes : 0), 0);
  return (
    <div className="mt-kv">
      <KV k="Crew" v={`${num(proc.crew, 0)} ${proc.crew === 1 ? 'technician' : 'technicians'}`} />
      <KV k="Work" v={minutes(work)} sub={`${proc.steps.length} steps`} />
      <KV k="Labour" v={`${num(proc.labourHours, 1)}${NB}h`} sub="person-hours" />
      <KV k="Robot out of production" v={duration(proc.downtimeHours)} />
    </div>
  );
}

/** Planned repair against letting it fail, as a list of figures. */
export function CostFacts({ proc, currency }: { proc: Procedure; currency: string }) {
  const saving = proc.runToFailureCost - proc.totalCost;
  return (
    <div className="mt-kv">
      <KV k="Parts" v={money(proc.partsCost, currency, 0)} />
      <KV k="Labour" v={money(proc.labourCost, currency, 0)} sub={`${num(proc.labourHours, 1)}${NB}h`} />
      <KV k="Lost production" v={money(proc.downtimeCost, currency, 0)} sub={`${duration(proc.downtimeHours)} out`} />
      <div className="kv mt-kv__total">
        <span className="kv__k">Planned repair</span>
        <span className="kv__v">{money(proc.totalCost, currency, 0)}</span>
      </div>
      <KV k="If it runs to failure" v={money(proc.runToFailureCost, currency, 0)} tone="alert" />
      {saving > 0 && (
        <KV k="Saved by planning" v={money(saving, currency, 0)} sub={`${pct(saving / Math.max(1, proc.runToFailureCost))} less than a failure`} />
      )}
    </div>
  );
}

/** The maker's steps as a section: plan before a work order, live checklist with one. */
export function StepsSection({ proc, wo, title = 'Procedure' }: { proc: Procedure; wo?: WorkOrder; title?: string }) {
  const n = proc.steps.length;
  const doneN = wo?.status === 'done' ? n : wo?.status === 'in_progress' ? Math.min(wo.stepIndex, n) : 0;
  return (
    <DSection title={title} meta={wo && (wo.status === 'in_progress' || wo.status === 'done') ? `${doneN} of ${n} done` : `${n} steps`}>
      <p className="mt-proc">
        <span className="mt-proc__title">{proc.title}</span>
        <span className="mt-proc__src">Follows {proc.source}</span>
      </p>
      <StepList proc={proc} wo={wo} />
    </DSection>
  );
}

export function PartsTable({ proc, currency }: { proc: Procedure; currency: string }) {
  return (
    <div className="mt-parts">
      <table>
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
              <td className="ta-r">{num(p.qty, 0)}</td>
              <td className="ta-r">{money(p.unitCost, currency, 0)}</td>
              <td className="ta-r">{money(p.unitCost * p.qty, currency, 0)}</td>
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
        {proc.parts.length > 0 && (
          <tfoot>
            <tr>
              <td colSpan={3}>Parts total</td>
              <td className="ta-r">{money(proc.partsCost, currency, 0)}</td>
            </tr>
          </tfoot>
        )}
      </table>
    </div>
  );
}
