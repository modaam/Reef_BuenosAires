/**
 * Physical parameters of the two robot models, in one place.
 *
 * OWNER: physics engineer. Every number carries a one-line source:
 *   [maker]      maker document (UR / ABB)
 *   [catalogue]  parts-maker catalogue (Harmonic Drive, Nabtesco, ABB motor units, Siemens 1FK7, Yaskawa…)
 *   [paper]      research paper (Gnad 2026, Mamedov 2020, Clochiatti 2024, Raviola 2021, Hao 2021…)
 *   [derived]    arithmetic on cited values
 *   [stand-in]   not published anywhere we found; chosen to be physically consistent (documented in handoff/core.md)
 *
 * Research files: research_notes/Robot data for the twin/*.md and reports/Robot data for the twin.md.
 * Joint arrays are indexed 0…5 = J1…J6 (UR: base…wrist 3; ABB: axis 1…6).
 */
import type { RobotModelId, TaskKind } from '../contract';

export type Six = [number, number, number, number, number, number];

export interface JointPhysics {
  /* ── drive train ── */
  /** Gear ratio N (motor revolutions per joint revolution). */
  ratio: Six;
  /** Motor torque constant at 25 °C, N·m/A (motor side). */
  kt: Six;
  /** Bus-referred voltage constant used for the voltage-headroom check, V·s/rad (motor side). */
  ke: Six;
  /** Winding resistance at 25 °C seen by the copper-loss term (3·R_phase for 3-phase motors), Ω. */
  rCu: Six;
  /** Reflected rotor (+gear input) inertia at the joint, kg·m² (MuJoCo armature). */
  armature: Six;
  /** Peak and continuous joint-side drive torque, N·m. */
  torquePeak: Six;
  torqueRated: Six;
  /** Gear rated life model. */
  gear: {
    type: 'strain-wave' | 'rv';
    /** Rated torque for the life formula (strain-wave Tr / RV T0), N·m. */
    ratedTorque: Six;
    /** Rated life at rated torque and speed, h (strain-wave L10 / RV K). */
    ratedLifeH: number;
    /** Rated speed for the life formula, rpm (strain-wave: input rpm; RV: output rpm). */
    ratedSpeedRpm: number;
    /** Life exponent: 3 (strain-wave) or 10/3 (RV). */
    exponent: number;
    /** Momentary / accel torque capacity of the gear (strain-wave momentary peak, RV TS1), N·m. */
    capacity: Six;
    /** Torsional stiffness at the joint, N·m/rad. */
    stiffness: Six;
    /** Lost motion when new, arc-min. */
    backlashArcmin: number;
    /** Periodic transmission-error order per output revolution (gear-mesh ripple). */
    meshOrder: Six;
    /**
     * Lubricant-limited wear life, combined with the fatigue formula as a competing mechanism.
     * `revolutions`: grease life in input revolutions at 40 °C, log10 slope per K (strain-wave catalogue);
     * `hours`: life in operating hours at 40 °C, halving every `halvingK` K (heavy-arm maker figure).
     */
    lubeLife: { kind: 'revolutions'; revAt40: number; log10PerK: number } | { kind: 'hours'; hAt40: number; halvingK: number };
  };
  /* ── friction (joint side, warm reference temperature) ── */
  coulomb: Six; // N·m
  viscous: Six; // N·m·s/rad
  /** Load-dependent mesh loss: extra Coulomb torque per N·m transmitted (≈ 1/η − 1 of the mesh). */
  loadFriction: number;
  /** Reference (warm) temperature of the friction values, °C. */
  frictionRefC: number;
  /** Friction temperature coefficient: factor exp(−k·(T − Tref)), per °C (viscous; Coulomb uses half). */
  frictionTempK: number;
  /* ── thermal (two nodes: winding → housing → ambient) ── */
  cWinding: Six; // J/K
  cHousing: Six; // J/K
  rthWindingHousing: Six; // K/W
  rthHousingAmbient: Six; // K/W
  /** Iron / eddy loss coefficient: P = kIron·ω_m², W·s²/rad². */
  kIron: Six;
  /** Share of the gear friction heat that reaches the motor housing node (rest leaves through the gear casting). */
  gearHeatToHousing: number;
  /* ── brake ── */
  brakeHold: Six; // joint-side holding torque, N·m
  /** Residual drag torque of a fully dragging brake (damage 1), N·m. */
  brakeDragMax: Six;
  /* ── sensing ── */
  encoderNoiseRad: number;
  currentNoiseA: Six;
  /** Bearing outer-race defect order per motor revolution (BPFO / shaft speed). */
  bearingOrder: number;
  /** Joint-housing radius used for the vibration indicator, m. */
  housingRadius: Six;
}

