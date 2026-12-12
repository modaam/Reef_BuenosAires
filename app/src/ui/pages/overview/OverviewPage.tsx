/** Overview: the robots, the data panel (status, key numbers, closest to a limit), then plant power over time. */
import { useTick } from '../../../app/runtime';
import { DataPanel, MachineGrid, PlantPowerCard, RoomStrip, modeCounts } from '../../blocks/plant';
import { robots, useRevision } from '../../lib/sim';

export function OverviewPage() {
  useTick(4);
  useRevision();
  const c = modeCounts(robots());
  return (
    <div className="page page--scroll">
      <header className="shophead">
        <h1 className="shophead__title">Plant overview</h1>
        <p className="shophead__line">
          {c.running + c.reduced}/{c.total} robots running
        </p>
      </header>

      <div className="ov">
        <div className="ov__machines">
          <MachineGrid />
        </div>
        <div className="ov__status">
          <DataPanel />
        </div>
        <div className="ov__more">
          <PlantPowerCard />
          <RoomStrip />
        </div>
      </div>
    </div>
  );
}
