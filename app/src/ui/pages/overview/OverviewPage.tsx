/** Overview: the shop floor. The robots, what is wrong (if anything), and quieter plant figures below. */
import { useTick } from '../../../app/runtime';
import { ClosestCard, MachineGrid, PlantFigures, PlantPowerCard, RoomStrip, StatusPanel, modeCounts } from '../../blocks/plant';
import { robots, useRevision } from '../../lib/sim';

export function OverviewPage() {
  useTick(4);
  useRevision();
  const c = modeCounts(robots());
  return (
    <div className="page page--scroll">
      <header className="shophead">
        <h1 className="shophead__title">Shop floor</h1>
        <p className="shophead__line">
          {c.running + c.reduced}/{c.total} robots running
        </p>
      </header>

      <div className="ov">
        <div className="ov__machines">
          <MachineGrid />
        </div>
        <div className="ov__status">
          <StatusPanel />
        </div>
        <div className="ov__more">
          <PlantPowerCard />
          <ClosestCard />
          <PlantFigures />
          <RoomStrip />
        </div>
      </div>
    </div>
  );
}