export interface RobotPhysics {
  model: RobotModelId;
  joints: JointPhysics;
  /** Practical joint limits used by the planner and IK (may be narrower than the MJCF range). */
  planLower: Six;
  planUpper: Six;
  /** Planner acceleration limits, rad/s². */
  accel: Six;
  /** Servo gains: bandwidths of the velocity and position loops, rad/s (gains scale with armature). */
  servo: { kdOverArmature: number; kpOverKd: number; kiOverKp: number };
  /* ── supply and bus ── */
  supply: {
    phases: 1 | 3;
    nominalV: number;
    busNominalV: number;
    /** Usable fraction of the bus for motor voltage (modulation limit). */
    modulation: number;
  };
  /** UR power supply: holds 48 V between these mains voltages, full power above `fullPowerV`. */
  psu?: { minV: number; maxV: number; fullPowerV: number; powerW: number; efficiency: number; droopOhm: number };
  /** ABB DC link: capacitor, rectifier source resistance, chopper. */
  dcLink?: { capacitanceF: number; sourceOhm: number; chopperV: number; chopperOhm: number; rectifierFactor: number };
  /* ── power ── */
  controllerBaseW: number; // controller electronics, motors off
  driveIdleW: number; // per axis with servo on
  brakeCoilW: Six; // per axis, released brake
  driveLossFrac: number; // inverter loss as a fraction of |mechanical power|
  /* ── controller cabinet thermal ── */
  cabinet: { c: number; rth: number; baseLossW: number; currentLossW_A2: number };
  /* ── protection thresholds ── */
  limits: ProtectionLimits;
  /** Linear thermal growth of the arm: α·L_eff, m/K. */
  thermalGrowthMPerK: number;
  /** Transmissibility of floor vibration to the joints (resonance amplification), per joint. */
  floorTransmissibility: Six;
  /** Base rocking mode used by the loose-mount model: natural frequency (Hz) and modal inertia (kg·m²). */
  mount: { freqHz: number; inertia: number; damping: number };
  /** Healthy joint vibration while moving, mm/s RMS. */
  vibrationBase: number;
  /** Collision detection: high-passed torque residual threshold as a fraction of peak torque. */
  collisionFrac: number;
  /** Seconds for a controlled stop (stop category 1/2 ramp). */
  stopRampS: number;
}

export interface ProtectionLimits {
  windingWarnC: number;
  windingStopC: number;
  cabinetWarnC: number;
  cabinetStopC: number;
  ambientWarnLowC: number;
  ambientWarnHighC: number;
  ambientStopLowC: number;
  ambientStopHighC: number;
  /** UR only: reduced speed above this ambient, down to `ambientSlowScale` at `ambientWarnHighC`. */
  ambientSlowC?: number;
  ambientSlowScale?: number;
  /** Mains (pu) and DC bus (V) limits. */
  mainsWarnLowPu: number;
  mainsStopLowPu: number;
  mainsWarnHighPu: number;
  mainsStopHighPu: number;
  busWarnLowV: number;
  busStopLowV: number;
  busWarnHighV: number;
  busStopHighV: number;
  followWarnRad: number;
  followStopRad: number;
  /** Payload mismatch (kg and fraction of configured) for warning / stop. */
  payloadWarnKg: number;
  payloadStopKg: number;
  payloadWarnFrac: number;
  payloadStopFrac: number;
  /** Seconds of continuous torque saturation before an overload stop. */
  overloadS: number;
  /** More than this many protective stops on one joint within 8 sim hours → fault (UR C163). */
  stopsPer8h: number;
}

const s6 = (a: number, b: number, c: number, d: number, e: number, f: number): Six => [a, b, c, d, e, f];

/* ═══════════════════════════════════════ UR10e ═══════════════════════════════════════ */

