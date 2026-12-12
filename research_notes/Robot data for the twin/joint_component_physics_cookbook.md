# Joint component physics cookbook (motor, gearbox, bearings, brake, encoder, cables, grease) for a UR10e-class cobot joint and an IRB 6700 / KR 210 / R-2000-class heavy-robot joint

Research date: December 2026. Scope: formulas and data that turn joint torque τ and joint speed ω (from a rigid-body engine) into current, voltage, heat, wear, remaining life, energy and accuracy.

Source tags used throughout: **[maker catalogue]**, **[standard]**, **[research paper]**, **[textbook/third party]**.

Reading conventions and caveats (apply to every section):

- "chart reading" = value read by eye off a catalogue graph in this session (accuracy about ±3 % of full scale on linear charts, about ±30 % on log charts). The catalogue page is given so the reading can be re-checked.
- "derived" = arithmetic done in these notes from cited inputs; not a published number.
- "ASSUMED SIZE" = neither Universal Robots nor ABB/KUKA/FANUC publish the gear or motor part numbers inside their joints. Sizes are matched to published joint torques and are assumptions.
- ABB documents (3HAC…) and the UR10e user manual / UR error-code list were read from local PDF copies already downloaded earlier in this research session by a parallel task. The ABB links below use ABB Library's download-by-document-ID pattern; it was test-opened for 3HAC040147-001 and redirects (HTTP 302) to the PDF on library.e.abb.com, so the same pattern is used for the other three ABB documents (those three links were not individually opened). The UR link is the generic download page, not a deep link.
- Kollmorgen's own catalogue PDFs returned HTTP 403 in this session, so Kollmorgen TBM2G numbers below are second-hand, quoted from a peer-reviewed paper that cites the catalogue.

Main source documents (referred to by short name later):

| Short name | Document | URL |
|---|---|---|
| HD-CSG/CSF | Harmonic Drive LLC, "Component Set CSG/CSF" catalogue incl. Engineering Data (58 pp.) [maker catalogue] | https://www.harmonicdrive.net/_hd/content/documents/CSG-CSF_Component.pdf |
| RV-N | Nabtesco "RV N Series" catalogue CAT.140829 rev 008 (60 pp., distributor-hosted copy) [maker catalogue] | https://admin.lubielectronics.com/media/klab3b4j/rv-n-series_en_cat140829__rev_008_.pdf |
| 1FK7 | Siemens "1FK7 Synchronous Motors, Configuration Manual 12/2006", 6SN1197-0AD16-0BP1 [maker catalogue] | https://cache.industry.siemens.com/dl/files/106/28683106/att_110828/v1/PFK7S_1206_en.pdf |
| ABB-MU | ABB "Product specification – Motor Units and Gear Units", 3HAC040147-001 rev AA [maker catalogue] | https://search.abb.com/library/Download.aspx?DocumentID=3HAC040147-001&LanguageCode=en&Action=Launch |
| ABB-6700-PS | ABB "Product specification IRB 6700", 3HAC044265-001 rev Z [maker catalogue] | https://search.abb.com/library/Download.aspx?DocumentID=3HAC044265-001&LanguageCode=en&Action=Launch |
| ABB-6700-PM | ABB "Product manual IRB 6700", 3HAC044266-001 rev AL [maker catalogue] | https://search.abb.com/library/Download.aspx?DocumentID=3HAC044266-001&LanguageCode=en&Action=Launch |
| ABB-IRC5-PS | ABB "Product specification Controller IRC5", 3HAC047400-001 rev AO [maker catalogue] | https://search.abb.com/library/Download.aspx?DocumentID=3HAC047400-001&LanguageCode=en&Action=Launch |
| UR-UM | Universal Robots "UR10e User Manual, PolyScope 5" and e-Series error-code list [maker catalogue] | https://www.universal-robots.com/download/ |
| maxon-KI | maxon "Key information" (motor theory section of the catalogue, Nov 2014) [maker catalogue] | https://www.maxongroup.com/medias/sys_master/root/8815460712478/DC-EC-Key-Information-14-EN-42-50.pdf |
| Clochiatti 2024 | Clochiatti, Scalera, Boscariol, Gasparetto, "Electro-mechanical modeling and identification of the UR5 e-series robot", Robotica 42 (2024) 2430–2452, open access [research paper] | https://doi.org/10.1017/S0263574724000833 |

---

## 1. Gearbox life — strain-wave (Harmonic Drive) gears for the cobot joint

### Takeaway
A strain-wave gear's life in the catalogue is the L10 life of the wave-generator bearing: 7,000 h (CSF/SHF/HFUS class) or 10,000 h (CSG/SHG class) at rated torque and 2,000 rpm input, scaled by the cube of the torque ratio and linearly by the speed ratio. UR's published joint torques (330 / 150 / 54 Nm) coincide almost exactly with the "repeated peak torque" of standard-series sizes 32 / 25 / 17 at ratio 100, so those are the best assumed sizes for a UR10e (base+shoulder / elbow / wrists).

### Cited Findings

**Life formula and duty-cycle averaging**

