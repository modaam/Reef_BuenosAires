/**
 * Overview: the product home. Greeting, three small cards (Predict, Diagnose, Plant), the robots beside
 * the watch list, plant power, and the Ask AI bar docked at the bottom.
 */
import { memo, useMemo } from 'react';
import { useTick } from '../../../app/runtime';
import { AskChips, AskInput } from '../../ask/AskDrawer';
import { buildAskContext } from '../../ask/context';
import { suggestQuestions } from '../../ask/provider';
import { useAsk } from '../../ask/store';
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

/** Ask AI bar, docked at the bottom of the page: a wide input with three questions chosen from the present state; both open the conversation panel. */
const AskBar = memo(function AskBar() {
  const revision = useRevision();
  const slow = useTick(0.2); // the suggestions follow the plant; a few times a minute is plenty
  const questions = useMemo(() => suggestQuestions(buildAskContext()), [revision, slow]);
  const submit = (q: string) => void useAsk.getState().submit(q, null);
  return (
    <section className="askbar" aria-label="Ask AI">
      <AskChips questions={questions} onAsk={submit} />
      <div className="askbar__row">
        <span className="askorb" aria-hidden="true" />
        <AskInput onAsk={submit} />
      </div>
    </section>
  );
});

export function OverviewPage() {
  useTick(4);
  useRevision();
  const g = greeting();
  return (
    <div className="page">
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

      <AskBar />
    </div>
  );
}