// Max joint speeds [maker datasheet]: 120,120,180,180,180,180 °/s → rad/s at the motor ×101.
const UR_N = 101; // [paper] Gnad 2026 / Clochiatti 2024, from UR controller files
const UR_WMAX_MOTOR = s6(2.0944 * UR_N, 2.0944 * UR_N, 3.1416 * UR_N, 3.1416 * UR_N, 3.1416 * UR_N, 3.1416 * UR_N);
const UR_BUS = 48; // [maker] RTDE guide
const UR_MOD = 0.95; // [stand-in] usable bus fraction
/** Back-EMF at max joint speed uses 70 % of the usable 48 V bus [stand-in]. */
const urKe = (i: number) => (0.7 * UR_MOD * UR_BUS) / UR_WMAX_MOTOR[i];

export const UR10E: RobotPhysics = {
  model: 'ur10e',
  joints: {
    ratio: s6(UR_N, UR_N, UR_N, UR_N, UR_N, UR_N),
    kt: s6(0.11968, 0.11968, 0.09832, 0.10756, 0.10756, 0.10756), // [paper] Gnad 2026 Table 5
    ke: s6(urKe(0), urKe(1), urKe(2), urKe(3), urKe(4), urKe(5)), // [stand-in] see urKe
    // [derived] Size 3: (kt/Km)² ≈ 0.15 Ω (Clochiatti 2024); Size 4 / Size 2 [stand-in] scaled with motor size
    rCu: s6(0.09, 0.09, 0.15, 0.8, 0.8, 0.8),
    armature: s6(6.02, 6.02, 1.915, 0.612, 0.612, 0.612), // [paper] Gnad 2026 drive inertia at the output
    torquePeak: s6(330, 330, 150, 54, 54, 54), // [maker] joint_limits.yaml
    torqueRated: s6(216, 216, 108, 39, 39, 39), // [catalogue] CSF-32/25/17-100 limit for average torque (stand-in sizes)
    gear: {
      type: 'strain-wave',
      ratedTorque: s6(137, 137, 67, 24, 24, 24), // [catalogue] Harmonic Drive CSF Tr
      ratedLifeH: 7000, // [catalogue] L10 CSF series
      ratedSpeedRpm: 2000, // [catalogue] rated input speed
      exponent: 3, // [catalogue] strain-wave life ∝ (Tr/Tav)^3
      capacity: s6(647, 647, 284, 108, 108, 108), // [catalogue] CSF momentary peak, sizes 32/25/17
      stiffness: s6(1.1e5, 1.1e5, 5.0e4, 1.4e4, 1.4e4, 1.4e4), // [catalogue] K2, sizes 32/25/17
      backlashArcmin: 1.0, // [catalogue] hysteresis loss ≈ 1 arc-min when new
      meshOrder: s6(2 * UR_N, 2 * UR_N, 2 * UR_N, 2 * UR_N, 2 * UR_N, 2 * UR_N), // [catalogue] 2 × wave-generator rev
      // [catalogue] SK-1A grease life 2.3e9 rev @20 °C, 9e8 @40 °C, 1.4e8 @80 °C → log10 slope ≈ −0.0202 per K
      lubeLife: { kind: 'revolutions', revAt40: 9e8, log10PerK: 0.0202 },
    },
    coulomb: s6(10.96, 11.97, 8.88, 2.74, 2.66, 2.62), // [paper] Gnad 2026 mean of 4 UR10e, warm
    viscous: s6(22.24, 25.44, 7.76, 2.5, 2.69, 2.04), // [paper] Gnad 2026 mean of 4 UR10e, warm
    loadFriction: 0.06, // [stand-in] strain-wave mesh loss (catalogue efficiency 75–86 % incl. no-load loss)
    frictionRefC: 38, // [paper] warm state ≈ 33–40 °C after 30 min (Raviola 2021)
    frictionTempK: 0.015, // [paper] viscous −17…−20 % over +11…14 °C (Raviola 2021) → 1.5 %/°C
    cWinding: s6(150, 150, 90, 40, 40, 40), // [stand-in] winding time constant 15–40 s (cookbook: seconds to 30 s)
    cHousing: s6(2400, 2400, 1500, 700, 700, 700), // [stand-in] housing τ ≈ 17–24 min (cookbook 1–30 min)
    rthWindingHousing: s6(0.25, 0.25, 0.35, 0.6, 0.6, 0.6), // [stand-in]
    rthHousingAmbient: s6(0.6, 0.6, 0.85, 1.5, 1.5, 1.5), // [stand-in] ≈ +20 K at typical duty
    kIron: s6(2e-5, 2e-5, 1.2e-5, 6e-6, 6e-6, 6e-6), // [stand-in] ≈ 1 W at max speed
    gearHeatToHousing: 1, // compact joint module: motor and gear share one housing
    brakeHold: s6(400, 400, 180, 65, 65, 65), // [stand-in] ≈ 1.2 × peak joint torque
    brakeDragMax: s6(36.5, 41, 18.3, 5.7, 5.7, 5.2), // [stand-in] ≈ 1.1 × the joint's own friction at 1 rad/s → joint torque ≈ +100 %, dissipated energy ≈ 2× (Applied Sci. 2020)
    encoderNoiseRad: 2e-6, // [stand-in] ≈ 19-bit absolute encoder
    currentNoiseA: s6(0.027, 0.027, 0.016, 0.0055, 0.0055, 0.0055), // [stand-in] ≈ 0.15 % of rated current (filtered controller current)
    bearingOrder: 3.6, // [catalogue] BPFO ≈ 0.4 × balls (9-ball bearing) per shaft revolution
    housingRadius: s6(0.0748, 0.0749, 0.0578, 0.0448, 0.0449, 0.0447), // [maker meshes] ASSETS_NOTES §7
  },
  planLower: s6(-2 * Math.PI, -2 * Math.PI, -2.79, -2 * Math.PI, -2 * Math.PI, -2 * Math.PI), // elbow ±160° [maker] user manual
  planUpper: s6(2 * Math.PI, 2 * Math.PI, 2.79, 2 * Math.PI, 2 * Math.PI, 2 * Math.PI),
  accel: s6(4.5, 4.5, 6, 8, 8, 8), // [stand-in] UR does not publish joint acceleration limits; the planner also caps drive torque
  servo: { kdOverArmature: 225, kpOverKd: 40, kiOverKp: 4 }, // [stand-in] velocity loop ≈ 36 Hz, position ≈ 6 Hz
  supply: { phases: 1, nominalV: 230, busNominalV: UR_BUS, modulation: UR_MOD }, // [maker] 100–240 VAC, 48 V DC
  psu: {
    minV: 90, // [maker] accepts 90–264 VAC
    maxV: 264.5, // [maker]
    fullPowerV: 180, // [stand-in] full output above 180 VAC, derated linearly below
    powerW: 1500, // [maker] control box power supply output
    efficiency: 0.9, // [stand-in]
    droopOhm: 0.04, // [stand-in] output impedance incl. cable
  },
  controllerBaseW: 90, // [maker] control box table: minimum 90 W (robot powered, brakes engaged)
  driveIdleW: 28, // [stand-in] joint electronics + inverter per axis with brakes released; tuned so a typical program ≈ 350 W [maker]
  brakeCoilW: s6(0, 0, 0, 0, 0, 0), // UR brakes are solenoid pins (no holding current) [maker: brake pin in codes]
  driveLossFrac: 0.05, // [stand-in] inverter + stray losses as a share of |mechanical power|
  cabinet: { c: 9000, rth: 0.075, baseLossW: 95, currentLossW_A2: 0.05 }, // [stand-in] 12 kg control box, ≈ +8 K
  limits: {
    windingWarnC: 80, // [maker] legacy C62A1
    windingStopC: 85, // [maker] legacy C62A11
    cabinetWarnC: 60, // [stand-in] C742A1 "close to the limit"
    cabinetStopC: 70, // [stand-in] C742A2 "above the limit"
    ambientWarnLowC: 0, // [maker] 0–50 °C
    ambientWarnHighC: 50,
    ambientStopLowC: -10, // [stand-in]
    ambientStopHighC: 55, // [stand-in]
    ambientSlowC: 35, // [maker] reduced speed above 35 °C
    ambientSlowScale: 0.7, // [stand-in] speed at 50 °C
    mainsWarnLowPu: 100 / 230, // [stand-in] near the 90 V minimum
    mainsStopLowPu: 90 / 230, // [maker] 90 VAC minimum
    mainsWarnHighPu: 1.1, // [stand-in]
    mainsStopHighPu: 264.5 / 230, // [maker] 264 VAC maximum
    busWarnLowV: 44, // [stand-in] C740A33 family
    busStopLowV: 40, // [stand-in]
    busWarnHighV: 52, // [stand-in] C740A34 family
    busStopHighV: 56, // [stand-in]
    followWarnRad: 0.012, // [stand-in] C153/C159 position deviates
    followStopRad: 0.035, // [stand-in]
    payloadWarnKg: 1.0, // [stand-in] C155/C162 payload
    payloadStopKg: 2.5,
    payloadWarnFrac: 0.2,
    payloadStopFrac: 0.4,
    overloadS: 0.3, // [stand-in]
    stopsPer8h: 50, // [maker] C163
  },
  thermalGrowthMPerK: 23e-6 * 0.4, // [catalogue] aluminium 23 µm/m/K × effective 0.4 m
  floorTransmissibility: s6(1.0, 1.05, 1.1, 1.15, 1.15, 1.2), // [stand-in] stand ≥ 45 Hz [maker] → little amplification
  mount: { freqHz: 45, inertia: 3.5, damping: 0.08 }, // [maker] stand resonance ≥ 45 Hz; inertia [stand-in]
  vibrationBase: 0.35, // [stand-in] mm/s
  collisionFrac: 0.3, // [stand-in]
  stopRampS: 0.3, // [stand-in] stop category 2
};

