/** Builds the plain snapshot of the live plant that the Ask AI provider answers from. */
import { getEngine, getOps } from '../../app/runtime';
import type { RobotSim } from '../../sim/contract';
import { cycleResidual, fleetRobotId, robotShort, robots, safe } from '../lib/sim';
import { STOP_REASON } from '../lib/words';
import type { AskContext, AskFinding, AskRobot } from './provider';

function askRobot(r: RobotSim): AskRobot {
  const s = r.state;
  return {
    id: r.id,
    name: robotShort(r),
    mode: s.mode,
    stopped: s.mode === 'protective_stop' || s.mode === 'fault' || s.mode === 'powered_off',
    stopReason: s.stopReason ? STOP_REASON[s.stopReason] : null,
    stopJoint: s.stopJoint,
    codes: safe(() => getOps().codesFor(r.id), [] as { code: string; text: string }[]),
    powerKW: s.powerW / 1000,
    powerExpectedKW: s.powerExpectedW / 1000,
    energyKWh: s.energyKWh,
    joints: s.joints.map((j, i) => ({
      index: i,
      label: r.spec.joints[i]?.label ?? `Joint ${i + 1}`,
      windingC: j.tempWinding,
      windingExpectedC: j.tempExpected,
      windingWarnC: r.spec.joints[i]?.tempWarnC ?? NaN,
      load: j.loadFactor,
      gearLifeUsed: j.gearLifeUsed,
      currentOffTwin: cycleResidual(r, i),
    })),
  };
}

/** The plant as it is right now. `focusRobotId` is the robot the question is about (robot page), if any. */
export function buildAskContext(focusRobotId: string | null = null): AskContext {
  const ops = getOps();
  const k = ops.kpis;
  const findings: AskFinding[] = ops.findings.map((f) => {
    const p = safe(() => ops.getProcedure(f.id), null);
    return {
      id: f.id,
      robotId: f.robotId,
      joint: f.joint,
      part: f.title,
      diagnosis: f.diagnosis,
      stage: f.stage,
      confidence: f.confidence,
      hoursLeft: f.rulHours,
      action: f.action,
      codes: f.codes,
      procedure: p && {
        title: p.title,
        steps: p.steps.length,
        labourHours: p.labourHours,
        crew: p.crew,
        downtimeHours: p.downtimeHours,
        parts: p.parts.map((x) => ({ name: x.name, qty: x.qty })),
        totalCost: p.totalCost,
        runToFailureCost: p.runToFailureCost,
      },
    };
  });
  return {
    robots: robots().map(askRobot),
    findings,
    plant: {
      powerKW: k.powerKW,
      powerExpectedKW: k.powerExpectedKW,
      energyCostHour: k.energyCostHour,
      pricePerKWh: k.pricePerKWh,
      currency: k.currency,
      hoursRunning: getEngine().clock.simHours,
    },
    focusRobotId: focusRobotId ? fleetRobotId(focusRobotId) : null,
  };
}
