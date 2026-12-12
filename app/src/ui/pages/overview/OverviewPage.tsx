/**
 * Overview: the product home, on one screen. The status headline; the eight robots with their live 3D
 * pictures and, beside them, Diagnose (the most urgent robot, or the plant's data sheet) and Predict
 * (gearbox life); below, two smaller cards: the plant numbers and plant power against the twin.
 */
import { useTick } from '../../../app/runtime';
import { DiagnoseCard, PlantCard, PlantPowerCard, PredictCard, RobotGrid, plantSubline, statusHeadline } from '../../blocks/plant';
import { useRevision } from '../../lib/sim';

export function OverviewPage() {
  useTick(4);
  useRevision();
  return (
    <div className="page ov">
      <header className="ov__head">
        <h1 className="pagehead__title">{statusHeadline()}</h1>
        <p className="pagehead__sub">{plantSubline()}</p>
      </header>
      <div className="ov__main">
        <RobotGrid />
        <div className="ov__side">
          <DiagnoseCard />
          <PredictCard />
        </div>
      </div>
      <div className="ov__foot">
        <PlantCard />
        <PlantPowerCard />
      </div>
    </div>
  );
}