/* ═══════════════════════════════════ ABB IRB 6700-235/2.65 ═══════════════════════════════════ */

// Gear ratios are not published; chosen so motors run ≈ 3,000–3,400 rpm at the published axis speeds
// (cookbook: total ratios 150–310 for the 3-axis heavy class) [stand-in].
const ABB_N = s6(200, 220, 200, 120, 160, 100);
const ABB_WMAX_JOINT = s6(1.7453, 1.5708, 1.5708, 2.9671, 2.0944, 3.3161); // [maker] 100/90/90/170/120/190 °/s
const ABB_BUS = 540; // [derived] 1.35 × 400 V
const ABB_MOD = 0.95; // [stand-in]
/** Back-EMF at max axis speed uses 84 % of the usable bus [stand-in] (−15 % supply → speed ceiling). */
const abbKe = (i: number) => (0.84 * ABB_MOD * ABB_BUS) / (ABB_WMAX_JOINT[i] * ABB_N[i]);
// Motor classes [catalogue] ABB motor units MU 400 (axes 1–3, 25–28 kg), MU 250 (axes 4–5, 12–13 kg), MU 200 (axis 6, 9 kg).
const MU_KT = s6(1.17, 1.17, 1.17, 1.11, 1.11, 0.76);
const MU_TPEAK = s6(50, 50, 50, 28, 28, 14); // max dynamic torque
const MU_TRMS = s6(20, 20, 20, 12, 12, 6.4); // rms torque
const MU_J = s6(49.3e-4, 49.3e-4, 49.3e-4, 10.74e-4, 10.74e-4, 7.5e-4); // rotor + brake inertia
const MU_BRAKE = s6(40, 40, 40, 18, 18, 12); // brake torque, mid of min/max range

