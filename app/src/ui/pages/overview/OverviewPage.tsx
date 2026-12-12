/** Overview: the plant dashboard. */
import { getOps, useTick } from '../../../app/runtime';
import { LAYOUT } from '../../../sim/layout';
import { AttentionCard, EnvCard, EventLog, FleetHealthCard, KpiCards, LinesCard, PlantPowerCard, envTiles, modeCounts } from '../../blocks/plant';
import { goFleet, goMaintenance } from '../../lib/nav';
import { lineName, robots, useRevision } from '../../lib/sim';
import { Button, Card, Chip } from '../../components/Primitives';

export function OverviewPage() {
  useTick(4);
  useRevision();
  const c = modeCounts(robots());
  const findings = getOps().findings.length;
  const chip =
    c.stopped > 0 ? (
      <Chip tone="alert">{c.stopped} stopped</Chip>
    ) : findings > 0 ? (
      <Chip tone="alert">
        {findings} open {findings === 1 ? 'finding' : 'findings'}
      </Chip>
    ) : c.reduced + c.service > 0 ? (
      <Chip tone="warn">{c.reduced + c.service} not at full speed</Chip>
    ) : (
      <Chip tone="ok">All running</Chip>
    );
  return (
    <div className="page page--scroll">
      <header className="pagehead">
        <div className="pagehead__titles">
          <h1 className="pagehead__title">Plant overview</h1>
          <p className="pagehead__sub">
            {LAYOUT.name} · {LAYOUT.lines.map((l) => lineName(l.id)).join(', ')} · {robots().length} robots, each running beside its physics twin
          </p>
        </div>
        <div className="pagehead__actions">
          {chip}
          <Button variant="secondary" onClick={() => goMaintenance()}>
            Maintenance
          </Button>
          <Button variant="primary" onClick={goFleet}>
            Open the fleet
          </Button>
        </div>
      </header>

      <div className="ov">
        <div className="ov__kpis">
          <KpiCards />
        </div>
        <div className="ov__attention">
          <AttentionCard />
        </div>
        <div className="ov__fleet">
          <FleetHealthCard />
        </div>
        <div className="ov__power">
          <PlantPowerCard />
        </div>
        <div className="ov__env">
          {envTiles().map((t) => (
            <EnvCard key={t.key} t={t} />
          ))}
        </div>
        <div className="ov__events">
          <Card label="Recent events" meta={<span className="mono card__meta-text">newest first · maker codes</span>} flush>
            <EventLog max={9} />
          </Card>
        </div>
        <div className="ov__lines">
          <LinesCard />
        </div>
      </div>
    </div>
  );
}