- Wave-generator bearing life: `Lh = Ln · (Tr / Tav)^3 · (Nr / Nav)`, where Ln = L10 or L50 life (h), Tr = rated torque (Nm), Nr = rated input speed (2,000 rpm), Tav = average output load torque (Nm), Nav = average input speed (rpm). L10 = 7,000 h and L50 = 35,000 h for CSF, CSD, SHF, SHD; L10 = 10,000 h and L50 = 50,000 h for CSG, SHG. "The life of a gear is determined by the life of the wave generator bearing." [maker catalogue] — [HD-CSG/CSF, Engineering Data p.12, Table 012-1, Formula 012-1](https://www.harmonicdrive.net/_hd/content/documents/CSG-CSF_Component.pdf)
- Average output torque over a duty cycle: `Tav = [ (n1·t1·|T1|^3 + n2·t2·|T2|^3 + … + nn·tn·|Tn|^3) / (n1·t1 + n2·t2 + … + nn·tn) ]^(1/3)`; average output speed `no_av = (n1·t1 + … + nn·tn) / (t1 + … + tn)` (dwell time included in the denominator); average input speed `ni_av = no_av · R`; max input speed `ni_max = no_max · R` (R = ratio; ni = speed in rpm, ti = time in s, Ti = output torque in Nm). [maker catalogue] — [HD-CSG/CSF, Engineering Data p.14 flowchart](https://www.harmonicdrive.net/_hd/content/documents/CSG-CSF_Component.pdf)
- Catalogue worked example: CSF-40-120, Tav = 319 Nm, ni_av = 1,440 rpm gives `L10 = 7000·(294/319)^3·(2000/1440) = 7,610 h`. [maker catalogue] — [HD-CSG/CSF p.15](https://www.harmonicdrive.net/_hd/content/documents/CSG-CSF_Component.pdf)
- Checks to run every cycle: Tav ≤ "limit for average torque"; ni_av ≤ "limit for average input speed"; ni_max ≤ "maximum input speed"; acceleration/deceleration torques ≤ "limit for repeated peak torque"; collision / emergency-stop torque ≤ "limit for momentary peak torque". [maker catalogue] — [HD-CSG/CSF p.14](https://www.harmonicdrive.net/_hd/content/documents/CSG-CSF_Component.pdf)

**Rating definitions and torque limits**

- Rated torque = allowable continuous load torque at rated input speed (2,000 rpm). Rated torque and repeated peak torque "are based on an infinite fatigue life for the Flexspline". [maker catalogue] — [HD-CSG/CSF pp.12–13](https://www.harmonicdrive.net/_hd/content/documents/CSG-CSF_Component.pdf)
- Momentary peak torque (collision, emergency stop) is limited by flexspline fatigue: allowable flexspline bending cycles under impact torque = 1.0×10^4. Allowed number of events: `N = 1.0×10^4 / (2 · (n/60) · t)`, n = wave-generator speed (rpm) during the event, t = duration of the event (s); the flexspline bends twice per wave-generator revolution. Catalogue example: 14 rpm output × ratio 120, 0.15 s gives N = 1,190 events. [maker catalogue] — [HD-CSG/CSF p.13 Formula 013-1, p.15](https://www.harmonicdrive.net/_hd/content/documents/CSG-CSF_Component.pdf)
- Ratcheting: "When excessive torque (8 to 9 times rated torque) is applied while the gear is in motion, the teeth … may not engage properly." It can leave the flexspline non-concentric ("dedoidal"), causes vibration, and "once ratcheting occurs, the teeth wear excessively and the ratcheting torque may be lowered." [maker catalogue] — [HD-CSG/CSF p.13](https://www.harmonicdrive.net/_hd/content/documents/CSG-CSF_Component.pdf)
- Buckling: "a highly excessive torque (16 to 17 times rated torque)" applied to the output with the input held causes plastic deformation of the flexspline; early failure follows. [maker catalogue] — [HD-CSG/CSF p.13](https://www.harmonicdrive.net/_hd/content/documents/CSG-CSF_Component.pdf)

**Rating table, ratio 100:1** (grease lubrication column for speeds). Standard series CSF has the same torque ratings class as SHF/HFUS units; CSG is the high-torque series. [maker catalogue] — [HD-CSG/CSF Tables 038-1, 038-2, 039-1](https://www.harmonicdrive.net/_hd/content/documents/CSG-CSF_Component.pdf)

| Model (ratio 100) | Rated torque @2000 rpm (Nm) | Repeated peak (Nm) | Limit for average torque (Nm) | Momentary peak (Nm) | Max input speed, grease (rpm) | Limit avg input speed, grease (rpm) | Wave-generator inertia (×10^-4 kg·m²) |
|---|---|---|---|---|---|---|---|
| CSF-17-100 | 24 | 54 | 39 | 108 | 7,300 | 3,500 | 0.079 |
| CSF-20-100 | 40 | 82 | 49 | 147 | 6,500 | 3,500 | 0.193 |
| CSF-25-100 | 67 | 157 | 108 | 284 | 5,600 | 3,500 | 0.413 |
| CSF-32-100 | 137 | 333 | 216 | 647 | 4,800 | 3,500 | 1.69 |
| CSF-40-100 | 265 | 568 | 372 | 1,080 | 4,000 | 3,000 | 4.50 |
| CSG-17-100 | 31 | 70 | 51 | 143 | 7,300 | 3,500 | 0.079 |
| CSG-20-100 | 52 | 107 | 64 | 191 | 6,500 | 3,500 | 0.193 |
| CSG-25-100 | 87 | 204 | 140 | 369 | 5,600 | 3,500 | 0.413 |
| CSG-32-100 | 178 | 433 | 281 | 841 | 4,800 | 3,500 | 1.69 |
| CSG-40-100 | 345 | 738 | 484 | 1,400 | 4,000 | 3,000 | 4.50 |

**Ratcheting and buckling torque (Nm), ratio 100** [maker catalogue] — [HD-CSG/CSF Tables 044-1 to 044-4](https://www.harmonicdrive.net/_hd/content/documents/CSG-CSF_Component.pdf)

| Size | 17 | 20 | 25 | 32 | 40 |
|---|---|---|---|---|---|
| Ratcheting CSF (Nm) | 160 | 260 | 500 | 1,000 | 2,100 |
| Ratcheting CSG (Nm) | 200 | 330 | 650 | 1,300 | 2,700 |
| Buckling CSF, all ratios (Nm) | 330 | 560 | 1,000 | 2,200 | 4,300 |
| Buckling CSG, all ratios (Nm) | 500 | 800 | 1,700 | 3,500 | 6,700 |

**Stiffness, hysteresis, backlash, accuracy**

- Torsion is piecewise-linear with three spring constants: K1 for 0…T1, K2 for T1…T2, K3 above T2. Torsion angle: `θ = T/K1` (T ≤ T1); `θ = θ1 + (T − T1)/K2` (T1 < T ≤ T2); `θ = θ2 + (T − T2)/K3` (T > T2). For bidirectional load, total = 2·θ + hysteresis loss. Catalogue example CSF-25-100: 2.9 Nm → 9.4×10^-5 rad (0.33 arcmin); 39 Nm → 9.4×10^-4 rad (3.2 arcmin). Table values are reference values; "the minimum value is approximately 80 % of the displayed value". [maker catalogue] — [HD-CSG/CSF Engineering Data p.20; Table 043-1](https://www.harmonicdrive.net/_hd/content/documents/CSG-CSF_Component.pdf)

| Size (ratio ≥ 80) | T1 (Nm) | T2 (Nm) | K1 (×10^4 Nm/rad) | K2 (×10^4 Nm/rad) | K3 (×10^4 Nm/rad) | θ1 (arcmin) | θ2 (arcmin) |
|---|---|---|---|---|---|---|---|
| 17 | 3.9 | 12 | 1.0 | 1.4 | 1.6 | 1.3 | 3.3 |
| 20 | 7.0 | 25 | 1.6 | 2.5 | 2.9 | 1.5 | 3.9 |
| 25 | 14 | 48 | 3.1 | 5.0 | 5.7 | 1.5 | 3.8 |
| 32 | 29 | 108 | 6.7 | 11 | 12 | 1.5 | 4.0 |
| 40 | 54 | 196 | 13 | 20 | 23 | 1.4 | 3.8 |

- Hysteresis loss (torsion offset left after loading to rated torque and back to zero), ratio 80 or more: 2.9×10^-4 rad = 1.0 arcmin for sizes 14 and larger (2.0 arcmin at ratio 50). "Hysteresis loss is primarily caused by internal friction … will vary roughly in proportion to the applied load." [maker catalogue] — [HD-CSG/CSF Table 042-2; Engineering Data p.20](https://www.harmonicdrive.net/_hd/content/documents/CSG-CSF_Component.pdf)
- Backlash: the gear mesh itself has zero backlash; the only true backlash is the Oldham-coupling clearance on the input. At the output, ratio 100: about 10 arcsec (size 17), 9 arcsec (sizes 20 and 25), 7 arcsec (sizes 32 and 40). [maker catalogue] — [HD-CSG/CSF Table 042-3; Engineering Data p.20](https://www.harmonicdrive.net/_hd/content/documents/CSG-CSF_Component.pdf)
- Positional (transmission) accuracy, `θer = θ2 − θ1/R` (maximum values), ratio 50 or more: 1.5 arcmin standard / 1 arcmin special for sizes 14–17; 1 arcmin (2.9×10^-4 rad) standard / 0.5 arcmin special for sizes 20 and up. [maker catalogue] — [HD-CSG/CSF Table 042-1; Engineering Data p.21](https://www.harmonicdrive.net/_hd/content/documents/CSG-CSF_Component.pdf)
- Vibration signature: "The primary component of the transmission error occurs twice per input revolution", so the excitation frequency is `f = 2 · n_in / 60` (Hz, n_in in rpm). System resonance `f = (1/2π)·sqrt(K/J)` with K = gear spring constant (Nm/rad), J = load inertia (kg·m²). Example: 15 Hz resonance is excited at 450 rpm input. [maker catalogue] — [HD-CSG/CSF Engineering Data p.21, Formulas 021-2, 021-3](https://www.harmonicdrive.net/_hd/content/documents/CSG-CSF_Component.pdf)

**Friction-type data: starting, backdriving, no-load running torque, efficiency**

- Starting torque (torque at the input at which the output starts to turn; no load, +20 °C; table values are maxima, the lower limit is about 1/2 to 1/3 of them), ratio 100, in N·cm at the input: CSF 17/20/25/32/40 = 2.9 / 3.7 / 6.9 / 15 / 26; CSG = 3.2 / 4.1 / 7.6 / 17 / 29. [maker catalogue] — [HD-CSG/CSF Tables 043-2, 043-3; Engineering Data p.22](https://www.harmonicdrive.net/_hd/content/documents/CSG-CSF_Component.pdf)
- Backdriving torque (torque at the output at which the input starts to turn; maxima, typical ≈ 1/2), ratio 100, in Nm at the output: CSF 17/20/25/32/40 = 2.8 / 4.5 / 8.4 / 18 / 31; CSG = 3.1 / 5.0 / 9.2 / 20 / 34. "Never rely on these values as a margin in a system that must hold an external load. A brake must be used." [maker catalogue] — [HD-CSG/CSF Tables 043-4, 043-5; Engineering Data p.22](https://www.harmonicdrive.net/_hd/content/documents/CSG-CSF_Component.pdf)
- No-load running torque at the input, ratio 100, SK-1A/SK-2 grease, measured after 2 h at 2,000 rpm; graphs are averages with σ ≈ 20 %. Chart reading at 2,000 rpm input: about 3.5 N·cm (size 17), 10 N·cm (size 25), 25 N·cm (size 32) at +40 °C ambient, rising roughly 4–6× by −10 °C. Speed dependence is given by four graphs (500 / 1,000 / 2,000 / 3,500 rpm). [maker catalogue] — [HD-CSG/CSF p.45, Graphs 045-1 to 045-4, Table 044-5](https://www.harmonicdrive.net/_hd/content/documents/CSG-CSF_Component.pdf)
- Efficiency depends on ratio, input speed, load torque, temperature and lubricant. Efficiency at rated torque, sizes 17–100, ratio 80/100 (Graph 047-6, σ ≈ 3 %), chart reading:

| Ambient temperature | 500 rpm | 1,000 rpm | 2,000 rpm | 3,500 rpm |
|---|---|---|---|---|
| −10 °C | ≈ 65 % | ≈ 54 % | ≈ 45 % | ≈ 35 % |
| 0 °C | ≈ 74 % | ≈ 67 % | ≈ 59 % | ≈ 51 % |
| +20 °C | ≈ 83 % | ≈ 79 % | ≈ 75 % | ≈ 70 % |
| +40 °C | ≈ 86 % | ≈ 84 % | ≈ 81 % | ≈ 79 % |

  [maker catalogue] — [HD-CSG/CSF p.47](https://www.harmonicdrive.net/_hd/content/documents/CSG-CSF_Component.pdf)
- Part-load efficiency: `η = Ke · ηR`, ηR = efficiency at rated torque from the graph, Ke = efficiency compensation coefficient read from Graph 046-1 against torque ratio α = load torque / rated torque. Ke = 1 when load ≥ rated torque; catalogue example α = 0.58 → Ke = 0.93 (78 % → 73 %). The Ke graph's axis runs down to about 0.3 at low α. [maker catalogue] — [HD-CSG/CSF p.46](https://www.harmonicdrive.net/_hd/content/documents/CSG-CSF_Component.pdf)

**Grease life (strain-wave)**

- "The wear characteristics of the gear are strongly influenced by the condition of the grease lubrication." Grease change is specified as a number of input revolutions LGTn versus grease temperature (Graph 049-1 / 017-1), valid when Tav ≤ Tr. Chart reading: SK-1A / SK-2 ≈ 2.3×10^9 rev at 20 °C, ≈ 9×10^8 at 40 °C, ≈ 3.5×10^8 at 60 °C, ≈ 1.4×10^8 at 80 °C; 4B No.2 ≈ 4.5×10^9 up to 40 °C, ≈ 1.8×10^9 at 60 °C, ≈ 7×10^8 at 80 °C, ≈ 2.8×10^8 at 100 °C, ≈ 1.7×10^8 at 110 °C. The wave-generator L10 line sits at ≈ 8.8×10^8 rev on the same graph. [maker catalogue] — [HD-CSG/CSF p.49 and Engineering Data p.17](https://www.harmonicdrive.net/_hd/content/documents/CSG-CSF_Component.pdf)
- Overload correction: `LGT = LGTn · (Tr / Tav)^3` when the average load torque exceeds the rated torque. [maker catalogue] — [HD-CSG/CSF Formula 049-1](https://www.harmonicdrive.net/_hd/content/documents/CSG-CSF_Component.pdf)
- Grease temperature ranges: SK-1A 0 to +40 °C; SK-2 0 to +40 °C; 4B No.2 −10 to +70 °C; "the hottest section should not be more than 40° above the ambient temperature". Grease degrades fastest near the wave generator (highest shear). [maker catalogue] — [HD-CSG/CSF Engineering Data p.16, Table 016-2](https://www.harmonicdrive.net/_hd/content/documents/CSG-CSF_Component.pdf)

**What is inside a UR joint (published facts)**

- UR maximum joint torques by joint size: Size 0 = 9 Nm, Size 1 = 28 Nm, Size 2 = 54 Nm, Size 3 = 150 Nm, Size 4 = 330 Nm. UR10e uses Size 4 (base, shoulder), Size 3 (elbow), Size 2 (wrist 1–3). [maker catalogue] — [Universal Robots support article "Max. joint torques – CB3 and e-Series"](https://www.universal-robots.com/articles/ur/robot-care-maintenance/max-joint-torques-cb3-and-e-series/)
- For the UR5e, a peer-reviewed identification states all joints use a 100:1 strain-wave gear of the Harmonic Drive AG HFUS-2SH type, and identifies Size 3 joints as HFUS-25-2SH and Size 1 joints as HFUS-14-2SH (from catalogue data plus teardown photos; catalogue max torque 158 Nm and 28 Nm; gear input inertia 1.07×10^-4 and 0.091×10^-4 kg·m²). [research paper] — [Clochiatti 2024, §3.2](https://doi.org/10.1017/S0263574724000833)
- A different identification paper uses gear ratio G = 101 for UR3 and UR5. [research paper] — [Raviola et al., Robotics 10(3):83, 2021](https://www.mdpi.com/2218-6581/10/3/83)
- UR joints report a "Joint temperature: High" warning at 80 °C and "Shut down" at 85 °C (error codes C62A1, C62A11). [maker catalogue] — [UR-UM / e-Series error codes](https://www.universal-robots.com/download/)

### Inferences
- **ASSUMED SIZES for UR10e**: Size 4 joint → strain-wave size 32, ratio 100 (UR 330 Nm vs CSF/SHF/HFUS-32-100 repeated peak 333 Nm); Size 3 → size 25 (150 vs 157 Nm; independently identified for UR5e); Size 2 → size 17 (54 vs 54 Nm). The match to the standard-series repeated-peak values is close enough that UR appears to set its joint torque limit at the gear's repeated-peak rating. UR does not publish this; use CSF/SHF-class numbers (L10 = 7,000 h), not CSG.
- Derived example (size 32, Tr = 137 Nm): a base joint with Tav = 100 Nm and average input speed 1,500 rpm gives L10 = 7000·(137/100)^3·(2000/1500) ≈ 24,000 h; at Tav = 216 Nm (the average-torque limit) and 2,000 rpm it is 7000·(137/216)^3 ≈ 1,800 h. Life is extremely sensitive to payload and duty.
- Grease life roughly halves every ≈ 15 °C (derived from the SK-1A line: 2.3×10^9 → 1.4×10^8 rev over 60 °C is a factor 16.4, i.e. 4.0 halvings). In revolutions, grease (SK-1A at 40 °C ≈ 9×10^8 rev) and bearing L10 (≈ 8.4×10^8 rev = 7,000 h × 2,000 rpm × 60) are the same order, so a sealed-for-life cobot joint running hot is grease-limited.
- Gear loss model for simulation (derived, consistent with the catalogue quantities): motoring, `P_loss = τ_out·ω_out·(1/η − 1)` with η = Ke(α)·ηR(n, T°); for near-zero load use the no-load running torque instead (`P_loss ≈ T_noload(n, T°)·ω_in`), because η → 0 as load → 0.
- The cold-efficiency curve (≈ 45 % at −10 °C vs ≈ 81 % at +40 °C at 2,000 rpm) is the catalogue basis for "cold robot draws more current".

### Gaps
- No Harmonic Drive document states a wear-out backlash limit or a lost-motion end-of-life criterion; only ratcheting-induced wear is described.
- Efficiency graphs for the HFUS-2SH unit (with its output bearing and seals) were not opened; unit efficiency is somewhat lower than component-set efficiency. The SHG/SHF and harmonicdrive.de catalogues were not opened (the CSG/CSF catalogue shares the same Engineering Data section).
- Ke(α) and no-load torque are only available as graphs; numerical tables would need digitising pages 45–47.

---

## 2. Gearbox life — RV / cycloidal reducers for the heavy-robot joint

### Takeaway
Nabtesco rates every RV-N reducer at K = 6,000 h at rated torque T0 and 15 rpm output; life scales linearly with speed ratio and with the 10/3 power of torque ratio. Backlash and lost motion are ≤ 1 arcmin, start-up efficiency ≈ 80 %, the case must stay ≤ 60 °C and grease is nominally replaced at 20,000 h.

### Cited Findings

**Life formula and duty-cycle averaging**

- Rated service life = life at rated torque and rated output speed; "the rated torque … does not indicate the maximum load". [maker catalogue] — [RV-N p.9 note 7, p.23 Glossary](https://admin.lubielectronics.com/media/klab3b4j/rv-n-series_en_cat140829__rev_008_.pdf)
- Life: `Lh = K · (N0 / Nm) · (T0 / Tm)^(10/3)` with K = 6,000 h, N0 = 15 rpm, T0 = rated torque, Nm = average output speed (rpm), Tm = average load torque (Nm). The catalogue prints the equivalent sizing form `T0' = Tm · (Lhour/K · Nm/N0)^(3/10)` (example: Tm = 110.3 Nm, Nm = 12 rpm, 2,740 h → T0' = 81.5 Nm). [maker catalogue] — [RV-N p.28 and p.30–31](https://admin.lubielectronics.com/media/klab3b4j/rv-n-series_en_cat140829__rev_008_.pdf)
- Averages: `Nm = (t1·N1 + t2·N2 + t3·N3) / (t1 + t2 + t3)`; `Tm = [ (t1·N1·T1^(10/3) + t2·N2·T2^(10/3) + t3·N3·T3^(10/3)) / (t1·N1 + t2·N2 + t3·N3) ]^(3/10)` (acceleration, constant-speed, deceleration phases). Average speed per cycle for the thermal check: `Nm0 = (t1·N1 + t2·N2 + t3·N3) / t4` (t4 = cycle time) and must be ≤ NS0. [maker catalogue] — [RV-N p.27–28](https://admin.lubielectronics.com/media/klab3b4j/rv-n-series_en_cat140829__rev_008_.pdf)
- Emergency stops: allowable number of shock-torque applications `Cem = 775 · (TS2 / Tem)^(10/3) / (Z4 · (Nem/60) · tem)`, TS2 = momentary maximum allowable torque, Tem = shock torque (Nm), Nem = output speed at the stop (rpm), tem = deceleration time (s), Z4 = number of pins (40 for RV-25N…RV-160N, 46 for RV-380N, 52 for RV-500N and RV-700N). Example RV-25N: Tem = 500 Nm, 15 rpm, 0.05 s → Cem = 30,729. Requirement: expected number Pem ≤ Cem and Tem ≤ TS2. [maker catalogue] — [RV-N p.29](https://admin.lubielectronics.com/media/klab3b4j/rv-n-series_en_cat140829__rev_008_.pdf)
- Motor torque must be limited so that reflected torque cannot exceed TS2: `TM1out = TM1 · R · 100/η` (shock from the load side, e.g. emergency stop) and `TM2out = TM2 · R · η/100` (motor driving against an obstacle), η = start-up efficiency (%). [maker catalogue] — [RV-N p.32](https://admin.lubielectronics.com/media/klab3b4j/rv-n-series_en_cat140829__rev_008_.pdf)
- Experimental check of the 10/3 law: an RV-80E-class reducer (T0 = 784 Nm, 15 rpm, 6,000 h) run at 2.5× rated torque had a theoretical accelerated life of 290.6 h and failed (positioning-precision criterion) at about 270 h and 280 h in two tests; teardown showed metal peeling on the crankshaft bearing, other parts relatively intact. [research paper] — [Gao et al., "Lifespan evaluation for a standard RV reducer based on fatigue strength theory", Strojniški vestnik – J. Mech. Eng. 70 (2024), DOI 10.5545/sv-jme.2023.897](https://ojs30.sv-jme.eu/index.php/sv-jme/article/download/897/334/9893)

**Rating table (RV-N)** [maker catalogue] — [RV-N p.9](https://admin.lubielectronics.com/media/klab3b4j/rv-n-series_en_cat140829__rev_008_.pdf)

| Model | T0 rated torque (Nm) | N0 (rpm) | K (h) | TS1 allowable accel/decel torque (Nm) | TS2 momentary max torque (Nm) | NS0 allowable output speed, 100 % duty (rpm) | NS1, 40 % duty (rpm) | Backlash (arcmin) | Lost motion (arcmin) | Angular transmission error max (arcsec) | Start-up efficiency typ. (%) | Weight (kg) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| RV-100N | 1,000 | 15 | 6,000 | 2,500 | 5,000 | 35 | 83 | 1.0 | 1.0 | 50 | 80 | 13.0 |
| RV-125N | 1,225 | 15 | 6,000 | 3,062 | 6,125 | 35 | 79 | 1.0 | 1.0 | 50 | 80 | 13.9 |
| RV-160N | 1,600 | 15 | 6,000 | 4,000 | 8,000 | 19 | 48 | 1.0 | 1.0 | 50 | 80 | 22.1 |
| RV-380N | 3,724 | 15 | 6,000 | 9,310 | 18,620 | 11.5 | 27 | 1.0 | 1.0 | 50 | 80 | 44 |
| RV-500N | 4,900 | 15 | 6,000 | 12,250 | 24,500 | 11 | 25 | 1.0 | 1.0 | 50 | 80 | 57.2 |
| RV-700N | 7,000 | 15 | 6,000 | 17,500 | 35,000 | 7.5 | 19 | 1.0 | 1.0 | 50 | 80 | 102 |

  (Smaller models for reference: RV-25N 245 Nm, RV-42N 412 Nm, RV-60N 600 Nm, RV-80N 784 Nm; all 15 rpm / 6,000 h; TS1 = 2.5·T0 and TS2 = 5·T0 throughout.) Typical speed ratios: RV-380N 75–185; RV-500N 81–192.75; RV-700N 105–203.52. NS0 is defined as "the speed at which the case temperature is balanced at 60 ºC for 30 minutes". [maker catalogue] — [RV-N pp.8–9, p.28](https://admin.lubielectronics.com/media/klab3b4j/rv-n-series_en_cat140829__rev_008_.pdf)

**Rigidity, lost motion, backlash**

- Definitions: torsional rigidity = slope b/a of the hysteresis curve; lost motion = torsion angle at the mid-point of the hysteresis-curve width within ±3 % of rated torque; backlash = torsion angle at zero torque on the hysteresis curve. [maker catalogue] — [RV-N p.23](https://admin.lubielectronics.com/media/klab3b4j/rv-n-series_en_cat140829__rev_008_.pdf)
- Torsion angle (single direction): for load ≤ 3 % of T0, `θ = (T / T_3%) · (lost motion / 2)`; above 3 %, `θ = lost motion/2 + (T − T_3%) / K_t`. Example RV-160N: 30 Nm → ≤ 0.31 arcmin; 1,300 Nm → 0.5 + (1300 − 48)/490 = 3.06 arcmin. [maker catalogue] — [RV-N p.38](https://admin.lubielectronics.com/media/klab3b4j/rv-n-series_en_cat140829__rev_008_.pdf)

| Model | Torsional rigidity, central value (Nm/arcmin) | Lost-motion measuring torque ±3 % T0 (Nm) | Moment rigidity, central value (Nm/arcmin) |
|---|---|---|---|
| RV-100N | 312 | ±30.0 | 1,400 |
| RV-125N | 334 | ±36.8 | 1,600 |
| RV-160N | 490 | ±48.0 | 2,050 |
| RV-380N | 948 | ±112 | 5,200 |
| RV-500N | 1,620 | ±147 | 6,850 |
| RV-700N | 2,600 | ±210 | 9,000 |

  Tilt of the output under moment load: `θ_tilt (arcmin) = (W1·ℓ1 + W2·ℓ2) / (M1 × 10^3)`, M1 = moment rigidity (Nm/arcmin), loads in N, arms in mm. [maker catalogue] — [RV-N p.38](https://admin.lubielectronics.com/media/klab3b4j/rv-n-series_en_cat140829__rev_008_.pdf)

**Efficiency and running torque**

- Efficiency charts (case temperature 30 °C, VIGOGREASE RE0), chart reading:

| Model | Output speed | 25 % of chart torque | 50 % | 75 % | 100 % (≈ rated) |
|---|---|---|---|---|---|
| RV-380N (axis 0–4,000 Nm) | 5 rpm | ≈ 80 % | ≈ 89 % | ≈ 92 % | ≈ 93 % |
| RV-380N | 15 rpm | ≈ 73 % | ≈ 85 % | ≈ 89 % | ≈ 91 % |
| RV-380N | 25 rpm | ≈ 66 % | ≈ 80 % | ≈ 84 % | ≈ 87 % |
| RV-500N (axis 0–6,000 Nm) | 5 rpm | ≈ 70 % | ≈ 80 % | ≈ 86 % | ≈ 89 % |
| RV-500N | 15 rpm | ≈ 58 % | ≈ 70 % | ≈ 77 % | ≈ 82 % |
| RV-500N | 25 rpm | ≈ 46 % | ≈ 61 % | ≈ 70 % | ≈ 76 % |

  [maker catalogue] — [RV-N pp.36–37](https://admin.lubielectronics.com/media/klab3b4j/rv-n-series_en_cat140829__rev_008_.pdf)
- The catalogue's own input-power estimate uses a flat η = 70 %: `Input capacity (kW) = 2π·N·T / (60 · (η/100) · 10^3)`. [maker catalogue] — [RV-N p.8 note 2](https://admin.lubielectronics.com/media/klab3b4j/rv-n-series_en_cat140829__rev_008_.pdf)
- No-load running torque, referred to the output shaft, case 30 °C, after break-in (chart reading): RV-160N ≈ 120 Nm at 2 rpm rising linearly to ≈ 335 Nm at 24 rpm; RV-380N ≈ 230 Nm at 2.5 rpm to ≈ 490 Nm at 16.5 rpm; RV-500N ≈ 570 Nm at 2 rpm to ≈ 1,100 Nm at 11 rpm; RV-700N ≈ 660 Nm at 2 rpm to ≈ 1,100 Nm at 7.5 rpm. Motor-shaft value = output value / R. [maker catalogue] — [RV-N p.34](https://admin.lubielectronics.com/media/klab3b4j/rv-n-series_en_cat140829__rev_008_.pdf)
- Low-temperature characteristic (input speed 2,000 rpm, output-referred no-load running torque, chart reading): RV-160N ≈ 1,570 Nm at −10 °C, ≈ 900 Nm at 0 °C, ≈ 520 Nm at +10 °C; RV-380N ≈ 3,600 / 2,100 / 1,200 Nm; RV-500N ≈ 5,000 / 3,200 / 2,050 Nm. "Viscosity of lubricant increases and causes a larger no-load running torque." [maker catalogue] — [RV-N p.35](https://admin.lubielectronics.com/media/klab3b4j/rv-n-series_en_cat140829__rev_008_.pdf)

**Operating limits and lubricant**

- Ambient −10 to +40 °C; humidity < 85 %; altitude < 1,000 m. Reduction-gear surface temperature must not exceed 60 °C ("possibility of damage … if the surface temperature exceeds 60 °C"). [maker catalogue] — [RV-N p.22](https://admin.lubielectronics.com/media/klab3b4j/rv-n-series_en_cat140829__rev_008_.pdf)
- "The standard replacement time for lubricant is 20,000 hours. However, when operation involves a reduction gear surface temperature above 40 °C, the state of degradation of the lubricant should be checked in advance of that and the grease replaced earlier as necessary." [maker catalogue] — [RV-N p.22](https://admin.lubielectronics.com/media/klab3b4j/rv-n-series_en_cat140829__rev_008_.pdf)
- Oscillation angle ≤ 10° may shorten life "due to poor lubrication or the internal parts being subject to a concentrated load". [maker catalogue] — [RV-N p.22](https://admin.lubielectronics.com/media/klab3b4j/rv-n-series_en_cat140829__rev_008_.pdf)

**Robot-maker life statements (heavy arm)**

- ABB IRB 6700 expected component life: gearboxes 40,000 h; cable harness 40,000 h (normal usage) or 20,000 h (extreme usage: press tending, severe palletizing, major axis-1 use); balancing device 40,000 h (based on 4,000,000 test cycles); complete overhaul "in average around 40000 hours". "The expected life … can vary greatly depending on how hard it is run." [maker catalogue] — [ABB-6700-PM §3.2.2–3.2.3](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044266-001&LanguageCode=en&Action=Launch)
- ABB: collisions and emergency stops "especially at high speed and/or with high loads reduce the lifetime of the gearboxes. Whenever permitted by risk assessment, set the robot stopping functions to stop category 1"; gearbox life can also be reduced after collision with the axis-1 mechanical stop. [maker catalogue] — [ABB-6700-PS §1.2; ABB-6700-PM §3.3.11](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044265-001&LanguageCode=en&Action=Launch)
- ABB operating ambient for the IRB 6700: +5 to +50 °C; below 10 °C a warm-up phase is recommended, "otherwise there is a risk that the robot stops or runs with lower performance due to temperature dependent oil and grease viscosity"; the manual gives a cold-start ramp (v100 with AccSet 20,20 for 3 cycles, then v400/40,40, v600/60,60, v1000/100,100 for 5 cycles each). [maker catalogue] — [ABB-6700-PM §2.2.2, §2.8](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044266-001&LanguageCode=en&Action=Launch)

### Inferences
- **ASSUMED SIZES for a 150–235 kg payload arm**: main axes 1–3 in the RV-380N / RV-500N / RV-700N class (rated 3,724–7,000 Nm, accel/decel 9,310–17,500 Nm, emergency-stop 18,620–35,000 Nm); wrist axes in the RV-100N…RV-160N class or a non-RV gear train. ABB, KUKA and FANUC do not publish gear part numbers; this is sizing by torque class only. The hollow-shaft RV-C and older RV-E series use the same K = 6,000 h / 10/3-power method (confirmed for an RV-80E-class unit by the research paper above), but their tables were not opened.
- Derived example: RV-380N at Tm = 2,500 Nm and Nm = 8 rpm → L = 6000·(15/8)·(3724/2500)^(10/3) ≈ 42,000 h, the same order as ABB's 40,000 h gearbox expectation. At Tm = T0 and 15 rpm, life is 6,000 h. A 10 % increase in average torque costs about 27 % of life (1.1^(10/3) = 1.37).
- Derived cold-start scaling: no-load running torque rises about 1.7× per 10 °C of cooling between +10 and −10 °C (RV-380N: 1,200 → 2,100 → 3,600 Nm); at −10 °C the no-load torque of an RV-380N at 2,000 rpm input is about equal to its rated torque. Between +10 °C and the 30 °C chart it falls roughly another 3× (≈ 1,200 → ≈ 390 Nm at ≈ 11 rpm output, assuming the highest ratio R ≈ 185 so that 2,000 rpm input is ≈ 11 rpm output; the catalogue does not state which ratio the low-temperature chart used).
- Simple RV loss model for simulation (derived from the two charts): `T_loss,out ≈ T_noload(N_out, T_case) + (1 − η_∞)·|T_load|`, with T_noload = a + b·N_out fitted to the p.34 chart (RV-380N: a ≈ 185 Nm, b ≈ 19 Nm/rpm at 30 °C) and η_∞ ≈ 0.93–0.95 chosen so that the result reproduces the p.36–37 efficiency curves. This reproduces the catalogue shape (efficiency → 0 at zero load) better than a constant η.
- Cycloid/pin mesh excitation frequency for vibration modelling: `f_mesh = Z4 · N_out / 60` (Hz) — the same count Nabtesco uses for shock-load cycles (e.g. RV-380N at 10 rpm: 46·10/60 ≈ 7.7 Hz); the crank (input-stage) frequency is `N_out·R/60` divided by the first-stage ratio, which Nabtesco does not list.

### Gaps
- Sumitomo Fine Cyclo catalogue was not opened; no Sumitomo numbers are given.
- Nabtesco RV-C / RV-E tables and the RV operation manuals (the nabtesco.de PDF links returned 404 / redirects) were not read; lubricant brand detail (VIGOGREASE RE0 vs Molywhite RE00) not extracted.
- Robot makers' actual gear sizes, ratios and oil types per axis are not public; ABB uses oil-filled gearboxes on IRB 6700 (the manual has oil-change procedures) but the oil-change interval was not extracted here.

---

## 3. How wear shows up as it progresses (reducers)

### Takeaway
Published evidence gives four usable wear signals: iron content of the lubricant (Nabtesco: keep ≤ 600 ppm when stable wear starts, ≥ 1,000 ppm means excessive wear), lost motion that grows quickly at first and then slowly, a late, sharp loss of positioning repeatability shortly before fatigue failure, and a rise in joint friction that must be separated from the (larger) temperature effect.

### Cited Findings
- Nabtesco patent: iron-powder density in the lubricant should be ≤ 600 ppm at the time the stable-wear period begins; at 1,000 ppm the moving parts "are in a state of being excessively abraded" and above that wear accelerates; the rated life period is described as approximately 6,000–8,000 h at rated torque and speed. Wear has three phases: initial wear proportional to operating time, a stable period with a low wear rate, then accelerated wear. [maker catalogue — patent filed by the gear maker, not a maintenance instruction] — [US 8,435,149 B2 "Reduction gear device", assignee Nabtesco Corp](https://patents.google.com/patent/US8435149B2/en)
- Lost motion versus transmission error in an accelerated accuracy-life test of an RV reducer (572 N·m output torque, 5 r/min, 5 h forward / 5 h reverse, measured every 10 h, 1,550 h total): lost motion rose from 42.74 to 55.66 arcsec (+12.92 arcsec, +30.2 %), growing fast in the first 600 h and then at about 0.0024 arcsec/h; transmission error stayed within a 4.2 arcsec band. Model-predicted accuracy life 1,378.5 h vs ≈ 1,550 h measured (11.06 % error). Growth is attributed to tooth thinning and bearing clearance enlargement. [research paper] — [Liu, Shi, Yu, Liu, "Degradation Law Analysis and Life Estimation of Transmission Accuracy of RV Reducer Based on Tooth Surface and Bearing Wear", Lubricants 13(8):362, 2025](https://www.mdpi.com/2075-4442/13/8/362)
- End-of-life signature in an accelerated fatigue test (RV-80E class at 2.5× rated torque, measured on an 850 mm arm): repeat-positioning error stable at ≈ 0.02 mm for 0–220 h, 0.05 mm at 270 h (failure criterion), ≈ 0.16 mm at 350 h (8× the initial value) with no recovery; failed part = crankshaft bearing (metal peeling). [research paper] — [Gao et al., SV-JME 2024](https://ojs30.sv-jme.eu/index.php/sv-jme/article/download/897/334/9893)
- Friction as a wear indicator: Bittencourt et al. model wear as an increase of joint friction and identify it from static-friction (friction-curve) data on ABB industrial robot joints while compensating for load and temperature; the stated difficulty is that the effect of joint temperature on torque is comparable to that of wear. [research paper] — [Bittencourt & Axelsson, "Modeling and Experiment Design for Identification of Wear in a Robot Joint Under Load and Temperature Uncertainties Based on Friction Data", IEEE/ASME Trans. Mechatronics 19(5), 2014](https://doi.org/10.1109/tmech.2013.2293001); [Bittencourt & Gunnarsson, "Static Friction in a Robot Joint—Modeling and Identification of Load and Temperature Effects", ASME J. Dyn. Sys. Meas. Control 134(5), 2012](https://doi.org/10.1115/1.4006589)
- Size of thermal vs fault effects on friction in a 6-axis industrial robot (EFORT ER3A-C60): cold-state friction torque can be up to 70 % higher than the warm value; an unexpected mechanical-fault increase observed in the same campaign was about 32 %. [research paper] — [Hao, Pagani, Beschi, Legnani, "Dynamic and Friction Parameters of an Industrial Robot: Identification, Comparison and Repetitiveness Analysis", Robotics 10(1):49, 2021](https://www.mdpi.com/2218-6581/10/1/49)
- Strain-wave gears: ratcheting leaves teeth misaligned; running in that state "will cause vibration and damage the flexspline", and after ratcheting "the teeth wear excessively and the ratcheting torque may be lowered". [maker catalogue] — [HD-CSG/CSF Engineering Data p.13](https://www.harmonicdrive.net/_hd/content/documents/CSG-CSF_Component.pdf)
- Bearing-defect vibration evolution (applies to wave-generator, crank and motor bearings): early defects give low-amplitude, high-frequency impulsive signals with harmonics up to 50× the defect frequency; later, sidebands at shaft speed around the defect frequency indicate severe damage; envelope (demodulated) acceleration is the standard early detector. [maker catalogue] — [SKF Evolution, "Vibrations help find faulty components"](https://evolution.skf.com/us/vibrations-help-find-faulty-components-3/)

### Inferences
- A defensible simulation state for a reducer is a wear fraction `w = Σ(Δt / L(Tm, Nm))` (Miner-type sum using the maker life formula), mapped to observables with the published shapes: lost motion = initial + fast run-in term + slow linear term (order +30 % by end of accuracy life); iron content rising to ≈ 600 ppm through run-in and to ≥ 1,000 ppm when wear accelerates; repeatability flat until roughly 75–80 % of fatigue life and then rising several-fold; friction offset growing with w but always smaller than the cold-to-warm friction swing. The mapping constants are modelling choices; only the anchor points above are published.
- Vibration lines to synthesise: strain-wave 2× input-rev frequency (HD catalogue); RV pin-mesh `Z4·N_out/60`; bearing BPFO/BPFI of the weakest bearing (wave-generator or crankshaft bearing); amplitude growing with w and sidebands appearing late.

### Gaps
- No FANUC, KUKA or ABB document giving an iron-concentration limit was found in this session (FANUC/Kawasaki grease-iron guidance exists in service literature but could not be opened; Kawasaki's ferrography brochure timed out). The only quantitative thresholds found are from the Nabtesco patent, which is not a maintenance instruction.
- Bittencourt's numerical friction-increase-per-wear values and the extended friction model coefficients could not be read (papers are closed access; an open copy returned empty).
- No open quantitative data found for backlash growth of strain-wave gears with wear.

---

## 4. Bearings (ISO 281 life, lubrication/contamination, defect frequencies)

### Takeaway
Use L10 = (C/P)^p (p = 3 ball, 10/3 roller) in millions of revolutions, convert to hours with speed, then modify with a1 (reliability) and a_ISO (lubrication film κ and contamination e_C). Defect frequencies follow from geometry and shaft speed.

### Cited Findings
- Basic rating life: `L10 = (C / P)^p` in millions of revolutions, the life that 90 % of a group of identical bearings reach or exceed; C = basic dynamic load rating, P = equivalent dynamic load, p = 3 for ball bearings and 10/3 (3.33) for roller bearings. Median life is about five times L10. [textbook/third party] — [Wikipedia, "Rolling-element bearing" (bearing life section)](https://en.wikipedia.org/wiki/Rolling-element_bearing)
- ISO 281:2007 modified rating life (at 90 % reliability) multiplies the basic life by a stress-life modification factor that depends on the bearing's fatigue load limit and on a load penalty factor that is the product of a lubrication factor and a contamination factor; p = 3 (ball), 10/3 (roller). [maker catalogue — summarising the standard] — [SKF Evolution #3-2010, "Lubrication and contamination effects on bearing life, part 2"](https://cdn.skfmediahub.skf.com/api/public/0901d1968033ad10/pdf_preview_medium/0901d1968033ad10_pdf_preview_medium.pdf)
- Modified rating life `Lnm = a1 · a_ISO · L10`; a_ISO is read from charts as a function of e_C·Cu/P and viscosity ratio κ and is limited to ≤ 50 in practice; κ = ν / ν1 (actual kinematic viscosity at operating temperature / reference viscosity); κ > 4 is treated as 4 and κ < 0.1 is not applicable. [maker catalogue, per ISO 281 / JIS B 1518] — [JTEKT (Koyo) Bearing knowledge §5-2/5-3](https://www.jtekt.co.jp/products/bearing/en/support/bearing-knowledge/5-2000.html)
- Reliability factor a1: 90 % → 1; 95 % → 0.64; 96 % → 0.55; 97 % → 0.47; 98 % → 0.37; 99 % → 0.25; 99.9 % → 0.093. [maker catalogue] — [JTEKT Table 5-3](https://www.jtekt.co.jp/products/bearing/en/support/bearing-knowledge/5-2000.html)
- Contamination factor e_C (pitch diameter < 100 mm / ≥ 100 mm): extremely high cleanliness 1 / 1; high cleanliness 0.8–0.6 / 0.9–0.8; standard cleanliness 0.6–0.5 / 0.8–0.6; minimal contamination 0.5–0.3 / 0.6–0.4; normal contamination 0.3–0.1 / 0.4–0.2; high contamination 0.1–0 / 0.1–0; extremely high contamination 0 / 0. Pitch diameter Dpw ≈ (D + d)/2. [maker catalogue] — [JTEKT Table 5-4](https://www.jtekt.co.jp/products/bearing/en/support/bearing-knowledge/5-2000.html)
- Temperature coefficient on C: 1.0 up to 150 °C, 0.95 at 175 °C, 0.90 at 200 °C, 0.75 at 250 °C. Recommended design lives, e.g. machine tools 20,000–30,000 h. [maker catalogue] — [JTEKT Tables 5-1, 5-5](https://www.jtekt.co.jp/products/bearing/en/support/bearing-knowledge/5-2000.html)
- Defect frequencies (S = shaft speed in Hz, N = number of rolling elements, Bd = rolling-element diameter, Pd = pitch diameter, α = contact angle): `BPFO = (N/2)·S·(1 − (Bd/Pd)·cos α)`; `BPFI = (N/2)·S·(1 + (Bd/Pd)·cos α)`; `BSF = (Pd/(2·Bd))·S·(1 − (Bd/Pd)²·cos²α)`; `FTF = (S/2)·(1 − (Bd/Pd)·cos α)`. Typical multiples of shaft speed: BPFO 3–5×, BPFI 4–7×, BSF 2–3×, FTF 0.4–0.45×. Four failure stages: ultrasonic energy (20–60 kHz) only → defect frequencies in the envelope spectrum → defect frequencies with harmonics and sidebands in the velocity spectrum (typical replacement window 2–8 weeks) → broadband noise floor and temperature rise. [textbook/third party] — [Tractian glossary, "Bearing fault frequencies"](https://tractian.com/en/glossary/bearing-fault-frequencies)
- Servo-motor bearing practice: Siemens rates permissible shaft loads "for a nominal bearing service life (L10h) of 20,000 h" and recommends replacing the life-lubricated motor bearings "after approx. 20 000 operating hours, however, at the latest after 5 years". [maker catalogue] — [1FK7 manual §2.1.7, §3 bearings](https://cache.industry.siemens.com/dl/files/106/28683106/att_110828/v1/PFK7S_1206_en.pdf)
- Life formulas in hours: the strain-wave and RV formulas in sections 1–2 are these same bearing laws (exponent 3 for the ball-type wave-generator bearing, 10/3 for the RV's roller bearings) pre-packaged by the gear maker. [maker catalogue] — [HD-CSG/CSF p.12](https://www.harmonicdrive.net/_hd/content/documents/CSG-CSF_Component.pdf); [RV-N p.28](https://admin.lubielectronics.com/media/klab3b4j/rv-n-series_en_cat140829__rev_008_.pdf)

### Inferences
- Hours form (derived, standard conversion): `L10h = (10^6 / (60·n)) · (C/P)^p`, n in rpm. For varying duty use the same cubic (or 10/3-power) speed-weighted mean load as in sections 1–2.
- For simulation of grease ageing or contamination, lower κ (hot, thin grease) and e_C (iron debris from gear wear) and re-evaluate a_ISO; this couples reducer wear debris to bearing life in a standards-based way. Reading a_ISO needs the ISO 281 charts or equations, which were not opened.

### Gaps
- The ISO 281 text itself (paywalled) and the SKF / Schaeffler catalogue pages (JavaScript-rendered, returned empty) were not read; a_ISO curve equations are therefore not reproduced. The L10 formula is cited from Wikipedia plus the SKF article and JTEKT table rather than from the standard.
- No bearing designations (C, C0, Cu) for robot-joint cross-roller, wave-generator or RV crank bearings are published by the gear makers in the catalogues read; gear-maker life formulas must be used instead.

---

## 5. Servo motor electrical and thermal model

### Takeaway
Current is torque over Kt; voltage is resistive drop plus inductive term plus back-EMF; heat is mainly I²R with resistance rising 0.39 %/°C; temperature follows a two-node (winding / housing) network; winding limits are 140–155 °C (class F); life halves per +10 °C. Datasheet numbers for 3–8 kW industrial motors and for cobot frameless motors are given below.

### Cited Findings

**Electrical equations**

- Power balance: `Pel = Pmech + PJ`, `PJ = R·I²`; in EC (brushless) motors iron losses are "treated formally like an additional friction torque". Speed constant and torque constant "are not independent of one another". [maker catalogue] — [maxon-KI pp.42–43](https://www.maxongroup.com/medias/sys_master/root/8815460712478/DC-EC-Key-Information-14-EN-42-50.pdf)
- Per-joint motor model used for a UR e-Series robot: `I = τm / kt`; `V = Rm·I + kb·ω_m` (quasi-static; add `L·dI/dt` for transients); instantaneous electrical power `We = V·I = Rm·I² + kb·ω_m·I = (Rm/kt²)·τm² + (kb/kt)·ω_m·τm = τm²/km² + (kb/kt)·ω_m·τm`, with motor constant `km = kt/√Rm` (Nm/√W). For the Kollmorgen TBM2G catalogue (line-to-neutral DC-equivalent convention) kt/kb ≈ 0.89 rather than 1, because core and stray losses are not zero. [research paper] — [Clochiatti 2024, §5, Eqs. 19–23](https://doi.org/10.1017/S0263574724000833)
- Catalogue definitions (Siemens): torque constant `kT = M0(100 K) / I0(100 K)` (valid up to about 2·M0); voltage constant kE = induced phase-to-phase RMS voltage at 1,000 rpm, 20 °C rotor; Rph = phase resistance at 20 °C, star connection; electrical time constant `Tel = LD / Rph`; mechanical time constant `Tmech = 3·Rph·Jmot / kT²`; thermal time constant Tth = time for the frame to reach 63 % of final temperature after a step to S1 torque; rated induced voltage `UiN = kE·nN/1000`. [maker catalogue] — [1FK7 manual §4.4](https://cache.industry.siemens.com/dl/files/106/28683106/att_110828/v1/PFK7S_1206_en.pdf)
- Copper resistance vs temperature: `R_T = R25·(1 + αCu·(T − 25 °C))`, αCu = 0.0039 /K; "a winding temperature of 75 °C causes the winding resistance to increase by nearly 20 %"; magnets weaken 1–10 % at 75 °C depending on material. [maker catalogue] — [maxon-KI p.46](https://www.maxongroup.com/medias/sys_master/root/8815460712478/DC-EC-Key-Information-14-EN-42-50.pdf)
- Temperature coefficient of resistivity at 20 °C: annealed copper 3.93×10^-3 /K (copper 4.04×10^-3 /K, aluminium 3.90×10^-3 /K); `ρ(T) = ρ0·[1 + α·(T − T0)]`. [textbook/third party] — [Wikipedia, "Electrical resistivity and conductivity"](https://en.wikipedia.org/wiki/Electrical_resistivity_and_conductivity)
- Kt tolerance in service: ABB states its motor-unit Kt is nominal and "variations (from +5 % to −20 %) due to tolerances, winding temperature, and other factors may apply". [maker catalogue] — [ABB-MU §2.1.3 note vii](https://search.abb.com/library/Download.aspx?DocumentID=3HAC040147-001&LanguageCode=en&Action=Launch)

**Thermal model**

- Two-node model: `ΔTW = TW − TU = (Rth1 + Rth2)·PJ`; Rth1 = winding-to-housing, Rth2 = housing-to-ambient thermal resistance (K/W). Including resistance rise: `ΔTW = (Rth1 + Rth2)·R·I² / (1 − αCu·(Rth1 + Rth2)·R·I²)` with R at ambient temperature and I = RMS current for intermittent duty. Winding time constant "several seconds to half a minute"; stator/housing time constant "1 to 30 minutes depending on motor size". Rth2 falls by up to 80 % when the motor is flanged to a good heat-conducting mount. [maker catalogue] — [maxon-KI p.46](https://www.maxongroup.com/medias/sys_master/root/8815460712478/DC-EC-Key-Information-14-EN-42-50.pdf)
- Measured gearbox/joint thermal behaviour of an industrial robot fits a two-time-constant model: `T(s)/W_f(s) = c1/(τ1·s + 1) + c2/(τ2·s + 1)` with W_f = τ_f·θ̇ (friction heat); reported τ1 ≈ 2–3 min and τ2 ≈ 20–30 min (table values 0.3–7.9 min and 17–35 min by joint); joints warm from ≈ 15 °C to ≈ 50–60 °C; steady state after about 1–2 h. [research paper] — [Hao et al., Robotics 10(1):49, 2021](https://www.mdpi.com/2218-6581/10/1/49)
- Motor thermal time constants from datasheets: 50 min (1FK7083, 14 kg), 60 min (1FK7101, 21 kg), 70 min (1FK7105, 39 kg). [maker catalogue] — [1FK7 manual §7.2 data sheets](https://cache.industry.siemens.com/dl/files/106/28683106/att_110828/v1/PFK7S_1206_en.pdf)

**Insulation classes, limits, life rule, derating**

- IEC 60085 thermal classes (maximum hot-spot temperature): A 105 °C, E 120 °C, B 130 °C, F 155 °C, H 180 °C; a 10 °C hot-spot allowance is used with a 40 °C ambient; "a rule of thumb is a halving of life for every 10 °C temperature increase". [textbook/third party] — [Wikipedia, "Insulation system"](https://en.wikipedia.org/wiki/Insulation_system)
- "Winding insulation life is reduced by one-half for each 10 °C increase in operating temperature." [textbook/third party — government summary of NEMA MG-1] — [US DOE Advanced Manufacturing Office, Motor Systems Tip Sheet #7 "Eliminate Voltage Unbalance"](https://www.energy.gov/sites/prod/files/2014/04/f15/eliminate_voltage_unbalanced_motor_systemts7.pdf)
- Servo-maker winding limits: Siemens 1FK7 is class F rated for ΔT = 100 K average winding rise at 40 °C ambient; "155 °C corresponds to a utilization according to temperature class F. 1FK7 motors can be operated up to an average winding temperature of 140 °C"; a 60 K rating (class B utilisation) is used when the housing must stay below 90 °C; motor surfaces can exceed 100 °C. ABB motor units: maximum allowed average winding temperature 140 °C. [maker catalogue] — [1FK7 manual §1.2, §4.1](https://cache.industry.siemens.com/dl/files/106/28683106/att_110828/v1/PFK7S_1206_en.pdf); [ABB-MU §2.1.3](https://search.abb.com/library/Download.aspx?DocumentID=3HAC040147-001&LanguageCode=en&Action=Launch)
- Derating vs ambient and altitude (Siemens 1FK7, torque/power factor per EN 60034-6):

| Altitude (m) | < 30 °C | 30–40 °C | 45 °C | 50 °C | 55 °C | 60 °C |
|---|---|---|---|---|---|---|
| 1,000 | 1.07 | 1.00 | 0.96 | 0.92 | 0.87 | 0.82 |
| 1,500 | 1.04 | 0.97 | 0.93 | 0.89 | 0.84 | 0.79 |
| 2,000 | 1.00 | 0.94 | 0.90 | 0.86 | 0.82 | 0.77 |
| 2,500 | 0.96 | 0.90 | 0.86 | 0.83 | 0.78 | 0.74 |
| 3,000 | 0.92 | 0.86 | 0.82 | 0.79 | 0.75 | 0.70 |
| 3,500 | 0.88 | 0.82 | 0.79 | 0.75 | 0.71 | 0.67 |
| 4,000 | 0.82 | 0.77 | 0.74 | 0.71 | 0.67 | 0.63 |

  [maker catalogue] — [1FK7 manual Table 2-3](https://cache.industry.siemens.com/dl/files/106/28683106/att_110828/v1/PFK7S_1206_en.pdf)
- ABB motor units: torque conversion factor 0.97 at 45 °C ambient and 0.94 at 52 °C (ratings valid to 40 °C); operating ambient +5 to +52 °C. UR10e: ambient 0–50 °C, "at ambient temperatures above 35 °C, the robot may operate at reduced speed and performance". [maker catalogue] — [ABB-MU §2.1.3](https://search.abb.com/library/Download.aspx?DocumentID=3HAC040147-001&LanguageCode=en&Action=Launch); [UR-UM technical specification](https://www.universal-robots.com/download/)

**Datasheet numbers — heavy-robot class motors**

- ABB motor units (ABB's own servo motors for external axes, IRC5 drives) [maker catalogue] — [ABB-MU §2.1.3](https://search.abb.com/library/Download.aspx?DocumentID=3HAC040147-001&LanguageCode=en&Action=Launch):

| Parameter | MU 100 | MU 200 | MU 250 | MU 300 | MU 400 |
|---|---|---|---|---|---|
| Nominal speed Nnom (rpm) | 3,300 | 5,000 | 4,750 | 5,000 | 4,700 |
| Speed at rms torque Nrms (rpm) | 1,650 | 2,000 | 1,800 | 2,000 | 1,880 |
| Low-speed torque T0, 0–10 rpm (Nm) | 1.5 | 7 | 13 | 17 | 26 |
| Torque at rms speed Trms (Nm) | 1.4 | 6.4 | 12 | 12.5 | 20 |
| Torque at nominal speed Tnom (Nm) | 1.0 | 1.0 | 2 | 2.6 | 10 |
| Max dynamic torque Tacc (Nm) | 4.3 | 14 | 28 | 35 | 50 |
| Kt (Nm/A) | 0.453 | 0.76 | 1.11 | 0.967 | 1.17 |
| iMax (A) | 11 | 30.5 | 39.3 | 58 | 68.4 |
| Max average winding temperature (°C) | 140 | 140 | 140 | 140 | 140 |
| Total inertia (×10^-4 kg·m²) | 0.8 | 7.5 | 10.74 | 16.6 | 49.3 |
| Mass (kg) | 4.4 | 10.3 | 13.2 | 15 | 27 |
| Minimum suitable DC bus voltage (V DC) | 280/453 | 280/453 | 280/453 | 280/453 | 280/453 |

- Siemens 1FK7 Compact, 3,000 rpm windings on 3 AC 400/480 V drives [maker catalogue] — [1FK7 manual §7.2, Figs. 7-15, 7-18, 7-21](https://cache.industry.siemens.com/dl/files/106/28683106/att_110828/v1/PFK7S_1206_en.pdf):

| Parameter | 1FK7083-5AF71 | 1FK7101-5AF71 | 1FK7105-5AF71 |
|---|---|---|---|
| Rated speed (rpm) / poles | 3,000 / 8 | 3,000 / 8 | 3,000 / 8 |
| Rated torque MN, 100 K (Nm) / rated current (A) | 10.5 / 7.4 | 15.5 / 11.8 | 26 / 18 |
| Static torque M0, 60 K / 100 K (Nm) | 13.3 / 16 | 22.4 / 27 | 40 / 48 |
| Stall current I0, 60 K / 100 K (A) | 8.6 / 10.4 | 15.7 / 19 | 25 / 31 |
| Optimum power (kW) | 3.3 | 4.87 | 8.17 |
| Max torque (Nm) / max current (A) | 50 / 37 | 80 / 63 | 150 / 109 |
| kT (Nm/A) | 1.52 | 1.41 | 1.57 |
| kE (V per 1,000 rpm, phase-phase RMS) | 97 | 90 | 100 |
| Phase resistance at 20 °C (Ω) | 0.4 | 0.15 | 0.074 |
| Cyclic inductance (mH) | 6.0 | 3.0 | 1.9 |
| Electrical time constant (ms) | 15 | 20 | 26 |
| Mechanical time constant (ms) | 1.41 | 1.80 | 1.4 |
| Thermal time constant (min) | 50 | 60 | 70 |
| Rotor inertia without / with brake (×10^-4 kg·m²) | 27.3 / 35.9 | 79.9 / 92.3 | 156 / 169 |
| Mass without / with brake (kg) | 14 / 16.5 | 21 / 24 | 39.1 / 41.5 |

**Datasheet-type numbers — cobot joint motors**

- UR e-Series motors run from a 48 V DC bus; the UR5e's motors are best matched by Kollmorgen TBM2G frameless motors: Size 1 joints ≈ TBM2G-05008x (rotor inertia 0.79×10^-5 kg·m², motor constant 0.06632 Nm/√W ±10 %, continuous torque 0.27 Nm, catalogue Kt options 0.0266–0.054 Nm/A) and Size 3 joints ≈ TBM2G-06826x (inertia 5.18×10^-5 kg·m², motor constant 0.27426 Nm/√W, continuous torque 1.54 Nm, Kt options 0.0835–0.2947 Nm/A ±10 %). The authors stress this is a best-fit guess, not a disclosed part number. [research paper — quoting the maker catalogue] — [Clochiatti 2024, §5](https://doi.org/10.1017/S0263574724000833)
- Identified UR5e values: Kt = 0.1091 / 0.1071 / 0.1022 Nm/A (joints 1–3, Size 3) and 0.0793 / 0.0744 / 0.0769 Nm/A (joints 4–6, Size 1); motor inertia 4.6–8.0×10^-5 kg·m² (Size 3) and ≈ 1.2×10^-5 kg·m² (Size 1). [research paper] — [Clochiatti 2024, Tables IV, VI](https://doi.org/10.1017/S0263574724000833)
- Other identifications: UR5 Kt = 0.135–0.136 Nm/A (joints 1–3) and 0.087–0.096 Nm/A (joints 4–6); UR3 0.125 / 0.093 / 0.045 Nm/A. UR10e joint-side drive gains K = 10.0 / 10.70 / 8.46 / 9.0 / 9.48 / 10.12 N·m/A (joints 1–6; this is Kt × gear ratio). [research paper] — [Raviola et al. 2021](https://www.mdpi.com/2218-6581/10/3/83); [Mamedov & Mikhel, "Practical Aspects of Model-Based Collision Detection", Frontiers in Robotics and AI 7:571574, 2020, Table 2](https://doi.org/10.3389/frobt.2020.571574)

### Inferences
- Derived cobot copper loss: `P_Cu = τm²/km²` with τm = τ_joint/(N·η). UR Size 3 joint at 150 Nm: τm ≈ 1.5 Nm (gear loss ignored) → P_Cu ≈ 1.5²/0.274² ≈ 30 W; Size 1 at 28 Nm → 0.28²/0.0663² ≈ 18 W; at one-third torque the loss is one-ninth. Equivalent DC-model resistance R = (kt/km)² ≈ 0.15 Ω for Size 3 (kt = 0.106).
- Derived UR10e motor-side Kt ≈ 0.085–0.107 Nm/A (joint-side K divided by 100); Size 4 motor type and Km are not published — estimate by scaling the Size 3 values with torque.
- Derived heavy-motor copper loss (1FK7101 at stall I0 = 19 A): 3·R·I² = 3·0.15·19² ≈ 162 W with 20 °C resistance; with resistance at 140 °C (×1.47) ≈ 238 W. Estimated total thermal resistance ≈ 100 K / 238 W ≈ 0.42 K/W and thermal capacitance ≈ Tth/Rth ≈ 3,600 s / 0.42 ≈ 8.6 kJ/K (estimate; ignores iron loss and flange conduction).
- Two-node simulation model (standard lumped form consistent with the maxon and Hao et al. descriptions): `C_w·dT_w/dt = P_Cu(T_w) − (T_w − T_h)/Rth1`; `C_h·dT_h/dt = (T_w − T_h)/Rth1 + P_iron+friction − (T_h − T_amb)/Rth2`; `P_Cu = 3·R_ph,20·[1 + 0.0039·(T_w − 20)]·I_rms²`. Insulation life consumption per step: `Δlife = Δt / L_ref · 2^((T_w − T_ref)/10)`.
- The ABB MU table shows the voltage/iron-loss speed limit directly: MU 200 delivers 7 Nm at standstill but only 1.0 Nm at 5,000 rpm.

### Gaps
- Kollmorgen KBM/TBM/TBM2G catalogue tables (R, L, Rth, pole count) could not be opened (HTTP 403); a search snippet mentioned thermal resistances of 2.72–3.55 °C/W for older TBM frames but this was not verified and is not used.
- Yaskawa Sigma-7 (SGM7G) and FANUC αi motor tables were not opened. ABB does not publish R, L or thermal constants for its robot motors, and the specific motors on IRB 6700 axes are not identified in the documents read (the MU table is ABB's external-axis motor family, used here as a same-maker proxy — ASSUMPTION).
- No maker formula for iron (core) loss vs speed was found; maxon and the Robotica paper both fold it into a speed-dependent friction term / the kt/kb ≈ 0.89 ratio.
- The original Montsinger/Arrhenius paper was not opened; the 10 °C rule is cited from DOE and Wikipedia summaries.

---

## 6. Servo drive and supply voltage

### Takeaway
DC bus ≈ 1.35 × line-to-line AC (540 V from 400 V, 648 V from 480 V). Drives trip on bus over-voltage at about 410 V (200 V class) / 820 V (400 V class) and on under-voltage at about 120 V / 240 V; braking choppers switch on slightly below the trip level. Available speed scales with bus voltage. Semiconductor-grade sag immunity is 50 % for 0.2 s, 70 % for 0.5 s, 80 % for 1 s. Phase unbalance above 1 % requires derating and adds heat as 2·(unbalance %)² percent.

### Cited Findings
- Three-phase bridge rectifier, no-load average output: `V_dc = 3·√3·V_peak,phase/π`, equivalently `≈ 2.34·V_LN(rms)`; controlled bridge `V_dc = 3·V_LL,peak·cos α/π`. [textbook/third party] — [Wikipedia, "Rectifier"](https://en.wikipedia.org/wiki/Rectifier)
- Over-voltage alarm (Yaskawa Σ-V SERVOPACK, alarm A.400, detected in the main-circuit DC section): 100 VAC models above 145 V AC supply; 200 VAC models above 290 V AC; 400 VAC models above 580 V AC; with DC power input, above 410 V DC (200 V class) and 820 V DC (400 V class). Listed causes include decelerating with high supply voltage (230–270 V on 200 V class, 480–560 V on 400 V class), external regenerative resistance too high, and load inertia ratio too high. [maker catalogue] — [Yaskawa Σ-V user manual, troubleshooting p.342 (ManualsLib copy)](https://www.manualslib.com/manual/1290268/Yaskawa-Sgmjv.html?page=342)
- Under-voltage alarm (A.410): supply 49 V or less (100 VAC), 120 V or less (200 VAC), 240 V or less (400 VAC); causes: voltage dropped during operation, instantaneous power interruption, blown fuse. [maker catalogue] — [Yaskawa Σ-V user manual p.343 (ManualsLib copy)](https://www.manualslib.com/manual/1290268/Yaskawa-Sgmjv.html?page=343)
- Schneider ATV340, 480 V models: braking (over-braking) threshold 780 V DC, over-braking trip 820 V DC, mains over-voltage trip 760 V DC on the DC bus. [maker catalogue] — [Schneider Electric FAQ FA365007](https://www.se.com/us/en/faqs/FA365007)
- ABB robot motors: "The minimum suitable DC bus voltage affects the available torque at high speed"; minimum suitable bus voltage in the robot controller 280 / 453 V DC (low- / high-voltage DC link). The IRC5 cabinet contains a "brake resistor bleeder" cooled by its own fan channel. [maker catalogue] — [ABB-MU §2.1.3–2.1.4](https://search.abb.com/library/Download.aspx?DocumentID=3HAC040147-001&LanguageCode=en&Action=Launch); [ABB-IRC5-PS](https://search.abb.com/library/Download.aspx?DocumentID=3HAC047400-001&LanguageCode=en&Action=Launch)
- ABB IRC5 mains: 200–600 V 3-phase, voltage tolerance +10 % / −15 %, frequency 48.5–61.8 Hz. [maker catalogue] — [ABB-IRC5-PS, power supply table](https://search.abb.com/library/Download.aspx?DocumentID=3HAC047400-001&LanguageCode=en&Action=Launch)
- Voltage-limited operation (Siemens): torque–speed curves are bounded by a "voltage limiting characteristic"; for a converter output voltage other than the catalogued 380 / 425 / 460 V the limit curve is shifted along the speed axis for the new voltage, and this is only possible if the new voltage exceeds the induced voltage `UiN = kE·nN/1000`. Maximum converter speed is also limited by withstand voltage. [maker catalogue] — [1FK7 manual §4.2, §4.4](https://cache.industry.siemens.com/dl/files/106/28683106/att_110828/v1/PFK7S_1206_en.pdf)
- Voltage sag definition: RMS voltage between 10 % and 90 % of nominal for 0.5 cycle to 1 minute (IEEE 1159); under-voltage = below 90 % for more than 1 minute; over-voltage = above 110 % for more than 1 minute; swell = 10–80 % above nominal for 0.5 cycle to 1 minute. [textbook/third party] — [Wikipedia, "Voltage sag"](https://en.wikipedia.org/wiki/Voltage_sag); [Wikipedia, "Electric power quality"](https://en.wikipedia.org/wiki/Electric_power_quality)
- SEMI F47 required ride-through: sag to 50 % of nominal for 50–200 ms; 70 % for 200–500 ms; 80 % for 0.5–1.0 s. Recommended (not required): 0 % for 1 cycle, 80 % for 10 s, 90 % continuous. A typical customer sees on average about 12 utility sags per year; typical sag duration 3–10 cycles (50–167 ms). [standard — SEMI F47 as summarised by a utility] — [PG&E Power Quality Bulletin No. 3, July 2018](https://PGE.com/assets/pge/docs/contact-us/report-an-issue/Power_Quality_Bulletin_Issue3.pdf)
- Phase unbalance: `% unbalance = 100 × (max deviation of a line voltage from the average) / average` (NEMA definition; example 462/463/455 V → 1.1 %). Keep ≤ 1 %; above 1 % the motor must be derated per NEMA MG-1 Figure 20-2. Current unbalance is 6–10× the voltage unbalance (27.7 % measured at 2.5 % voltage unbalance on a 100 hp motor). Extra heating: `Total temperature rise = balanced rise × (1 + 2·(% unbalance)²/100)` (80 °C rise → +6.4 °C at 2 % unbalance). Efficiency example (100 hp, full load): 94.4 % nominal, 94.4 % at 1 %, 93.0 % at 2.5 % unbalance. 120 Hz vibration is a symptom. [standard — NEMA MG-1 as summarised by a government body] — [US DOE Motor Systems Tip Sheet #7](https://www.energy.gov/sites/prod/files/2014/04/f15/eliminate_voltage_unbalanced_motor_systemts7.pdf)
- Cobot supply: UR joints are fed from a 48 V DC bus; the UR controller raises faults for "Robot voltage above threshold" / "below threshold" (C50A52 / C50A51), "Powersupply voltage too high / too low" (C50A6 / C50A5) and "Voltage failed to reach acceptable level" (C50A103). [research paper] and [maker catalogue] — [Clochiatti 2024 §5](https://doi.org/10.1017/S0263574724000833); [UR-UM / error codes](https://www.universal-robots.com/download/)

### Inferences
- Derived: `V_dc = (3·√2/π)·V_LL ≈ 1.35·V_LL` (substituting V_LL = √3·V_LN into the Wikipedia formula); peak (lightly loaded, capacitor-charged) `≈ √2·V_LL`. 200 V → 270 V DC; 230 V → 311 V; 400 V → 540 V (peak 566 V); 480 V → 648 V (peak 679 V). ABB's "280 / 453 V DC minimum" is therefore ≈ 0.84 × the nominal 540 V bus of a 400 V supply, consistent with its −15 % mains tolerance.
- Derived voltage-limited speed: no-load ceiling `n_max ≈ 1000·U_mot/kE` (rpm) and, under load, `U_required ≈ sqrt((kE·n/1000 + √3·R·I)² + (√3·ω_e·L·I)²)` (phase-to-phase RMS) must stay ≤ `U_mot,max ≈ V_dc/√2`. Example 1FK7101 (kE = 90 V/1000 rpm): U_mot = 425 V → ≈ 4,700 rpm ceiling; a 15 % sag → ≈ 4,000 rpm; speed headroom scales linearly with bus voltage, so torque at rated speed disappears first.
- Regeneration model: when joint mechanical power is negative, energy flows to the bus capacitor (`ΔV_dc from ½·C·(V2² − V1²) = E_regen·η`) until the chopper threshold (≈ 780 V on a 480 V-class drive) switches in the bleeder resistor; if the resistor is undersized, saturated or absent the bus reaches the trip level (≈ 820 V) and the drive faults. High mains voltage (+10 %) leaves less headroom: 528 V AC → 713 V DC nominal vs a 780 V chopper threshold.
- Unbalance model: apply the DOE formula to the winding temperature rise and then the 10 °C rule to insulation life; e.g. 3 % unbalance → +18 % temperature rise.

### Gaps
- IEC 60204-1 clause 4.3 (commonly cited as 0.9–1.1 × nominal voltage, ±1 % frequency continuous), EN 50160 (commonly cited as ±10 % for 95 % of 10-minute means in a week, unbalance ≤ 2 %) and the ITIC/CBEMA curve points were **not** verified against any source opened in this session — the figures in this bullet are from memory and must be checked against the standards before use.
- The NEMA MG-1 Figure 20-2 derating factors themselves (the curve) were not found in an openable source; only the requirement to derate above 1 % and the heating formula are sourced.
- No maker statement was found quantifying insulation stress from DC-bus over-voltage; only trip thresholds and "withstand voltage" speed limits are documented.
- KUKA KR C4/C5, FANUC R-30iB and ABB drive-unit trip thresholds were not found; Yaskawa and Schneider values are used as representative. A dedicated servo-drive manual for regeneration-resistor turn-on levels (Yaskawa/Kollmorgen) was not opened.

---

## 7. Friction in robot joints

### Takeaway
Coulomb + viscous friction (optionally with a Stribeck term) identified at the joint is the dominant loss in geared joints; published UR and industrial-robot values exist. Friction falls 10–30 % (viscous term, cobot, +10–15 °C) and up to 60–70 % (industrial robot, cold to hot); load raises the Coulomb term.

### Cited Findings
- Model used for UR10e identification: linear-in-parameters Coulomb + viscous + offset, `τ_f = f_c·sign(q̇) + f_v·q̇ + f_o`; a Stribeck-type nonlinear model can be fitted afterwards if needed. Identified UR10e joint-side values:

| Joint | Drive gain K (N·m/A) | Viscous f_v (N·m·s/rad) | Coulomb f_c (N·m) | Offset f_o (N·m) |
|---|---|---|---|---|
| 1 (base, Size 4) | 10.0 | 21.25 | 12.54 | 0.20 |
| 2 (shoulder, Size 4) | 10.70 | 20.22 | 13.27 | −0.75 |
| 3 (elbow, Size 3) | 8.46 | 10.38 | 4.99 | 0.20 |
| 4 (wrist 1, Size 2) | 9.0 | 3.58 | 2.0 | 0.05 |
| 5 (wrist 2, Size 2) | 9.48 | 2.49 | 2.69 | −0.01 |
| 6 (wrist 3, Size 2) | 10.12 | 3.03 | 2.30 | 0.04 |

  Validation RMS torque error [2.81, 4.16, 1.90, 0.70, 0.65, 0.46] N·m. [research paper] — [Mamedov & Mikhel, Frontiers in Robotics and AI 7:571574, 2020, Table 2](https://doi.org/10.3389/frobt.2020.571574)
- UR5e model with power-flow-dependent Coulomb term, expressed at the motor side: `τ_fric = k_v·θ̇_m + tanh(θ̇_m/ε)·T_c*`, ε = 10^-3, with T_c* = T_c^dir when power flows motor → load (θ̇·τ > 0) and T_c^rev when reversed. Identified (motor side): k_v = 0.475 / 1.073 / 0.382 ×10^-3 N·m·s/rad and T_c^dir = 0.0938 / 0.0973 / 0.0750 N·m, T_c^rev = 0.071 / 0.113 / 0.083 N·m for joints 1–3; k_v = 0.295 / 0.114 / 0.188 ×10^-3 and T_c^dir = 0.0206 / 0.0201 / 0.0276 N·m, T_c^rev = 0.008 / 0.001 / 0.005 N·m for joints 4–6. "Friction forces are mainly due to the harmonic drive." [research paper] — [Clochiatti 2024, Eqs. 11–15, Table VI](https://doi.org/10.1017/S0263574724000833)
- Temperature effect on cobots: after ≈ 30 min warm-up (joint temperatures from 22–26 °C to 33–40 °C) the viscous coefficients fell on average ≈ 20 % (UR3) and ≈ 17 % (UR5), up to 31 % on one joint; per joint UR5: −8.8 / −21.0 / −13.6 / −23.5 / −21.1 / −15.5 %. Friction model there: `f_c·tanh(q̇/0.001) + f_v·q̇`. [research paper] — [Raviola et al., Robotics 10(3):83, 2021](https://www.mdpi.com/2218-6581/10/3/83)
- Temperature effect on an industrial robot: polynomial friction `τ_f = k1·sign(θ̇) + k2·θ̇ + k3·θ̇²·sign(θ̇) + k4·θ̇³`, scaled by temperature as `τ_f = τ_0·[1 + α·(T − T0)]`; "the friction torque at the cold state can be 70 % higher than the final value"; steady state after 1–2 h; warm-up of 30–50 min recommended before identification. [research paper] — [Hao et al., Robotics 10(1):49, 2021](https://www.mdpi.com/2218-6581/10/1/49)
- Load and temperature in the friction curve: a static friction model extended with load torque and temperature terms, validated on joint 2 of an ABB IRB 6620, reduced the average error by a factor of 6 versus a speed-only model. A separate study on a 7-DOF robot reports that load torque raises Coulomb friction linearly and velocity and temperature affect viscous friction strongly and non-linearly. [research paper] — [Bittencourt, Wernholt, Sander-Tavallaey, Brogårdh, "An extended friction model to capture load and temperature effects in robot joints", IEEE/RSJ IROS 2010](https://doi.org/10.1109/iros.2010.5650358); [Gao, Yuan, Qian, Industrial Robot 46(5), 2019](https://doi.org/10.1108/ir-12-2018-0254)
- Maker data consistent with the above: strain-wave efficiency and no-load torque vs temperature (section 1) and RV no-load torque vs case temperature (section 2). [maker catalogue] — [HD-CSG/CSF pp.45–47](https://www.harmonicdrive.net/_hd/content/documents/CSG-CSF_Component.pdf); [RV-N pp.34–35](https://admin.lubielectronics.com/media/klab3b4j/rv-n-series_en_cat140829__rev_008_.pdf)

### Inferences
- Converting the UR5e motor-side values to the joint side (torque × 100, viscous coefficient × 100²): Size 3 joints ≈ 7.5–9.7 N·m Coulomb and ≈ 3.8–10.7 N·m·s/rad viscous; Size 1 joints ≈ 2.0–2.8 N·m and ≈ 1.1–3.0 N·m·s/rad. These sit sensibly below the UR10e Size 4 values (≈ 12.5–13.3 N·m, ≈ 20–21 N·m·s/rad).
- Sanity check against the gear catalogue: UR10e base at 1 rad/s → friction ≈ 12.5 + 21 ≈ 34 N·m, about 10 % of the 330 N·m joint limit — the same order as the catalogue's 75–85 % strain-wave efficiency near rated load and much lower efficiency at light load.
- A Stribeck form suitable for simulation (generic textbook form; the Bittencourt coefficients were not accessible): `τ_f = [F_c + (F_s − F_c)·exp(−|q̇/q̇_s|^δ)]·sign(q̇) + F_v·q̇`, with F_c, F_v from the tables above, F_s initialised from the gear starting torque (strain-wave starting torque × ratio, e.g. size 32: 0.15–0.17 N·m at the input ≈ 15–17 N·m at the output as a maximum) and temperature scaling `F_v(T) = F_v,ref·[1 + α·(T − T_ref)]` with α ≈ −1.3 to −2 %/°C for cobots (derived: −17…−20 % over ≈ 11–14 °C).
- For heavy robots no identified Coulomb/viscous numbers were found in open sources; use the RV no-load-torque charts (offset + slope vs speed, strong temperature dependence) plus (1 − η) × load torque.

### Gaps
- No open paper with identified friction parameters for ABB IRB 6700 / KUKA KR 210 / FANUC R-2000 joints was found. The Bittencourt papers (ABB IRB 6620, the closest class) are closed access; their parameter values and the explicit extended-model equation were not read.
- Numerical Coulomb values in Raviola et al. are only in a figure. UR10e temperature-dependent friction was not found specifically (UR3/UR5 data used as proxy).

---

## 8. Brakes

### Takeaway
Servo holding brakes are parking brakes: makers allow roughly 2,000 emergency stops (from 3,000 rpm with external inertia ≤ 3× rotor inertia) and a maximum energy per stop; millions of standstill switching cycles are fine. Robot makers say holding brakes wear in normal operation and must be tested, and that emergency stops shorten gearbox life.

### Cited Findings
- Siemens 1FK7 holding brake: "not a working brake"; "Restricted Emergency Stop operation is permissible. Up to 2000 braking operations can be executed with 300 % rotor moment of inertia as external moment of inertia from a speed of 3000 RPM without the brake being subject to an inadmissible amount of wear"; the highest switching energy per emergency braking must not be exceeded; 24 V DC ±10 %. Data: 1FK7083 / 7100 brake — holding torque 22 Nm (at 120 °C), 0.9 A, opening 200 ms, closing 60 ms, highest switched energy 1,400 J; 1FK7101 / 7103 / 7105 — 41 Nm, 1.0 A, 300 ms / 70 ms, 3,000 J; 1FK706x — 13 Nm, 400 J. [maker catalogue] — [1FK7 manual §6.3.1, Table 6-14](https://cache.industry.siemens.com/dl/files/106/28683106/att_110828/v1/PFK7S_1206_en.pdf)
- Beckhoff AM8100: holding brake is only conditionally usable as a service brake (emergency stop or power failure); maximum 2,000 emergency stops from at most 3,000 rpm with load inertia ≤ 3× motor inertia; rated for more than 10,000,000 switching cycles; opens at 24 V DC +6 % / −10 %. [maker catalogue] — [Beckhoff Information System, AM8100 "Holding brake"](https://infosys.beckhoff.com/content/1033/am8100/1333496971.html)
- ABB motor-unit brakes: minimum / maximum brake torque 7.3 / 17 Nm (MU 200), 11.8 / 25 Nm (MU 250), 15 / 30 Nm (MU 300), 24 / 60 Nm (MU 400); 24 V DC ±10 %; brake power < 22 W, < 28 W, < 28 W, < 34 W; brakes are "on" when not energised; the stated maximum load inertia at nominal speed (0.035–0.036 kg·m²) "represents the maximum brake energy that the brake is tested for". [maker catalogue] — [ABB-MU §2.1.3 brake data](https://search.abb.com/library/Download.aspx?DocumentID=3HAC040147-001&LanguageCode=en&Action=Launch)
- ABB IRB 6700: "During operation, the holding brake of each axis normally wears down. A test can be performed to determine whether the brake can still perform its function" (run each axis to the maximum static-load position and check that it holds with motors off). Emergency stops reduce gearbox life; use stop category 1 when the risk assessment allows. Brake supply in the customer harness: 50 V DC, 1 A rms conductors. [maker catalogue] — [ABB-6700-PM §1.6.3](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044266-001&LanguageCode=en&Action=Launch); [ABB-6700-PS §1.2](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044265-001&LanguageCode=en&Action=Launch)
- Gear-side limit on emergency stops: strain-wave `N = 10^4 / (2·(n/60)·t)` events at momentary-peak torque; RV `Cem = 775·(TS2/Tem)^(10/3) / (Z4·Nem/60·tem)`. [maker catalogue] — [HD-CSG/CSF p.13](https://www.harmonicdrive.net/_hd/content/documents/CSG-CSF_Component.pdf); [RV-N p.29](https://admin.lubielectronics.com/media/klab3b4j/rv-n-series_en_cat140829__rev_008_.pdf)
- UR: "Each joint brake has a friction clutch that enables movement during high forced torque"; brakes engage on power-off and emergency stop and should be tested periodically. [maker catalogue] — [UR-UM](https://www.universal-robots.com/download/)

### Inferences
- Brake-wear state for simulation (derived from the maker limits): each dynamic stop consumes `E_stop / (2000 · E_ref)` of brake life, with `E_stop = ½·J_total,motor-side·ω_m²` and E_ref the energy of the reference stop (3,000 rpm, 4× rotor inertia in total); stops whose energy exceeds the "highest switched energy" (1,400 J or 3,000 J for the Siemens brakes) should flag overload. Reference-stop energy check for 1FK7101: ½·(4·79.9×10^-4)·(314 rad/s)² ≈ 1,580 J, under the 3,000 J limit.
- Brake holding torque is sized near the motor's static torque (ABB: Tbrake,min 24 Nm vs T0 26 Nm on MU 400; Siemens: 41 Nm vs M0 48 Nm on 1FK7105), so a brake alone cannot arrest peak-torque loads; a category 0 stop relies on brake friction work plus gear friction.
- Category 1 stops (motors decelerate, then brakes close at standstill) consume no brake wear and no gearbox shock cycles in this model; category 0 stops consume both.

### Gaps
- No KUKA, FANUC or UR document with an allowed number of emergency stops was found; the 2,000-stop figure is from servo-motor makers (Siemens, Beckhoff), not robot makers.
- UR joint brake type (pin/solenoid), holding torque and wear limits are not published in the manual pages read.
- ABB's brake-test acceptance threshold and ABB stopping-distance document (3HAC048645-001) were not analysed here.

---

## 9. Encoders and accuracy (resolution, joint error to TCP error, thermal expansion, stiffness, drift)

### Takeaway
Tool-tip error is joint angle error times lever arm: 1 arcmin at 1 m is 0.29 mm. Published gear accuracy/lost motion is about 1 arcmin per joint; thermal growth is 23 µm per metre per kelvin for aluminium and about 11 µm for cast iron; measured warm-up drift on industrial robots is about 0.15–0.2 mm at the TCP over 2.5 h.

### Cited Findings
- Robot-level repeatability: UR10e pose repeatability ±0.05 mm per ISO 9283 (reach 1,300 mm). [maker catalogue] — [UR-UM technical specification](https://www.universal-robots.com/download/)
- Gear angular errors: strain-wave positional accuracy ≤ 1 arcmin (sizes 20+; 1.5 arcmin sizes 14–17), hysteresis loss 1 arcmin, Oldham backlash 7–10 arcsec; RV-N backlash ≤ 1 arcmin, lost motion ≤ 1 arcmin, angular transmission error ≤ 50 arcsec. [maker catalogue] — [HD-CSG/CSF Tables 042-1…042-3](https://www.harmonicdrive.net/_hd/content/documents/CSG-CSF_Component.pdf); [RV-N p.9](https://admin.lubielectronics.com/media/klab3b4j/rv-n-series_en_cat140829__rev_008_.pdf)
- Elastic deflection under load: strain-wave piecewise K1/K2/K3 model (section 1); RV torsional rigidity 948–2,600 Nm/arcmin and moment rigidity 5,200–9,000 Nm/arcmin for RV-380N…700N (section 2). [maker catalogue] — same sources as above.
- Linear thermal expansion coefficients (10^-6 per K): aluminium 23 (alloys 21–24); grey cast iron 10.8 (cast iron 10.4–11); steel 10.8–12.5; austenitic stainless 304: 17.3. Length change is proportional to length and temperature change (`ΔL = α·L0·ΔT`). [textbook/third party] — [Engineering ToolBox, "Linear thermal expansion coefficients"](https://www.engineeringtoolbox.com/linear-expansion-coefficients-d_95.html)
- Drift (ISO 9283: a shift of position over time) measured on an ABB IRB 1200-5/0.9 (maker repeatability 0.025 mm at steady temperature): cold-vs-warm TCP difference in Z of 210 µm (target 1, maximum speed), 168 µm (target 1, 300 mm/s) and 205 µm (ISO-cube vertex target, 300 mm/s); about 150 min to fully stabilise; a temperature-based compensation removed up to 89.9 % of the drift, leaving ≈ 17–31 µm. [research paper] — [Vocetka et al., "Influence of Drift on Robot Repeatability and Its Compensation", Applied Sciences 11(22):10813, 2021](https://www.mdpi.com/2076-3417/11/22/10813)
- ABB IRB 4600 with absolute-accuracy option, laser tracker, 6.5 h run: geometric calibration improved unidirectional mean accuracy from 1.39 to 0.06 mm in a stable thermal state; thermo-geometric calibration reduced positioning scatter from a maximum of 0.15 mm to 0.05 mm; backlash compensation improved bidirectional mean accuracy from 1.53 to 0.07 mm. [research paper] — [Le Reun, Subrin, Dubois, Garnier, "Thermal drift and backlash issues for industrial robots positioning performance", Robotica 40(9), 2022](https://www.cambridge.org/core/journals/robotica/article/thermal-drift-and-backlash-issues-for-industrial-robots-positioning-performance/CA61F6B8E9BF7D56437FA386F9BBC9F0)
- ABB: resolver/encoder calibration changes and foundation flatness influence absolute accuracy; "disturbances from other machinery will affect the robot and the tool accuracy". [maker catalogue] — [ABB-6700-PS §1.3–1.4](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044265-001&LanguageCode=en&Action=Launch)

### Inferences
- Geometry (derived): `δx ≈ r·δθ`; 1 arcmin = 2.909×10^-4 rad = 0.29 mm at r = 1 m, 0.38 mm at 1.3 m (UR10e reach), 0.77 mm at 2.65 m (IRB 6700-235 reach). In general `δx_TCP = J(q)·δq` with the robot Jacobian; independent joint errors add in root-sum-square.
- Thermal growth (derived): aluminium link 23 µm per metre per K (a 0.6 m UR10e tube warming 15 K grows ≈ 0.21 mm); cast-iron link ≈ 11 µm per metre per K (a 1.1 m arm warming 15 K grows ≈ 0.18 mm) — the same magnitude as the measured 0.15–0.21 mm drifts above, which supports modelling drift as link expansion driven by the motor/gear thermal nodes with a 1–2.5 h time constant.
- A UR10e's ±0.05 mm repeatability at 1.3 m corresponds to ≈ ±8 arcsec of combined joint non-repeatability, far better than the gear's 1 arcmin accuracy figure: gear transmission error is largely repeatable (it affects absolute accuracy and path ripple, not repeatability), while hysteresis/lost motion appears only on direction reversal. Encoder quantisation needed (derived): 8 arcsec ≈ 1 part in 162,000 of a revolution, i.e. ≥ 18 bits at the joint side, or ≥ 11–12 bits at the motor side with a 100:1 gear.

### Gaps
- No encoder resolution/accuracy datasheet was opened (UR does not publish its joint encoder specifications; ABB arms use resolvers; Yaskawa/FANUC 20–24-bit serial encoder figures were not verified in this session). Encoder numbers above are derived requirements, not published values.
- ISO 9283 itself (paywalled) was not read. IRB 6700 pose-repeatability/accuracy figures exist in the ABB product specification (values around 0.05–0.06 mm appear in the performance table) but the table columns could not be unambiguously matched to variants from the text extraction, so they are not quoted.
- No published drift test for a UR10e or an IRB 6700-class robot was read in full; IRB 1200 and IRB 4600 results are used as proxies.

---

## 10. Cables

### Takeaway
Robot-maker harness life is given in operating hours (ABB: 40,000 h normal, 20,000 h extreme usage); cable-maker torsion data are given in cycles (igus CFROBOT: guaranteed 5 million torsion cycles at ±180 °/m; tested beyond 22 million).

### Cited Findings
- ABB IRB 6700 cable harness expected life: 40,000 h for normal usage (most material-handling applications); 20,000 h for extreme usage (press tending, very severe palletizing, major use of axis-1 movement); severe chemical or thermal environments shorten it. [maker catalogue] — [ABB-6700-PM §3.2.3](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044266-001&LanguageCode=en&Action=Launch)
- igus chainflex: UL-verified 4-year (48-month) guarantee; cables tested for up to 10 million double strokes in e-chains; all batches tested; results feed an online service-life calculator. [maker catalogue] — [igus, chainflex guarantee page](https://www.igus.com/info/unharnessed-cables-chainflex-guarantee)
- igus robot cables: torsion rating stated as ±180° per metre of cable length (headline claim "up to ±360° per metre"); guarantee up to 4 years. [maker catalogue] — [igus, robot cables page](https://www.igus.com/chainflex/robot-cable)
- igus test report 3486: CFROBOT8.045 bus cable, torsion ±180 °/m, 4.0 m length, ≈ 25 °C, "3-chain torsion" rig: 22,010,222 effectively tested cycles, cable still electrically OK when the test was stopped. [maker catalogue — test report] — [igus Test No. 3486](https://www.igus.ca/contentData/wpck/pdf/global/3486_CFROBOT8.045_LD.pdf)
- (From search-result snippets only, documents not opened:) the CFROBOT8 datasheet lists guarantee tiers of 5 / 7.5 / 10 million torsion cycles with allowed torsion ±180 / ±120 / ±60 °/m at −15…+60 °C; other igus reports list 27.5 million cycles (CFROBOT5 fibre), 12.75 million (CFROBOT7 motor cable) and a shield rupture at ≈ 5.5 million cycles (CFROBOT8.060 Profinet). [maker catalogue] — [CFROBOT8 datasheet (Mouser copy)](https://www.mouser.com/datasheet/2/1505/EU_Data_sheet_chainflex_CFROBOT8-3317322.pdf); [igus robot-cable tests](https://igus.co.uk/info/robotcable-tests)

### Inferences
- Cable wear counter for simulation (derived): count torsion cycles per joint as accumulated |Δθ| reversals; damage per cycle scaled by (twist rate / 180 °/m) against 5 million guaranteed cycles, with the tiered data suggesting cycles-to-failure rises about 2× when twist rate drops from ±180 to ±60 °/m. For the heavy arm use ABB's hours-based figure with a 2× penalty for "extreme usage".
- At two torsion cycles per 10 s work cycle, 5 million cycles is ≈ 7,000 h of running; ABB's 40,000 h therefore implies dress-pack twist rates well below ±180 °/m or far fewer full reversals per cycle.

### Gaps
- No UR statement on internal joint-cable flex life was found. No S-N (twist amplitude vs cycles) curve is published; only tiers and single test points.
- The CFROBOT8 datasheet could not be opened (timeout); tier values rest on a search snippet.

---

## 11. Grease and oil (life vs temperature, viscosity vs temperature)

### Takeaway
Maker data support "grease life halves about every 15 °C" for strain-wave grease, a nominal 20,000 h RV grease interval that shortens above 40 °C case temperature, and a strong cold-viscosity penalty: running torque roughly doubles per 10–13 °C of cooling below room temperature.

### Cited Findings
- Strain-wave grease life vs temperature and the overload correction `LGT = LGTn·(Tr/Tav)^3`: see section 1 (SK-1A ≈ 2.3×10^9 input revolutions at 20 °C → ≈ 1.4×10^8 at 80 °C). [maker catalogue] — [HD-CSG/CSF p.49](https://www.harmonicdrive.net/_hd/content/documents/CSG-CSF_Component.pdf)
- RV grease: standard replacement 20,000 h; check degradation earlier if the reducer surface runs above 40 °C; surface limit 60 °C. [maker catalogue] — [RV-N p.22](https://admin.lubielectronics.com/media/klab3b4j/rv-n-series_en_cat140829__rev_008_.pdf)
- Cold lubricant: RV-380N no-load torque ≈ 1,200 Nm at +10 °C, ≈ 2,100 Nm at 0 °C, ≈ 3,600 Nm at −10 °C (2,000 rpm input); strain-wave efficiency at 2,000 rpm falls from ≈ 81 % at 40 °C to ≈ 45 % at −10 °C. [maker catalogue] — [RV-N p.35](https://admin.lubielectronics.com/media/klab3b4j/rv-n-series_en_cat140829__rev_008_.pdf); [HD-CSG/CSF p.47](https://www.harmonicdrive.net/_hd/content/documents/CSG-CSF_Component.pdf)
- Robot-maker guidance: ABB recommends a warm-up below 10 °C ambient because of "temperature dependent oil and grease viscosity", and allows motion supervision to be switched off until working temperature is reached. [maker catalogue] — [ABB-6700-PM §2.2.2, §2.8](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044266-001&LanguageCode=en&Action=Launch)
- Lubricant condition enters bearing life through the viscosity ratio κ = ν/ν1 and contamination factor e_C (section 4). [maker catalogue] — [JTEKT bearing knowledge](https://www.jtekt.co.jp/products/bearing/en/support/bearing-knowledge/5-2000.html)
- Wear debris limits: 600 ppm / 1,000 ppm iron (section 3). [maker catalogue — maker's patent] — [US 8,435,149 B2](https://patents.google.com/patent/US8435149B2/en)

### Inferences
- Derived halving temperatures: SK-1A line → factor 16.4 over 60 °C → halving every ≈ 15 °C; 4B No.2 line → 4.5×10^9 at 40 °C to 1.7×10^8 at 110 °C → factor 26 over 70 °C → halving every ≈ 15 °C. Simulation form: `L_grease(T) = L_ref · 2^(−(T − T_ref)/15)`, consumed as `Σ(input revolutions / L_grease(T))` for strain-wave gears and `Σ(Δt / (20,000 h · 2^(−(T_case − 40)/15)))` for RV gears (the RV temperature scaling is an assumption carried over from the strain-wave graph; Nabtesco only says "replace earlier").
- Derived cold-torque scaling: RV no-load torque ×1.7 per −10 °C (doubling every ≈ 13 °C) in the −10…+10 °C range; strain-wave no-load torque ≈ ×4–6 between +40 and −10 °C (doubling every ≈ 20–25 °C). An exponential `T_noload(T) = T_ref·exp(−k·(T − T_ref))` with k ≈ 0.055 /°C (RV) and ≈ 0.03 /°C (strain-wave) reproduces the charts.

### Gaps
- The general bearing-grease rule from SKF/Schaeffler/NSK catalogues ("relubrication interval halves per 15 °C above 70 °C") could not be opened (pages returned empty) and is not cited; the 15 °C figure here is derived only from the Harmonic Drive graph.
- No viscosity–temperature (Walther/ASTM D341) data for the specific greases/oils (SK-1A, VIGOGREASE, ABB gearbox oils) was retrieved.

---

## 12. Energy (joint electrical power, regeneration, controller base load, published measurements)

### Takeaway
Joint electrical power is mechanical power plus copper loss plus gear/friction loss (already inside the motor torque if friction is modelled at the joint), with regeneration returned to the DC bus when negative. Makers publish: UR10e ≈ 350 W typical (615 W maximum average); IRB 6700 ≈ 2.6–3.4 kW in the ISO cube at maximum speed, 0.62–1.06 kW standing with brakes released, 0.15–0.17 kW with brakes engaged.

### Cited Findings
- Per-motor electrical power for a UR e-Series joint: `W_elec = τm²/km² + (kb/kt)·ω_m·τm` (first term copper loss, second term air-gap/mechanical power, kt/kb ≈ 0.89), with τm including motor+gear inertia torque and joint friction; energy = time integral; motors supplied from a 48 V DC bus. [research paper] — [Clochiatti 2024, Eqs. 21–23](https://doi.org/10.1017/S0263574724000833)
- Power balance `Pel = Pmech + PJ`, `PJ = R·I²`. [maker catalogue] — [maxon-KI p.42](https://www.maxongroup.com/medias/sys_master/root/8815460712478/DC-EC-Key-Information-14-EN-42-50.pdf)
- UR10e: "Power consumption (average) 615 W"; "Approx. 350 W using a typical program". [maker catalogue] — [UR-UM technical specification](https://www.universal-robots.com/download/)
- ABB IRB 6700 (IRC5): power consumption at maximum speed in the ISO cube 2.6–3.4 kW across the variants (150/3.20 … 300/2.70 and inverted versions); robot in calibration position with brakes engaged 0.15–0.17 kW; with brakes disengaged (motors holding against gravity) 0.62–1.06 kW. [maker catalogue] — [ABB-6700-PS §1.4.2](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044265-001&LanguageCode=en&Action=Launch)
- ABB IRC5 controller: "When a connected manipulator is in MOTORS OFF mode or MOTORS ON with the brakes engaged (stand still), the typical IRC5 power consumption is 200/250 W, customer I/O load excluded." [maker catalogue] — [ABB-IRC5-PS](https://search.abb.com/library/Download.aspx?DocumentID=3HAC047400-001&LanguageCode=en&Action=Launch)
- Brake coil power per axis: < 22–34 W (ABB MU 200–400), i.e. released brakes on six axes add roughly 130–200 W. [maker catalogue] — [ABB-MU brake data](https://search.abb.com/library/Download.aspx?DocumentID=3HAC040147-001&LanguageCode=en&Action=Launch)
- Nabtesco's sizing estimate of gear input power: `P_in (kW) = 2π·N·T / (60·0.70·10^3)`. [maker catalogue] — [RV-N p.8](https://admin.lubielectronics.com/media/klab3b4j/rv-n-series_en_cat140829__rev_008_.pdf)
- Regeneration hardware: IRC5 has a brake-resistor bleeder; Yaskawa lists insufficient regenerative resistance as an over-voltage cause; Schneider's chopper threshold is 780 V DC on 480 V-class drives. [maker catalogue] — [ABB-IRC5-PS](https://search.abb.com/library/Download.aspx?DocumentID=3HAC047400-001&LanguageCode=en&Action=Launch); [Yaskawa Σ-V p.342](https://www.manualslib.com/manual/1290268/Yaskawa-Sgmjv.html?page=342); [Schneider FA365007](https://www.se.com/us/en/faqs/FA365007)

### Inferences
- Cookbook energy model per joint (derived from the cited pieces): `P_joint,el = τm·ω_m·(kb/kt) + 3·R_ph(T_w)·I_rms²` with `I = τm/kt`, `τm = J_m·ω̇_m + [τ_joint + τ_gear-loss·sign(ω)]/N`; drive loss can be added as a few percent of throughput (no source found — estimate). Robot total: `P_robot = P_base + Σ_j max(P_j, −P_regen,limit) + P_brakes`; negative P_j first feeds other axes on the shared DC bus, then charges the bus capacitor, then burns in the bleeder (industrial controllers here do not return energy to the mains — assumption; no source read).
- Base loads to use: cobot controller + electronics ≈ 100–200 W (estimate, bracketed by the UR10e 350 W "typical program" figure; UR does not publish an idle value in the pages read); heavy-robot controller 200–250 W (ABB) plus ≈ 0.45–0.85 kW of holding power when standing with brakes released (difference between ABB's brakes-disengaged and brakes-engaged figures).
- Derived consistency check: ABB's 2.6–3.4 kW at maximum ISO-cube speed vs ≈ 0.7–1.0 kW standing implies roughly 2–2.5 kW of motion-related average power for a 150–300 kg payload arm.

### Gaps
- No peer-reviewed measured-energy study for IRB 6700 / KR 210 / R-2000 was opened (the search budget was exhausted); only ABB's own specification numbers are given. KUKA and FANUC controller base loads were not retrieved.
- UR control-box idle power and drive efficiency are not published in the pages read.
- Whether a given controller regenerates to the mains or only to a bleeder is model-specific and was not verified.

---

## 13. Compact cookbook table

### Takeaway
One row per simulated quantity; every formula traces back to the cited findings above. "Cobot" = UR10e-class joint with ASSUMED strain-wave size 32 / 25 / 17, ratio 100, 48 V bus. "Heavy" = IRB 6700-class joint with ASSUMED RV-380N…700N gear and a 3–8 kW 400 V-class servo motor.

### Cited Findings

| # | Quantity to compute | Formula | Inputs | Typical values — cobot joint | Typical values — heavy-robot joint | Source |
|---|---|---|---|---|---|---|
| 1 | Motor torque | `τm = J_m·ω̇_m + (τ_joint + τ_loss·sign ω)/N` | joint torque, ratio N, rotor+gear inertia | N = 100 (101 in one identification); J_m ≈ 1.2×10^-5 (Size 1) to 6–8×10^-5 kg·m² (Size 3) + gear 0.09–1.07×10^-4 | N ≈ 75–200; J ≈ 27–156×10^-4 kg·m² (1FK7), 7.5–49×10^-4 (ABB MU) | [Clochiatti 2024](https://doi.org/10.1017/S0263574724000833); [1FK7](https://cache.industry.siemens.com/dl/files/106/28683106/att_110828/v1/PFK7S_1206_en.pdf); [ABB-MU](https://search.abb.com/library/Download.aspx?DocumentID=3HAC040147-001&LanguageCode=en&Action=Launch) |
| 2 | Motor current | `I = τm / Kt` (Kt drops with temperature/tolerance: +5 % / −20 %) | τm, Kt | Kt ≈ 0.074–0.136 Nm/A; joint-side gain ≈ 8.5–10.7 N·m/A (UR10e) | Kt ≈ 0.76–1.17 Nm/A (ABB MU 200–400); 1.41–1.57 Nm/A (1FK7) | [Mamedov 2020](https://doi.org/10.3389/frobt.2020.571574); [Raviola 2021](https://www.mdpi.com/2218-6581/10/3/83); [ABB-MU](https://search.abb.com/library/Download.aspx?DocumentID=3HAC040147-001&LanguageCode=en&Action=Launch) |
| 3 | Motor voltage | `V = R·I + L·dI/dt + Ke·ω` (phase-phase RMS: `kE·n/1000` + drops) | I, ω, R, L, Ke | 48 V DC bus; R_eq ≈ (Kt/Km)² ≈ 0.15 Ω (Size 3, derived) | kE 90–100 V/1000 rpm; R_ph 0.074–0.4 Ω; L 1.9–6 mH | [Clochiatti 2024](https://doi.org/10.1017/S0263574724000833); [1FK7 §4.4](https://cache.industry.siemens.com/dl/files/106/28683106/att_110828/v1/PFK7S_1206_en.pdf) |
| 4 | Winding resistance vs temperature | `R(T) = R_ref·[1 + 0.0039·(T − T_ref)]` | winding temperature | +20 % at 75 °C vs 25 °C | +47 % at 140 °C vs 20 °C (derived) | [maxon-KI](https://www.maxongroup.com/medias/sys_master/root/8815460712478/DC-EC-Key-Information-14-EN-42-50.pdf); [Wikipedia](https://en.wikipedia.org/wiki/Electrical_resistivity_and_conductivity) |
| 5 | Copper loss | `P_Cu = R·I²` (3·R_ph·I_rms² for 3-phase) or `τm²/Km²` | I or τm, Km | Km ≈ 0.066 (Size 1), 0.274 Nm/√W (Size 3); ≈ 18–30 W at joint torque limit (derived) | ≈ 160–240 W at stall current (1FK7101, derived) | [Clochiatti 2024](https://doi.org/10.1017/S0263574724000833); [maxon-KI](https://www.maxongroup.com/medias/sys_master/root/8815460712478/DC-EC-Key-Information-14-EN-42-50.pdf) |
| 6 | Winding / housing temperature | two-node: `ΔT_w = (Rth1+Rth2)·P_J / (1 − αCu·(Rth1+Rth2)·R·I²)`; dynamic with τ_w, τ_h | losses, ambient, Rth, time constants | winding τ: seconds to 30 s; housing τ: 1–30 min; joint trips: warn 80 °C, stop 85 °C | Tth 50–70 min; Rth,total ≈ 0.4 K/W (estimate); limit 140 °C average winding | [maxon-KI](https://www.maxongroup.com/medias/sys_master/root/8815460712478/DC-EC-Key-Information-14-EN-42-50.pdf); [1FK7](https://cache.industry.siemens.com/dl/files/106/28683106/att_110828/v1/PFK7S_1206_en.pdf); [UR-UM](https://www.universal-robots.com/download/) |
| 7 | Insulation life | `L = L_ref·2^(−(T_w − T_ref)/10)`; class F 155 °C, H 180 °C | winding temperature history | — | maker operating limit 140 °C (class F) | [DOE tip sheet #7](https://www.energy.gov/sites/prod/files/2014/04/f15/eliminate_voltage_unbalanced_motor_systemts7.pdf); [Wikipedia](https://en.wikipedia.org/wiki/Insulation_system) |
| 8 | Torque derating (ambient, altitude) | multiply continuous torque by table factor | ambient °C, altitude m | UR: reduced performance above 35 °C ambient | 0.96 @45 °C, 0.92 @50 °C; 0.94 @2,000 m; ABB 0.97 @45 °C, 0.94 @52 °C | [1FK7 Table 2-3](https://cache.industry.siemens.com/dl/files/106/28683106/att_110828/v1/PFK7S_1206_en.pdf); [ABB-MU](https://search.abb.com/library/Download.aspx?DocumentID=3HAC040147-001&LanguageCode=en&Action=Launch) |
| 9 | DC bus voltage | `V_dc ≈ 1.35·V_LL` (derived from `3√3·V_pk,ph/π`) | line voltage | 48 V DC supply | 540 V (400 V), 648 V (480 V); mains +10 / −15 % | [Wikipedia Rectifier](https://en.wikipedia.org/wiki/Rectifier); [ABB-IRC5-PS](https://search.abb.com/library/Download.aspx?DocumentID=3HAC047400-001&LanguageCode=en&Action=Launch) |
| 10 | Over / under-voltage trip | compare V_dc with thresholds; chopper on below OV trip | V_dc | UR faults "robot voltage above/below threshold" (levels not published) | OV 820 V DC, UV 240 V (400 V class); OV 410 V, UV 120 V (200 V class); chopper 780 V | [Yaskawa Σ-V p.342](https://www.manualslib.com/manual/1290268/Yaskawa-Sgmjv.html?page=342), [p.343](https://www.manualslib.com/manual/1290268/Yaskawa-Sgmjv.html?page=343); [Schneider](https://www.se.com/us/en/faqs/FA365007) |
| 11 | Voltage-limited speed | `n_max ≈ 1000·U_mot/kE`; limit curve scales with U_mot; need `U_mot > kE·nN/1000` | V_dc, kE, I, R, L | proportional to bus voltage | ≈ 4,700 rpm at 425 V (1FK7101, derived); −15 % volts → −15 % speed ceiling | [1FK7 §4.2](https://cache.industry.siemens.com/dl/files/106/28683106/att_110828/v1/PFK7S_1206_en.pdf); [ABB-MU](https://search.abb.com/library/Download.aspx?DocumentID=3HAC040147-001&LanguageCode=en&Action=Launch) |
| 12 | Sag ride-through test | pass if sag above 50 % / 0.2 s, 70 % / 0.5 s, 80 % / 1 s (SEMI F47) | sag depth, duration | — | sag = 10–90 % of nominal for 0.5 cycle–1 min | [PG&E PQ Bulletin 3](https://PGE.com/assets/pge/docs/contact-us/report-an-issue/Power_Quality_Bulletin_Issue3.pdf); [Wikipedia](https://en.wikipedia.org/wiki/Voltage_sag) |
| 13 | Phase-unbalance heating | `ΔT_total = ΔT_bal·(1 + 2·U%²/100)`; `U% = 100·max dev/avg`; derate above 1 % | three line voltages | n/a (DC-fed joints) | 2 % → +8 % rise; current unbalance 6–10× voltage unbalance | [DOE tip sheet #7](https://www.energy.gov/sites/prod/files/2014/04/f15/eliminate_voltage_unbalanced_motor_systemts7.pdf) |
| 14 | Joint friction | `τ_f = f_c·sign(q̇) + f_v·q̇ (+ Stribeck)`; `f_v(T) = f_v,ref·[1 + α·(T − T_ref)]` | q̇, temperature, load | UR10e: f_c 12.5–13.3 / 5.0 / 2.0–2.7 N·m; f_v 20–21 / 10.4 / 2.5–3.6 N·m·s/rad (Size 4 / 3 / 2); viscous −17…−20 % after +11–14 °C | cold friction up to +70 % vs warm; use RV no-load chart: ≈ 230–490 Nm (RV-380N, 2.5–16.5 rpm, 30 °C) | [Mamedov 2020](https://doi.org/10.3389/frobt.2020.571574); [Raviola 2021](https://www.mdpi.com/2218-6581/10/3/83); [Hao 2021](https://www.mdpi.com/2218-6581/10/1/49); [RV-N p.34](https://admin.lubielectronics.com/media/klab3b4j/rv-n-series_en_cat140829__rev_008_.pdf) |
| 15 | Gear efficiency / loss | strain-wave `η = Ke(α)·ηR(n, T)`; RV: chart η(T_out, N_out); `P_loss = P_out·(1/η − 1)` | load ratio, speed, temperature | ηR ≈ 75 % (2,000 rpm, 20 °C), 81 % (40 °C), 45 % (−10 °C); Ke 0.93 at 58 % load | ≈ 91 % (RV-380N, 15 rpm, near rated), 73 % at 25 % load; start-up 80 % | [HD-CSG/CSF pp.46–47](https://www.harmonicdrive.net/_hd/content/documents/CSG-CSF_Component.pdf); [RV-N pp.36–37](https://admin.lubielectronics.com/media/klab3b4j/rv-n-series_en_cat140829__rev_008_.pdf) |
| 16 | Cold running torque | chart of no-load torque vs temperature; exponential fit (derived) | case / ambient temperature | ≈ ×4–6 from +40 to −10 °C | ×1.7 per −10 °C: 1,200 → 2,100 → 3,600 Nm (RV-380N, +10 / 0 / −10 °C) | [HD-CSG/CSF p.45](https://www.harmonicdrive.net/_hd/content/documents/CSG-CSF_Component.pdf); [RV-N p.35](https://admin.lubielectronics.com/media/klab3b4j/rv-n-series_en_cat140829__rev_008_.pdf) |
| 17 | Average torque / speed over duty cycle | strain-wave: cubic speed-time-weighted mean; RV: 10/3-power mean | per-phase T_i, n_i, t_i | exponent 3 | exponent 10/3 | [HD-CSG/CSF p.14](https://www.harmonicdrive.net/_hd/content/documents/CSG-CSF_Component.pdf); [RV-N p.27](https://admin.lubielectronics.com/media/klab3b4j/rv-n-series_en_cat140829__rev_008_.pdf) |
| 18 | Gear life (hours) | strain-wave `Lh = Ln·(Tr/Tav)^3·(Nr/Nav)`; RV `Lh = K·(N0/Nm)·(T0/Tm)^(10/3)` | Tav, Nav | Ln = 7,000 h (L10), 35,000 h (L50); Tr = 137 / 67 / 24 Nm (size 32 / 25 / 17); Nr = 2,000 rpm | K = 6,000 h; N0 = 15 rpm; T0 = 3,724 / 4,900 / 7,000 Nm; robot-maker expectation 40,000 h | [HD-CSG/CSF p.12](https://www.harmonicdrive.net/_hd/content/documents/CSG-CSF_Component.pdf); [RV-N p.9, p.28](https://admin.lubielectronics.com/media/klab3b4j/rv-n-series_en_cat140829__rev_008_.pdf); [ABB-6700-PM](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044266-001&LanguageCode=en&Action=Launch) |
| 19 | Remaining life | `RUL = L·(1 − Σ Δt_i/L_i)` (linear damage sum — derived) | life at each operating window | — | — | derived from row 18 |
| 20 | Torque limit checks | accel ≤ repeated peak / TS1; e-stop ≤ momentary peak / TS2; never reach ratcheting (≈ 8–9× rated) or buckling (≈ 16–17×) | peak torques | 333 / 647 Nm (size 32 repeated / momentary); ratcheting 1,000 Nm; buckling 2,200 Nm | TS1 = 2.5·T0, TS2 = 5·T0 (9,310 / 18,620 Nm for RV-380N) | [HD-CSG/CSF Tables 039-1, 044](https://www.harmonicdrive.net/_hd/content/documents/CSG-CSF_Component.pdf); [RV-N p.9](https://admin.lubielectronics.com/media/klab3b4j/rv-n-series_en_cat140829__rev_008_.pdf) |
| 21 | Allowed emergency-stop / collision events (gear) | strain-wave `N = 10^4/(2·(n/60)·t)`; RV `Cem = 775·(TS2/Tem)^(10/3)/(Z4·Nem/60·tem)` | event speed, duration, torque | e.g. 1,190 events (1,680 rpm input, 0.15 s) | Z4 = 46 (RV-380N), 52 (RV-500N / 700N); e.g. 30,729 for the RV-25N example | [HD-CSG/CSF p.13](https://www.harmonicdrive.net/_hd/content/documents/CSG-CSF_Component.pdf); [RV-N p.29](https://admin.lubielectronics.com/media/klab3b4j/rv-n-series_en_cat140829__rev_008_.pdf) |
| 22 | Brake wear | count dynamic stops vs ≈ 2,000 allowed (3,000 rpm, external inertia ≤ 3× rotor); check `E = ½Jω²` ≤ max switched energy | speed at stop, inertia | UR brake data not published | 1,400–3,000 J per stop; holding torque 22–41 Nm (Siemens), 7.3–24 Nm min (ABB MU) | [1FK7 §6.3](https://cache.industry.siemens.com/dl/files/106/28683106/att_110828/v1/PFK7S_1206_en.pdf); [Beckhoff](https://infosys.beckhoff.com/content/1033/am8100/1333496971.html); [ABB-MU](https://search.abb.com/library/Download.aspx?DocumentID=3HAC040147-001&LanguageCode=en&Action=Launch) |
| 23 | Bearing life | `L10 = (C/P)^p` (10^6 rev), p = 3 ball / 10/3 roller; `Lnm = a1·a_ISO·L10` | load, speed, κ, e_C | a1: 1 (90 %), 0.64 (95 %), 0.25 (99 %); e_C 0.5–0.6 standard cleanliness, 0.1–0.3 normal contamination | motor bearings: L10h 20,000 h nominal, replace at ≈ 20,000 h / 5 years | [Wikipedia](https://en.wikipedia.org/wiki/Rolling-element_bearing); [JTEKT](https://www.jtekt.co.jp/products/bearing/en/support/bearing-knowledge/5-2000.html); [1FK7](https://cache.industry.siemens.com/dl/files/106/28683106/att_110828/v1/PFK7S_1206_en.pdf) |
| 24 | Vibration lines | bearings: `BPFO = (N/2)·S·(1 − Bd/Pd·cos α)`, `BPFI = (N/2)·S·(1 + Bd/Pd·cos α)`; strain-wave `2·n_in/60`; RV pin mesh `Z4·N_out/60` (derived) | speeds, geometry | 2× input rev (e.g. 66.7 Hz at 2,000 rpm) | 7.7 Hz at 10 rpm output (RV-380N) | [Tractian](https://tractian.com/en/glossary/bearing-fault-frequencies); [HD-CSG/CSF p.21](https://www.harmonicdrive.net/_hd/content/documents/CSG-CSF_Component.pdf); [RV-N p.29](https://admin.lubielectronics.com/media/klab3b4j/rv-n-series_en_cat140829__rev_008_.pdf) |
| 25 | Grease life | strain-wave: revolutions LGTn(T) from graph, `LGT = LGTn·(Tr/Tav)^3`; halves per ≈ 15 °C (derived) | grease temperature, Tav | SK-1A: 2.3×10^9 rev @20 °C, 9×10^8 @40 °C, 1.4×10^8 @80 °C | 20,000 h standard; check earlier above 40 °C case; case ≤ 60 °C | [HD-CSG/CSF p.49](https://www.harmonicdrive.net/_hd/content/documents/CSG-CSF_Component.pdf); [RV-N p.22](https://admin.lubielectronics.com/media/klab3b4j/rv-n-series_en_cat140829__rev_008_.pdf) |
| 26 | Wear indicators | iron ppm; lost motion growth; repeatability step near end of life; friction offset | wear fraction (row 19) | hysteresis 1 arcmin new; ratcheting accelerates wear | iron ≤ 600 ppm at stable wear, ≥ 1,000 ppm excessive; lost motion +30 % over accuracy life; repeat error 0.02 → 0.05 → 0.16 mm at end | [US 8,435,149](https://patents.google.com/patent/US8435149B2/en); [Liu 2025](https://www.mdpi.com/2075-4442/13/8/362); [Gao 2024](https://ojs30.sv-jme.eu/index.php/sv-jme/article/download/897/334/9893) |
| 27 | Elastic deflection | strain-wave piecewise `θ = T/K1`, `θ1 + (T−T1)/K2`, …; RV `θ = LM/2 + (T − T_3%)/K_t` | joint torque | size 32: K1/K2/K3 = 6.7/11/12 ×10^4 Nm/rad; size 25: 3.1/5.0/5.7 | RV-380N 948, RV-500N 1,620, RV-700N 2,600 Nm/arcmin | [HD-CSG/CSF Table 043-1](https://www.harmonicdrive.net/_hd/content/documents/CSG-CSF_Component.pdf); [RV-N p.38](https://admin.lubielectronics.com/media/klab3b4j/rv-n-series_en_cat140829__rev_008_.pdf) |
| 28 | TCP error from joint error | `δx = J(q)·δq`; single joint `δx = r·δθ` (derived) | joint errors, pose | 1 arcmin → 0.38 mm at 1.3 m; repeatability ±0.05 mm | 1 arcmin → 0.77 mm at 2.65 m; lost motion ≤ 1 arcmin per RV | [UR-UM](https://www.universal-robots.com/download/); [RV-N p.9](https://admin.lubielectronics.com/media/klab3b4j/rv-n-series_en_cat140829__rev_008_.pdf) |
| 29 | Thermal drift | `ΔL = α·L·ΔT`; first-order warm-up with 1–2.5 h settling | link temperature | aluminium 23 µm/m/K | cast iron ≈ 10.8 µm/m/K; measured 0.17–0.21 mm drift, ≈ 150 min to settle (IRB 1200) | [Engineering ToolBox](https://www.engineeringtoolbox.com/linear-expansion-coefficients-d_95.html); [Vocetka 2021](https://www.mdpi.com/2076-3417/11/22/10813) |
| 30 | Cable life | torsion cycles vs guarantee; or operating hours | twist per metre, cycles | 5 million cycles at ±180 °/m guaranteed (igus); > 22 million tested | 40,000 h normal / 20,000 h extreme usage (ABB harness) | [igus test 3486](https://www.igus.ca/contentData/wpck/pdf/global/3486_CFROBOT8.045_LD.pdf); [ABB-6700-PM](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044266-001&LanguageCode=en&Action=Launch) |
| 31 | Joint electrical power | `P = τm²/Km² + (kb/kt)·ω_m·τm` (negative = regeneration to DC bus) | τm, ω_m, Km | kt/kb ≈ 0.89; 48 V bus | bleeder resistor above ≈ 780 V bus (480 V class) | [Clochiatti 2024](https://doi.org/10.1017/S0263574724000833); [Schneider](https://www.se.com/us/en/faqs/FA365007) |
| 32 | Robot power / base load | `P_robot = P_base + Σ P_joint + P_brakes` | all joints | ≈ 350 W typical program, 615 W maximum average (UR10e) | 2.6–3.4 kW ISO cube at max speed; 0.62–1.06 kW standing, brakes released; 0.15–0.17 kW brakes engaged; controller 200/250 W | [UR-UM](https://www.universal-robots.com/download/); [ABB-6700-PS](https://search.abb.com/library/Download.aspx?DocumentID=3HAC044265-001&LanguageCode=en&Action=Launch); [ABB-IRC5-PS](https://search.abb.com/library/Download.aspx?DocumentID=3HAC047400-001&LanguageCode=en&Action=Launch) |

### Inferences
- Rows marked "derived" (9, 11, 16, 19, 24 RV line, 25 halving rule, 28) are arithmetic or modelling steps built on cited inputs and should be labelled as model assumptions in the product, not as maker data.
- The cobot and heavy-robot columns rest on ASSUMED component sizes (strain-wave 32/25/17 for UR10e; RV-380N…700N and 3–8 kW 400 V-class motors for the heavy arm). The formulas do not depend on that assumption; only the parameter values do.

### Gaps
- Values still missing for a fully sourced parameter set: UR Size 4 motor constants (Km, R, L, thermal resistances); heavy-robot motor R/L/thermal constants from the robot maker (Siemens 1FK7 used as a same-class proxy); identified friction for a 200 kg-class robot; encoder specifications; robot-maker emergency-stop counts for brakes; iron-content limits from a robot maker; IEC 60204-1 / EN 50160 / ITIC / NEMA MG-1 curve values from the standards themselves; Sumitomo Fine Cyclo data.