export const IRB6700: RobotPhysics = {
  model: 'irb6700',
  joints: {
    ratio: ABB_N,
    kt: MU_KT,
    ke: s6(abbKe(0), abbKe(1), abbKe(2), abbKe(3), abbKe(4), abbKe(5)),
    // [catalogue] 3·R_ph of same-class Siemens 1FK7101 (0.15 Ω) / 1FK7083 (0.4 Ω); MU 200 class [stand-in]
    rCu: s6(0.45, 0.45, 0.45, 1.2, 1.2, 2.0),
    armature: s6(
      MU_J[0] * ABB_N[0] ** 2,
      MU_J[1] * ABB_N[1] ** 2,
      MU_J[2] * ABB_N[2] ** 2,
      MU_J[3] * ABB_N[3] ** 2,
      MU_J[4] * ABB_N[4] ** 2,
      MU_J[5] * ABB_N[5] ** 2,
    ), // [derived] J_rotor · N²
    torquePeak: s6(
      MU_TPEAK[0] * ABB_N[0],
      MU_TPEAK[1] * ABB_N[1],
      MU_TPEAK[2] * ABB_N[2],
      MU_TPEAK[3] * ABB_N[3],
      MU_TPEAK[4] * ABB_N[4],
      MU_TPEAK[5] * ABB_N[5],
    ), // [derived] motor max dynamic torque × N
    torqueRated: s6(
      MU_TRMS[0] * ABB_N[0],
      MU_TRMS[1] * ABB_N[1],
      MU_TRMS[2] * ABB_N[2],
      MU_TRMS[3] * ABB_N[3],
      MU_TRMS[4] * ABB_N[4],
      MU_TRMS[5] * ABB_N[5],
    ), // [derived] motor rms torque × N
    gear: {
      type: 'rv',
      // [catalogue] Nabtesco RV-N T0: RV-500N (axes 1, 3), RV-700N (axis 2), RV-160N (4, 5), RV-100N (6) [stand-in sizes]
      ratedTorque: s6(4900, 7000, 4900, 1600, 1600, 1000),
      ratedLifeH: 6000, // [catalogue] K
      ratedSpeedRpm: 15, // [catalogue] N0 (output)
      exponent: 10 / 3, // [catalogue]
      capacity: s6(12250, 17500, 12250, 4000, 4000, 2500), // [catalogue] TS1 allowable accel/decel torque
      stiffness: s6(1620 * 3437.75, 2600 * 3437.75, 1620 * 3437.75, 490 * 3437.75, 490 * 3437.75, 312 * 3437.75), // [catalogue] N·m/arcmin → N·m/rad
      backlashArcmin: 1.0, // [catalogue] lost motion ≤ 1 arc-min
      meshOrder: s6(52, 52, 52, 46, 46, 46), // [catalogue] RV pin count Z4 (52 for RV-500N/700N, 46 RV-380N class)
      // [maker] ABB expected gearbox life 40 000 h; halving per 15 K above 40 °C [derived from the grease-life chart]
      lubeLife: { kind: 'hours', hAt40: 40000, halvingK: 15 },
    },
    // [catalogue] RV-380N no-load running torque 230–490 N·m at 2.5–16.5 rpm, 30 °C → offset + slope; scaled by size [stand-in]
    coulomb: s6(250, 300, 200, 60, 50, 25),
    viscous: s6(180, 220, 150, 40, 35, 15),
    loadFriction: 0.04, // [catalogue] RV ≈ 91–93 % near rated load → mesh share ≈ 4 % [stand-in split]
    frictionRefC: 40, // [stand-in] warm gearbox
    frictionTempK: 0.021, // [paper] cold friction up to +70 % vs warm (Hao 2021) over ≈ 25 K
    cWinding: s6(2000, 2000, 2000, 900, 900, 700), // [stand-in] winding τ ≈ 7 min
    cHousing: s6(15000, 16800, 15600, 7800, 7200, 5400), // [maker] motor masses 25/28/26/13/12/9 kg × 600 J/(kg·K)
    rthWindingHousing: s6(0.2, 0.2, 0.2, 0.3, 0.3, 0.4), // [catalogue] Rth total ≈ 0.4 K/W (1FK7 estimate)
    rthHousingAmbient: s6(0.2, 0.2, 0.2, 0.35, 0.35, 0.45), // [catalogue] motor Tth ≈ 40–60 min (1FK7 50–70 min)
    kIron: s6(6e-4, 6e-4, 6e-4, 3e-4, 3e-4, 2e-4), // [stand-in] ≈ 60–75 W at max motor speed
    gearHeatToHousing: 0.25, // [stand-in] separate RV gearbox: most gear heat leaves through the casting
    brakeHold: s6(
      MU_BRAKE[0] * ABB_N[0],
      MU_BRAKE[1] * ABB_N[1],
      MU_BRAKE[2] * ABB_N[2],
      MU_BRAKE[3] * ABB_N[3],
      MU_BRAKE[4] * ABB_N[4],
      MU_BRAKE[5] * ABB_N[5],
    ), // [catalogue] MU brake torque × N
    brakeDragMax: s6(473, 572, 385, 110, 94, 44), // [stand-in] ≈ 1.1 × the axis's own friction at 1 rad/s → torque ≈ +100 %, dissipated energy ≈ 2× (Applied Sci. 2020)
    encoderNoiseRad: 4e-6, // [stand-in] resolver noise at the joint
    currentNoiseA: s6(0.026, 0.026, 0.026, 0.016, 0.016, 0.013), // [stand-in] ≈ 0.15 % of rated current
    bearingOrder: 3.6, // [catalogue] BPFO order
    housingRadius: s6(0.225, 0.185, 0.163, 0.127, 0.141, 0.095), // [maker meshes] ASSETS_NOTES §7
  },
  planLower: s6(-2.967, -1.134, -3.1416, -5.236, -2.269, -6.2832), // [maker] product spec ranges
  planUpper: s6(2.967, 1.4835, 1.2217, 5.236, 2.269, 6.2832),
  accel: s6(2.6, 2.3, 2.6, 6, 6, 8), // [stand-in] ABB publishes TCP ≤ 22 m/s² (controlled); the planner also caps drive torque
  servo: { kdOverArmature: 200, kpOverKd: 30, kiOverKp: 3 }, // [stand-in]
  supply: { phases: 3, nominalV: 400, busNominalV: ABB_BUS, modulation: ABB_MOD }, // [maker] IRC5 200–600 V, +10/−15 %
  dcLink: {
    capacitanceF: 3e-3, // [stand-in] servo drive bank
    sourceOhm: 1.2, // [stand-in] rectifier + mains impedance (≈ 3 % droop at 3 kW)
    chopperV: 700, // [stand-in] bleeder on (Schneider 780 V on 480 V class, scaled)
    chopperOhm: 20, // [stand-in] bleeder resistor
    rectifierFactor: 1.35, // [derived] 6-pulse bridge
  },
  controllerBaseW: 160, // [maker] 0.16 kW brakes engaged, calibration position
  driveIdleW: 55, // [stand-in] tuned so standing with brakes released ≈ 0.71 kW [maker]
  brakeCoilW: s6(34, 34, 34, 28, 28, 22), // [catalogue] MU brake power < 34 / 28 / 22 W
  driveLossFrac: 0.08, // [stand-in] rectifier + inverter + stray losses (kt/kb ≈ 0.89, Clochiatti 2024)
  cabinet: { c: 60000, rth: 0.018, baseLossW: 160, currentLossW_A2: 0.25 }, // [stand-in] IRC5 drive unit, ≈ +12 K
  limits: {
    windingWarnC: 125, // [stand-in] 20252 motor temperature high; MU max average winding 140 °C [catalogue]
    windingStopC: 140, // [catalogue] max average winding temperature
    cabinetWarnC: 70, // [stand-in] 34307 drive unit temperature warning
    cabinetStopC: 80, // [stand-in] 34306 drive unit temperature error
    ambientWarnLowC: 5, // [maker] +5…+50 °C
    ambientWarnHighC: 50,
    ambientStopLowC: -5, // [stand-in]
    ambientStopHighC: 55, // [stand-in]
    mainsWarnLowPu: 0.88, // [stand-in] (bus warning below governs)
    mainsStopLowPu: 0.5, // [stand-in] rectifier drop-out
    mainsWarnHighPu: 1.1, // [maker] +10 % tolerance
    mainsStopHighPu: 1.26, // [stand-in] bus ≈ 680 V
    busWarnLowV: 475, // [stand-in] 34401 DC link voltage too low warning (≈ −12 %)
    busStopLowV: 430, // [stand-in] 34402 DC link voltage too low (≈ −20 %); MU min bus 453 V [catalogue]
    busWarnHighV: 715, // [stand-in] 34405 DC link voltage too high warning (chopper saturating)
    busStopHighV: 740, // [stand-in] 34400 DC link voltage too high (Yaskawa 820 V on 400 V class, scaled)
    followWarnRad: 0.01, // [stand-in] 50204 motion supervision
    followStopRad: 0.025,
    payloadWarnKg: 15, // [stand-in] 50055 joint load too high
    payloadStopKg: 40,
    payloadWarnFrac: 0.15,
    payloadStopFrac: 0.35,
    overloadS: 0.3,
    stopsPer8h: 50, // [stand-in] same rule as UR C163
  },
  thermalGrowthMPerK: 10.8e-6 * 0.8, // [catalogue] cast iron 10.8 µm/m/K × effective 0.8 m
  floorTransmissibility: s6(1.2, 1.8, 2.4, 2.8, 3.0, 3.0), // [maker] resonances 10–20 Hz amplify floor vibration
  mount: { freqHz: 22, inertia: 900, damping: 0.06 }, // [maker] foundation ≥ 22 Hz; modal inertia [stand-in]
  vibrationBase: 0.6, // [stand-in] mm/s
  collisionFrac: 0.25, // [stand-in] motion supervision: high-passed torque residual above 25 % of peak (≈ 2.5 kN·m on axes 1–3)
  stopRampS: 0.6, // [stand-in] stop category 1
};

