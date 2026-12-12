/** Signal blocks: live controller signals of one joint, slow joint trends, robot-level trends. */
import { useMemo, useState, type ReactNode } from 'react';
import { getOps } from '../../app/runtime';
import type { RobotSim } from '../../sim/contract';
import { LiveTraces, type TraceRow } from '../charts/LiveTraces';
import { SeriesKey } from '../charts/SeriesKey';
import { ThresholdKey, TrendChart, type Threshold } from '../charts/TrendChart';
import { num } from '../lib/format';
import { busiestJoint, sortFindings } from '../lib/sim';
import { STAGE, STAGE_ORDER } from '../lib/words';
import { Card, Seg, cx } from '../components/Primitives';

const DEG = 180 / Math.PI;

/** Default joint for a robot's signal views: the joint of its worst finding, else the busiest one (decided once). */
export function useDefaultJoint(robot: RobotSim): number {
  const busiest = useMemo(() => busiestJoint(robot), [robot]);
  const worst = sortFindings(getOps().findings.filter((f) => f.robotId === robot.id && f.joint >= 0))[0];
  return worst ? worst.joint : busiest;
}

/** Worst finding stage per joint of a robot (watch, degrading, critical, failed). */
function worstStageByJoint(robot: RobotSim) {
  const out = new Map<number, keyof typeof STAGE>();
  for (const f of getOps().findings) {
    if (f.robotId !== robot.id || f.joint < 0) continue;
    const cur = out.get(f.joint);
    if (!cur || STAGE_ORDER[f.stage] > STAGE_ORDER[cur]) out.set(f.joint, f.stage);
  }
  return out;
}

/** Six joint tabs (J1…J6); a joint with an open finding is written in its severity colour. */
export function JointPicker({ robot, value, onChange }: { robot: RobotSim; value: number; onChange: (j: number) => void }) {
  const worst = worstStageByJoint(robot);
  return (
    <Seg
      size="s"
      label="Joint"
      value={value}
      onChange={onChange}
      options={robot.spec.joints.map((j) => {
        const st = worst.get(j.index);
        return {
          value: j.index,
          label: <span className={cx('mono', st && `t-${STAGE[st].tone}`)}>{j.tag}</span>,
          title: st ? `${j.label}, ${STAGE[st].label}` : j.label,
        };
      })}
    />
  );
}

/**
 * "Controller signals": position, motor current and following error of one joint, live (measured in ink,
 * twin / command in blue). Uncontrolled with its own joint picker, or controlled with `joint` (+ `onJoint`).
 */
export function SignalsCard({
  robot,
  joint: jointProp,
  onJoint,
  label = 'Controller signals',
  height = 50,
  picker = true,
}: {
  robot: RobotSim;
  joint?: number;
  onJoint?: (j: number) => void;
  label?: string;
  height?: number;
  picker?: boolean;
}) {
  const [picked, setPicked] = useState<number | null>(null);
  const auto = useDefaultJoint(robot);
  const joint = jointProp ?? picked ?? auto;
  const stage = worstStageByJoint(robot).get(joint);
  // the joint's measured current in its severity colour: orange degrading, red critical or failed
  const flagged: 'alert' | 'stop' | null = !stage || stage === 'watch' ? null : STAGE_ORDER[stage] >= 2 ? 'stop' : 'alert';
  const h = robot.history;
  const rows: TraceRow[] = [
    {
      key: 'q',
      label: 'Position',
      unit: '°',
      k: DEG,
      dp: 1,
      minSpan: 2,
      refLabel: 'command',
      get: () => ({ measured: h.fast('q', joint), expected: h.fast('qTarget', joint) }),
    },
    {
      key: 'i',
      label: 'Motor current',
      unit: 'A',
      dp: 1,
      minSpan: 0.5,
      tone: flagged ?? 'ink',
      get: () => ({ measured: h.fast('current', joint), expected: h.fast('currentExpected', joint) }),
    },
    {
      key: 'e',
      label: 'Following error',
      unit: 'arc-min',
      k: DEG * 60,
      dp: 2,
      minSpan: 0.4,
      zero: true,
      get: () => ({ measured: h.fast('followErr', joint) }),
    },
  ];
  const js = robot.spec.joints[joint];
  const setJoint = (j: number) => (onJoint ? onJoint(j) : setPicked(j));
  return (
    <Card
      label={label}
      meta={picker ? <JointPicker robot={robot} value={joint} onChange={setJoint} /> : <span className="card__meta-text">{js?.tag}, 50 Hz</span>}
    >
      <div className="sigcard__sub">
        <span className="sigcard__joint">
          {js?.label ?? '–'}
          {stage && <span className={`t-${STAGE[stage].tone}`}>, {STAGE[stage].label.toLowerCase()}</span>}
        </span>
        <SeriesKey
          items={[
            { label: 'Measured', tone: flagged ?? 'ink' },
            { label: 'Command and twin', tone: 'twin' },
          ]}
        />
      </div>
      <LiveTraces key={`${robot.id}:${joint}`} rows={rows} windowS={10} height={height} />
    </Card>
  );
}

