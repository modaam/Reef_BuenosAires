/**
 * Short plant-level trends for the KPI and environment tiles (the contract keeps history per robot only).
 * Sampled from `ops.kpis` twice a second while the sim clock advances; stamped in sim hours.
 */
import { getEngine, getOps } from '../../app/runtime';
import type { Series } from '../../sim/contract';
import { RingSeries } from '../../sim/ring';

export type PlantSignal = 'ambientC' | 'humidityPct' | 'supplyPu' | 'floorVibrationMmS' | 'powerKW' | 'powerExpectedKW';

const CAP = 720;
const store: Record<PlantSignal, RingSeries> = {
  ambientC: new RingSeries(CAP),
  humidityPct: new RingSeries(CAP),
  supplyPu: new RingSeries(CAP),
  floorVibrationMmS: new RingSeries(CAP),
  powerKW: new RingSeries(CAP),
  powerExpectedKW: new RingSeries(CAP),
};

let started = false;
let lastT = -1;

export function startPlantHistory(): void {
  if (started) return;
  started = true;
  const sample = () => {
    try {
      const engine = getEngine();
      const k = getOps().kpis;
      const t = engine.clock.simHours;
      if (t === lastT) return; // paused
      if (!(k.powerKW > 0) || engine.clock.realS < 8) return; // the plant is still starting up
      lastT = t;
      store.ambientC.push(t, k.ambientC);
      store.humidityPct.push(t, k.humidityPct);
      store.supplyPu.push(t, k.supplyPu);
      store.floorVibrationMmS.push(t, k.floorVibrationMmS);
      store.powerKW.push(t, k.powerKW);
      store.powerExpectedKW.push(t, k.powerExpectedKW);
    } catch {
      /* runtime not ready */
    }
  };
  sample();
  window.setInterval(sample, 500);
}

export function plantSeries(sig: PlantSignal): Series {
  return store[sig];
}