export const PHYSICS: Record<RobotModelId, RobotPhysics> = { ur10e: UR10E, irb6700: IRB6700 };

/* ═══════════════════════════════════ Balancer (ABB axis 2) ═══════════════════════════════════ */

/**
 * Spring balancer fitted by the assets engineer (ASSETS_NOTES §6, "check.py"): linear tension spring
 * between a pivot on link_1 and a pin on link_2, F = F0 + k·(L − L0). [stand-in fit, not ABB data]
 */
export const BALANCER = {
  f0: 15.8e3, // N
  k: 37.8e3, // N/m
  l0: 0.466, // m
  pivotInLink1: [-0.349, -0.194, -0.142] as const,
  pinInLink2: [-0.2132, -0.194, -0.0453] as const,
  axis2InLink1: [0.32, 0, 0] as const,
};

/* ═══════════════════════════════════ Tools (end effectors) ═══════════════════════════════════ */

/**
 * Tool geometry per task. The tool point (TCP) is `tcpOffset` metres out of the flange along the
 * flange z axis (MJCF site `tcp`, z out of the flange face). The scene should draw tools to match.
 * Masses come from the layout (`toolKg`, `payloadKg`); tool-point distances are measured on the drawn tools; CoMs and inertias [stand-in].
 */
export interface ToolDef {
  /** Distance flange → tool point along flange z, m. */
  tcpOffset: number;
  /** Tool centre of mass along flange z, m. */
  toolCom: number;
  /** Tool inertia (diagonal, about its CoM, in the flange frame), kg·m² per kg of tool mass. */
  toolGyration: [number, number, number];
  /** Part centre of mass along flange z when held, m, and its gyration per kg. */
  partCom: number;
  partGyration: [number, number, number];
  /** Height of the part below the tool point (carton height), m. */
  partHeight: number;
}