/** One trend with a title, unit and threshold key. */
export function Trend({ title, unit, th = [], children }: { title: string; unit: string; th?: Threshold[]; children: ReactNode }) {
  return (
    <div className="trend">
      <div className="trend__head">
        <span className="trend__title">
          {title} <span className="trend__unit">{unit}</span>
        </span>
        <ThresholdKey items={th} />
      </div>
      {children}
    </div>
  );
}

/** Slow trends of one joint against the twin: winding temperature, friction, backlash, vibration. */
export function JointTrendsCard({ robot, joint, height = 120 }: { robot: RobotSim; joint: number; height?: number }) {
  const js = robot.spec.joints[joint];
  const j = robot.state.joints[joint];
  const h = robot.history;
  const bl = j?.backlashExpectedArcmin;
  const vib = j?.vibrationExpectedMmS;
  const tempTh: Threshold[] = js
    ? [
        { value: js.tempWarnC, label: `warn ${js.tempWarnC}`, tone: 'warn' },
        { value: js.tempStopC, label: `stop ${js.tempStopC}`, tone: 'stop' },
      ]
    : [];
  const fricTh: Threshold[] = [
    { value: 1, label: 'twin 1.00', tone: 'twin' },
    { value: 1.4, label: 'alert 1.40', tone: 'alert' },
  ];
  const blTh: Threshold[] = Number.isFinite(bl) ? [{ value: bl as number, label: `twin ${num(bl, 2)}`, tone: 'twin' }] : [];
  const vibTh: Threshold[] = [
    ...(Number.isFinite(vib) ? [{ value: vib as number, label: `twin ${num(vib, 2)}`, tone: 'twin' as const }] : []),
    { value: 2.8, label: 'alert 2.8', tone: 'warn' },
    { value: 4.5, label: 'limit 4.5', tone: 'stop' },
  ];
  return (
    <Card
      label={`Trends, ${js?.label ?? `Joint ${joint + 1}`}`}
      meta={<SeriesKey />}
    >
      <div className="trends">
        <Trend title="Winding temperature" unit="°C" th={tempTh}>
          <TrendChart
            dp={0}
            minSpan={4}
            height={height}
            lines={[
              { get: () => h.slow('tempWinding', joint), tone: 'ink', label: '' },
              { get: () => h.slow('tempExpected', joint), tone: 'twin', label: 'twin' },
            ]}
            thresholds={tempTh}
          />
        </Trend>
        <Trend title="Friction" unit="× twin" th={fricTh}>
          <TrendChart
            dp={2}
            minSpan={0.1}
            height={height}
            lines={[{ get: () => h.slow('frictionRatio', joint), tone: 'ink', label: '' }]}
            thresholds={fricTh}
          />
        </Trend>
        <Trend title="Backlash" unit="arc-min" th={blTh}>
          <TrendChart dp={2} minSpan={0.2} height={height} lines={[{ get: () => h.slow('backlash', joint), tone: 'ink', label: '' }]} thresholds={blTh} />
        </Trend>
        <Trend title="Vibration" unit="mm/s RMS" th={vibTh}>
          <TrendChart dp={2} minSpan={0.4} height={height} lines={[{ get: () => h.slow('vibration', joint), tone: 'ink', label: '' }]} thresholds={vibTh} />
        </Trend>
      </div>
    </Card>
  );
}

/** Robot-level trends: average power, cycle time vs nominal, energy per cycle vs twin. */
export function RobotTrendsCard({ robot, height = 120 }: { robot: RobotSim; height?: number }) {
  const h = robot.history;
  const s = robot.state;
  const cycTh: Threshold[] = Number.isFinite(s.cycleTimeNominalS)
    ? [{ value: s.cycleTimeNominalS, label: `nominal ${num(s.cycleTimeNominalS, 1)}`, tone: 'twin' }]
    : [];
  return (
    <Card label="Cycle and energy" meta={<span className="card__meta-text">Per completed cycle</span>}>
      <div className="trends trends--3">
        <Trend title="Average power" unit="kW">
          <TrendChart dp={2} minSpan={0.05} height={height} lines={[{ get: () => h.slow('power'), tone: 'ink', label: '', k: 1 / 1000 }]} />
        </Trend>
        <Trend title="Cycle time" unit="s" th={cycTh}>
          <TrendChart dp={1} minSpan={0.5} height={height} lines={[{ get: () => h.slow('cycleTime'), tone: 'ink', label: '' }]} thresholds={cycTh} />
        </Trend>
        <Trend title="Energy per cycle" unit="Wh">
          <TrendChart
            dp={1}
            minSpan={0.5}
            height={height}
            lines={[
              { get: () => h.slow('cycleEnergy'), tone: 'ink', label: '' },
              { get: () => h.slow('cycleEnergyExpected'), tone: 'twin', label: 'twin' },
            ]}
          />
        </Trend>
      </div>
    </Card>
  );
}
