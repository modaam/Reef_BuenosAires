/** Pre-allocated signal history for one robot (no allocation while recording). */
import type { FastSignal, RobotHistory, Series, SlowSignal } from '../contract';
import { RingSeries } from '../ring';

export const FAST_SIGNALS: FastSignal[] = ['q', 'qTarget', 'qd', 'followErr', 'torque', 'torqueExpected', 'current', 'currentExpected', 'voltage', 'power', 'powerExpected', 'busV', 'tcpError'];
export const SLOW_SIGNALS: SlowSignal[] = [
  'tempWinding',
  'tempExpected',
  'tempHousing',
  'frictionRatio',
  'backlash',
  'vibration',
  'loadFactor',
  'damageMotor',
  'damageGearbox',
  'damageBearing',
  'damageEncoder',
  'damageBrake',
  'damageCable',
  'cycleTime',
  'cycleEnergy',
  'cycleEnergyExpected',
  'power',
  'tcpError',
  'supplyPu',
  'ambientC',
  'controllerTemp',
];

/** ≈ 20 s at 50 Hz. */
export const FAST_CAPACITY = 1000;
/** ≈ 17 min of real time at 2 Hz (any time scale). */
export const SLOW_CAPACITY = 2000;

export class CoreHistory implements RobotHistory {
  /** [signal][joint + 1] (index 0 = robot level). */
  readonly fastS: RingSeries[][];
  readonly slowS: RingSeries[][];
  private readonly fastIdx = new Map<FastSignal, number>();
  private readonly slowIdx = new Map<SlowSignal, number>();

  constructor(joints = 6) {
    this.fastS = FAST_SIGNALS.map((s, i) => {
      this.fastIdx.set(s, i);
      return Array.from({ length: joints + 1 }, () => new RingSeries(FAST_CAPACITY));
    });
    this.slowS = SLOW_SIGNALS.map((s, i) => {
      this.slowIdx.set(s, i);
      return Array.from({ length: joints + 1 }, () => new RingSeries(SLOW_CAPACITY));
    });
  }

  fast(signal: FastSignal, joint = -1): Series {
    const i = this.fastIdx.get(signal);
    const row = i === undefined ? this.fastS[0] : this.fastS[i];
    return row[Math.max(0, Math.min(row.length - 1, joint + 1))];
  }

  slow(signal: SlowSignal, joint = -1): Series {
    const i = this.slowIdx.get(signal);
    const row = i === undefined ? this.slowS[0] : this.slowS[i];
    return row[Math.max(0, Math.min(row.length - 1, joint + 1))];
  }

  /** Direct handles for the recorder. */
  fastRow(signal: FastSignal): RingSeries[] {
    return this.fastS[this.fastIdx.get(signal)!];
  }
  slowRow(signal: SlowSignal): RingSeries[] {
    return this.slowS[this.slowIdx.get(signal)!];
  }
}
