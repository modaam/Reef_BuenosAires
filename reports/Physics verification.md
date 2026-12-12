# Physics verification — short check (12 Dec 2026)

**What was checked**
- **The arm's motion maths.** "Rigid-body dynamics" means how much force each joint needs to move and hold the arm. I wrote my own version of this standard formula, reading the robot model files directly. I compared it with the physics engine (MuJoCo) on 120 random arm positions and speeds per robot. I also worked out by hand the force needed to hold each arm stretched out with full load.
- **Safety for a live demo.** A program pressed random buttons on all 8 robots for 20,000 frames. It used faults, settings far outside their range, broken values, stops, resets, maintenance, part swaps, every time speed, and Test Lab jumps. After that, everything was put back to normal. Then the plant ran one simulated year with no faults switched on.

**What passed**
- **Motion maths:** identical to my independent code (the difference is smaller than 0.000 000 000 02 N·m).
- **Hand checks agree with both:**
  - UR10e shoulder holding 12.5 kg stretched out: 266.5 N·m, which is 81 % of its 330 N·m limit.
  - ABB axis 3 holding 235 kg: 4,439 N·m.
- **Abuse test:** the simulation never stopped running. No temperature or speed ran away. After everything was put back, all 8 robots were working again within 11 seconds.
- **The simulated year:** no broken values, and motors stayed at or below 80 °C.

**What could break the demo (small fixes, before the judges)**
1. **A software error:** replacing a part with an invalid joint number throws an error. The screen should never send one, but one guard line in the code removes the risk.
2. **A wrong value that never clears:** if anything writes an invalid number ("not a number" or infinite) for floor vibration or phase unbalance, that robot shows "NaN" for vibration or energy until the page is reloaded. It does not heal by itself.
3. **Unplanned stops on long time jumps:** after about 4½ months of plant time, the two palletising UR10e robots stop by themselves with "overload". Normal ageing pushes the elbow, which already works close to its torque limit, over the limit. One healthy machine-tending UR10e also had a false "collision" stop. Avoid long time jumps on B1 and B4, or give that program more margin.

**Close enough, not proven**
- **The engine computes correctly what it is given.** The UR10e data comes from Universal Robots. The weights inside the ABB arm are estimates (±30 %).
- **Power figures:** the ABB figures (0.16 kW with brakes on, 0.71 kW standing) and the UR 350 W "typical" figure match only because settings were chosen to match them. Only ABB's full-speed figure is a partly independent check: 2.44 kW in the model against 2.9 kW from ABB (16 % low).
- **Two points disagree with the maker documents** (noted, not studied further):
  - At 15 % low mains voltage the model slows the ABB to 77 % speed. ABB's controller is set to keep full speed down to that level.
  - The model wears out the ABB axis-3 gearbox in about 12,000–13,000 hours at this welding duty. ABB expects about 40,000 hours.
- **No test against a real robot yet.** Two public recordings of real UR10e motor currents were found and saved, but they have not been compared.

**What you can honestly say to judges:** "The motion physics is a standard engine, checked independently, and the UR10e uses the maker's own data. Heat, wear and energy come from engineering models set to the makers' published figures."

**Do not say:** "validated against real robots", "predicts failure dates", or that the power figures "match the maker" as proof (they were set to match).
