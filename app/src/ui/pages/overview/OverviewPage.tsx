/**
 * Overview: the product home, problem first. The status headline, Diagnose (each robot that needs
 * attention with its part, cause and next action, or one calm line), the robots (problems first), then
 * Predict (gearbox life) beside the plant numbers and plant power.
 */
import { useTick } from '../../../app/runtime';
import { DiagnoseSection, PlantSection, PredictSection, RobotTiles, plantSubline, statusHeadline } from '../../blocks/plant';
import { useRevision } from '../../lib/sim';

export function OverviewPage() {
  useTick(4);
  useRevision();
  return (
    <div className="page page--scroll ov">
      <header className="pagehead">
        <div className="pagehead__titles">
          <h1 className="pagehead__title">{statusHeadline()}</h1>
          <p className="pagehead__sub">{plantSubline()}</p>
        </div>
      </header>

      <DiagnoseSection />
      <RobotTiles />
      <div className="ov__pair">
        <PredictSection />
        <PlantSection />
      </div>
    </div>
  );
}
