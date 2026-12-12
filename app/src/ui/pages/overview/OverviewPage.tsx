/**
 * Overview: the product home. Greeting, the robots beside Diagnose (data sheet) and Predict (table of the
 * readings closest to a limit), the plant strip and plant power. Ask AI is a button in the top bar.
 */
import { useTick } from '../../../app/runtime';
import { DiagnoseCard, MachineGrid, PlantCard, PlantPowerCard, WatchList, attentionCount, modeCounts } from '../../blocks/plant';
import { DEMO_USER_NAME } from '../../lib/demo';
import { robots, useRevision } from '../../lib/sim';

/** "Hi Marco, all 8 robots are running." / "Hi Marco, 1 robot needs attention." */
function greeting(): string {
  const c = modeCounts(robots());
  const need = attentionCount();
  const moving = c.running + c.reduced;
  if (need > 0) return `Hi ${DEMO_USER_NAME}, ${need} ${need === 1 ? 'robot needs' : 'robots need'} attention.`;
  if (moving === c.total) return `Hi ${DEMO_USER_NAME}, all ${c.total} robots are running.`;
  return `Hi ${DEMO_USER_NAME}, ${moving} of ${c.total} robots are running.`;
}

export function OverviewPage() {
  useTick(4);
  useRevision();
  const g = greeting();
  return (
    <div className="page page--scroll">
      <header className="greet">
        <h1 className="greet__title">{g}</h1>
      </header>

      <div className="ov">
        <div className="ov__machines">
          <MachineGrid />
        </div>
        <div className="ov__status">
          <DiagnoseCard />
          <WatchList />
        </div>
      </div>

      <PlantCard />
      <PlantPowerCard />
    </div>
  );
}