export const TOOLS: Record<TaskKind, ToolDef> = {
  // tool-point distances measured on the drawn tools by the robot-3D engineer (coordinator note); masses from the layout
  palletise: { tcpOffset: 0.168, toolCom: 0.08, toolGyration: [0.004, 0.004, 0.006], partCom: 0.318, partGyration: [0.0105, 0.0105, 0.0133], partHeight: 0.3 }, // suction cup face
  'machine-tend': { tcpOffset: 0.172, toolCom: 0.08, toolGyration: [0.005, 0.005, 0.003], partCom: 0.172, partGyration: [0.002, 0.002, 0.002], partHeight: 0.12 }, // gripper fingertips
  'spot-weld': { tcpOffset: 0.645, toolCom: 0.3, toolGyration: [0.07, 0.06, 0.03], partCom: 0.645, partGyration: [0, 0, 0], partHeight: 0 }, // weld gun electrode tip
  handling: { tcpOffset: 0.15, toolCom: 0.07, toolGyration: [0.005, 0.005, 0.003], partCom: 0.2, partGyration: [0.005, 0.005, 0.005], partHeight: 0.2 },
};

/* ═══════════════════════════════════ Ages of the plant robots ═══════════════════════════════════ */

/** Operating hours at the start of the session, so the plant looks like a real, used one. [stand-in] */
export const START_HOURS: Record<string, number> = {
  A1: 21400,
  A2: 18950,
  A3: 9800,
  A4: 26300,
  B1: 7400,
  B2: 12100,
  B3: 3900,
  B4: 15600,
};

/** Fraction of operating hours the robot is actually moving (used to seed gear life used). [stand-in] */
export const DUTY_FRACTION = 0.8;
