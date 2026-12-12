"""Verification of the Reef robot assets (run after build_all.sh).

For each robot:
  * geometry JSON matches the TypeScript contract (keys, types, 6 joints, parent-before-child, files exist)
  * MJCF compiles in MuJoCo; body names == link names; joints joint_1..joint_6; ranges/masses identical
  * forward kinematics through the JSON link chain == MuJoCo xpos/xquat for random joint vectors
  * total mass, gravity-holding torques (mj_inverse) with rated payload at stretched poses, reach
  * the model steps (passive fall for 2 s) without NaNs
  * GLB files: size, required extensions, material names present in the JSON
Writes build/check_report.json and prints a summary.
"""
from __future__ import annotations

import json
import math
import struct
import sys
from pathlib import Path

import mujoco
import numpy as np
from scipy.optimize import minimize

sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import APP, BUILD, TOOLS, chain_fk, quat_to_R, R_to_quat, apply_T
from robot_io import fk_with_aim

RNG = np.random.default_rng(12345)
PAYLOAD = {"ur10e": 12.5, "irb6700": 235.0}
PUBLISHED = {
    "ur10e": {"mass": "33.3 kg incl. cable (datasheet); sum of UR link masses 29.104 kg + base 4.0 kg", "reach": 1.300,
              "max_torque": [330, 330, 150, 54, 54, 54]},
    "irb6700": {"mass": "1300 kg (product manual)", "reach": 2.65, "max_torque": None},
}


def glb_json(path):
    with open(path, "rb") as f:
        magic, ver, total = struct.unpack("<III", f.read(12))
        ln, typ = struct.unpack("<II", f.read(8))
        return json.loads(f.read(ln))


def quat_angle(q1, q2):
    d = abs(float(np.dot(q1 / np.linalg.norm(q1), q2 / np.linalg.norm(q2))))
    return 2 * math.acos(min(1.0, d))


def check_contract(g, model):
    errs = []
    req = ["model", "displayName", "frame", "mjcf", "links", "joints", "materials", "tcp", "home", "service", "bounds",
           "jointLimits"]
    for k in req:
        if k not in g:
            errs.append(f"missing key {k}")
    if g["model"] != model or g["frame"] != "z-up-meters":
        errs.append("model/frame")
    seen = set()
    for i, L in enumerate(g["links"]):
        if i == 0 and L["parent"] is not None:
            errs.append("first link must be the fixed base")
        if L["parent"] is not None and L["parent"] not in seen:
            errs.append(f"{L['name']}: parent after child")
        seen.add(L["name"])
        if len(L["pos"]) != 3 or len(L["quat"]) != 4:
            errs.append(f"{L['name']}: pos/quat size")
        for m in L["meshes"]:
            p = APP / "public" / m["url"].lstrip("/")
            if not p.exists():
                errs.append(f"missing mesh {m['url']}")
        if L.get("aim") and set(L["aim"]) != {"at", "atPoint", "localAxis"}:
            errs.append(f"{L['name']}: aim keys")
    if len(g["joints"]) != 6 or [j["index"] for j in g["joints"]] != list(range(6)):
        errs.append("joints must be exactly 6, index 0..5")
    jl = [L for L in g["links"] if L["joint"]]
    if sorted(L["joint"]["index"] for L in jl) != list(range(6)):
        errs.append("link joint indices")
    for j in g["joints"]:
        child = next(L for L in g["links"] if L["name"] == j["link"])
        if not child["joint"] or child["joint"]["index"] != j["index"]:
            errs.append(f"joint {j['index']} link mismatch")
        if not np.allclose(child["joint"]["axis"], j["axis"]):
            errs.append(f"joint {j['index']} axis mismatch")
    if len(g["home"]) != 6 or len(g["service"]) != 6 or len(g["jointLimits"]) != 6:
        errs.append("home/service/jointLimits length")
    for q in (g["home"], g["service"]):
        for v, lim in zip(q, g["jointLimits"]):
            if not (lim["lower"] - 1e-9 <= v <= lim["upper"] + 1e-9):
                errs.append("pose outside joint limits")
    return errs


def mj_body_pose(m, d, name):
    b = mujoco.mj_name2id(m, mujoco.mjtObj.mjOBJ_BODY, name)
    return d.xpos[b].copy(), d.xquat[b].copy()


def set_payload(m, mass):
    b = mujoco.mj_name2id(m, mujoco.mjtObj.mjOBJ_BODY, "payload")
    m.body_mass[b] = mass
    m.body_inertia[b] = np.full(3, 1e-4 * max(mass, 1e-3))
    d = mujoco.MjData(m)
    mujoco.mj_setConst(m, d)
    return d


def gravity_torque(m, d, q):
    d.qpos[:] = q
    d.qvel[:] = 0
    d.qacc[:] = 0
    mujoco.mj_inverse(m, d)
    return d.qfrc_inverse.copy()


def site_pos(m, d, q, name="tcp"):
    d.qpos[:] = q
    mujoco.mj_kinematics(m, d)
    s = mujoco.mj_name2id(m, mujoco.mjtObj.mjOBJ_SITE, name)
    return d.site_xpos[s].copy(), d.site_xmat[s].reshape(3, 3).copy()


def run(model):
    rep = {"model": model}
    gpath = APP / "src" / "sim" / "robots" / f"{model}.geometry.json"
    g = json.loads(gpath.read_text())
    rep["contract_errors"] = check_contract(g, model)
    xml = APP / "public" / g["mjcf"].lstrip("/")
    m = mujoco.MjModel.from_xml_path(str(xml))
    d = mujoco.MjData(m)
    rep["mjcf"] = {"nbody": m.nbody, "njnt": m.njnt, "nq": m.nq, "ngeom": m.ngeom, "nmesh": m.nmesh, "nu": m.nu,
                   "timestep": m.opt.timestep, "integrator": int(m.opt.integrator), "gravity": m.opt.gravity.tolist(),
                   "contact_disabled": bool(m.opt.disableflags & mujoco.mjtDisableBit.mjDSBL_CONTACT)}
    names = [mujoco.mj_id2name(m, mujoco.mjtObj.mjOBJ_BODY, i) for i in range(1, m.nbody)]
    link_names = [L["name"] for L in g["links"]]
    rep["names_match"] = names == link_names
    jn = [mujoco.mj_id2name(m, mujoco.mjtObj.mjOBJ_JOINT, i) for i in range(m.njnt)]
    rep["joint_names"] = jn
    assert jn == [f"joint_{i}" for i in range(1, 7)], jn
    # joint ranges and damping/armature
    rng_err = max(abs(m.jnt_range[i][0] - g["jointLimits"][i]["lower"]) + abs(m.jnt_range[i][1] - g["jointLimits"][i]["upper"]) for i in range(6))
    rep["range_mismatch_max"] = float(rng_err)
    rep["damping_armature_frictionloss_all_zero"] = bool(np.all(m.dof_damping == 0) and np.all(m.dof_armature == 0) and np.all(m.dof_frictionloss == 0))
    # joint axis / child body consistency
    for i in range(6):
        b = m.jnt_bodyid[i]
        L = next(L for L in g["links"] if L["joint"] and L["joint"]["index"] == i)
        assert mujoco.mj_id2name(m, mujoco.mjtObj.mjOBJ_BODY, b) == L["name"]
        assert np.allclose(m.jnt_axis[i], L["joint"]["axis"], atol=1e-9)
    # masses
    mass_err = max(abs(m.body_mass[mujoco.mj_name2id(m, mujoco.mjtObj.mjOBJ_BODY, L["name"])] - L["mass"]) for L in g["links"])
    rep["mass_json_vs_mjcf_max_diff"] = float(mass_err)
    rep["total_mass_kg"] = float(m.body_mass[1:].sum())
    rep["moving_mass_kg"] = float(m.body_mass[2:].sum())
    rep["link_masses"] = {L["name"]: L["mass"] for L in g["links"]}
    rep["published_mass"] = PUBLISHED[model]["mass"]

    # FK agreement on random joint vectors (inside limits) + the named poses
    lim = g["jointLimits"]
    qs = [np.zeros(6), np.array(g["home"]), np.array(g["service"])]
    qs += [np.array([RNG.uniform(l["lower"], l["upper"]) for l in lim]) for _ in range(500)]
    max_dp, max_dr, aim_dp, aim_dr0 = 0.0, 0.0, 0.0, 0.0
    for q in qs:
        T = chain_fk(g["links"], q)
        Ta = fk_with_aim(g["links"], q)
        d.qpos[:] = q
        mujoco.mj_kinematics(m, d)
        for L in g["links"]:
            p, qq = mj_body_pose(m, d, L["name"])
            if L.get("aim"):
                aim_dp = max(aim_dp, float(np.linalg.norm(Ta[L["name"]][:3, 3] - p)))
                continue
            max_dp = max(max_dp, float(np.linalg.norm(T[L["name"]][:3, 3] - p)))
            max_dr = max(max_dr, quat_angle(R_to_quat(T[L["name"]][:3, :3]), qq))
    # aim links at q = 0 must equal MuJoCo's welded orientation
    T0 = fk_with_aim(g["links"], np.zeros(6))
    d.qpos[:] = 0
    mujoco.mj_kinematics(m, d)
    for L in g["links"]:
        if L.get("aim"):
            _, qq = mj_body_pose(m, d, L["name"])
            aim_dr0 = max(aim_dr0, quat_angle(R_to_quat(T0[L["name"]][:3, :3]), qq))
    rep["fk"] = {"poses_tested": len(qs), "max_position_error_m": max_dp, "max_rotation_error_rad": max_dr,
                 "aim_links_origin_error_m": aim_dp, "aim_links_rotation_error_at_q0_rad": aim_dr0}
    # tcp site == JSON tcp
    tcp_err = 0.0
    for q in qs[:50]:
        T = chain_fk(g["links"], q)
        Tt = T[g["tcp"]["link"]] @ np.block([[quat_to_R(g["tcp"]["quat"]), np.array(g["tcp"]["pos"])[:, None]], [np.zeros((1, 3)), np.ones((1, 1))]])
        p, R = site_pos(m, d, q)
        tcp_err = max(tcp_err, float(np.linalg.norm(Tt[:3, 3] - p)), float(np.linalg.norm(Tt[:3, :3] - R)))
    rep["tcp_site_vs_json_max_err"] = tcp_err

    # stepping (passive, no actuators): 2 s from home, then from zero
    for start in ("home", "zero"):
        d2 = mujoco.MjData(m)
        d2.qpos[:] = g["home"] if start == "home" else 0
        for _ in range(1000):
            mujoco.mj_step(m, d2)
        rep[f"step_2s_from_{start}_finite"] = bool(np.all(np.isfinite(d2.qpos)) and np.all(np.isfinite(d2.qvel)))

    # gravity holding torques with rated payload
    dp = set_payload(m, PAYLOAD[model])
    torques = {}
    if model == "ur10e":
        poses = {"stretched_horizontal_q0": [0, 0, 0, 0, 0, 0],
                 "stretched_horizontal_tool_out": [0, 0, 0, 0, -math.pi / 2, 0],
                 "home": g["home"]}
    else:
        poses = {"zero(calibration)": [0, 0, 0, 0, 0, 0],
                 "lower_arm_85deg_fwd_upper_arm_horizontal": [0, 85 * math.pi / 180, -85 * math.pi / 180, 0, 0, 0],
                 # axis 3 such that the axis-3 -> wrist-centre line continues the lower arm (arm fully stretched)
                 "lower_arm_85deg_fwd_arm_stretched": [0, 85 * math.pi / 180, -(math.pi / 2 - math.atan2(0.2, 1.1825)), 0, 0, 0],
                 "home": g["home"]}
    for k, q in poses.items():
        tau = gravity_torque(m, dp, np.array(q, float))
        p, _ = site_pos(m, dp, np.array(q, float))
        torques[k] = {"q": [round(x, 4) for x in q], "tau_Nm": [round(float(x), 1) for x in tau],
                      "flange_xyz": [round(float(x), 4) for x in p],
                      "flange_horizontal_dist_m": round(float(np.hypot(p[0], p[1])), 4)}
    rep["gravity_torques_with_payload"] = {"payload_kg": PAYLOAD[model], "poses": torques}
    if PUBLISHED[model]["max_torque"]:
        rep["max_torque_published"] = PUBLISHED[model]["max_torque"]
    set_payload(m, 0.001)

    # reach
    rep["reach"] = reach(model, m, g)
    if model == "irb6700":
        rep["balancer_fit"] = balancer_fit(m, g)

    # files
    files = {}
    total = 0
    mats_in_glb = set()
    exts = set()
    for p in sorted((APP / "public" / "models" / model).glob("*.glb")):
        files[p.name] = p.stat().st_size
        total += p.stat().st_size
        gj = glb_json(p)
        mats_in_glb |= {mm.get("name") for mm in gj.get("materials", [])}
        exts |= set(gj.get("extensionsRequired", []))
    rep["glb"] = {"files": files, "total_bytes": total, "total_MB": round(total / 1024 / 1024, 3),
                  "extensionsRequired": sorted(exts), "materials": sorted(mats_in_glb),
                  "materials_missing_in_json": sorted(mats_in_glb - set(g["materials"]))}
    rep["mjcf_bytes"] = xml.stat().st_size
    rep["geometry_json_bytes"] = gpath.stat().st_size
    return rep


def balancer_fit(m, g):
    """IRB 6700 spring balancer (not in the MJCF).  Geometry: pivot P on link_1, rod-eye pin E on link_2; the rod
    force acts along E->P (tension).  Fit a linear spring F = F0 + k (L - L0) (L = |PE|, L0 = L at q2 = 0) so that it
    cancels the arm's own gravity torque on joint 2 (no payload) over q2 in [-65, 85] deg and q3 in [-90, 60] deg.
    This is a modelling ASSUMPTION for the physics engineer, not ABB data."""
    links = {L["name"]: L for L in g["links"]}
    P = np.array(links["balancer_cylinder"]["pos"])                 # pivot in link_1
    E2 = np.array(links["balancer_piston"]["pos"])                  # pin in link_2 (link_2 frame)
    A = np.array(links["link_2"]["pos"])                            # axis-2 point in link_1
    d = mujoco.MjData(m)
    rows, rhs, Ls = [], [], []
    for q2 in np.radians(np.arange(-65, 86, 5)):
        c, s_ = math.cos(q2), math.sin(q2)
        Ry = np.array([[c, 0, s_], [0, 1, 0], [-s_, 0, c]])
        E = A + Ry @ E2                                             # pin in link_1
        L = float(np.linalg.norm(P - E))
        u = (P - E) / L
        r = E - A
        arm = float(np.cross(r, u)[1])                              # joint-2 torque per newton of rod tension
        for q3 in np.radians([-90, -45, 0, 30, 60]):
            tau = gravity_torque(m, d, np.array([0, q2, q3, 0, 0, 0]))[1]
            rows.append([arm, arm, L]); rhs.append(tau); Ls.append(L)
    rows = np.array(rows); rhs = np.array(rhs)
    L0 = float(np.linalg.norm(P - (A + E2)))
    X = np.c_[rows[:, 0], rows[:, 1] * (rows[:, 2] - L0)]
    (F0, k), *_ = np.linalg.lstsq(X, rhs, rcond=None)
    resid = rhs - X @ np.array([F0, k])
    return {"pivot_in_link_1": P.round(6).tolist(), "pin_in_link_2": E2.round(6).tolist(), "L0_m": round(L0, 4),
            "L_range_m": [round(min(Ls), 4), round(max(Ls), 4)], "F0_N": round(float(F0), 0), "k_N_per_m": round(float(k), 0),
            "gravity_torque_j2_no_balancer_Nm": [round(float(rhs.min()), 0), round(float(rhs.max()), 0)],
            "residual_j2_with_fitted_balancer_Nm": [round(float(resid.min()), 0), round(float(resid.max()), 0)]}


def reach(model, m, g):
    d = mujoco.MjData(m)
    lim = g["jointLimits"]
    bounds = [(l["lower"], l["upper"]) for l in lim]
    if model == "ur10e":
        # UR: reach = max distance from the shoulder-joint centre (base axis, height d1) to the tool flange centre
        sh = np.array([0, 0, 0.1807])
        f = lambda q: -np.linalg.norm(site_pos(m, d, q)[0] - sh)
        label = "max |flange - shoulder centre| (UR definition: radius of the reach sphere)"
    else:
        # ABB: reach = max horizontal distance from axis 1 to the wrist centre (axis 4/5 intersection)
        b5 = mujoco.mj_name2id(m, mujoco.mjtObj.mjOBJ_BODY, "link_5")

        def f(q):
            d.qpos[:] = q
            mujoco.mj_kinematics(m, d)
            return -float(np.hypot(*d.xpos[b5][:2]))
        label = "max horizontal distance axis 1 -> wrist centre (ABB definition)"
    best = None
    for _ in range(40):
        x0 = np.array([RNG.uniform(lo, hi) for lo, hi in bounds])
        r = minimize(f, x0, bounds=bounds, method="L-BFGS-B")
        if best is None or r.fun < best.fun:
            best = r
    out = {"definition": label, "value_m": round(-float(best.fun), 4), "at_q": [round(float(x), 4) for x in best.x],
           "published_m": PUBLISHED[model]["reach"]}
    if model == "ur10e":
        # UR's 1300 mm datasheet figure = a2 + a3 + d6 (arm stretched, flange pointing along the arm, in the arm plane)
        kin = [L for L in g["links"]]
        a2 = abs(next(L for L in kin if L["name"] == "forearm")["pos"][0])
        a3 = abs(next(L for L in kin if L["name"] == "wrist_1")["pos"][0])
        d6 = abs(next(L for L in kin if L["name"] == "wrist_3")["pos"][1])
        out["a2_plus_a3_plus_d6_m"] = round(a2 + a3 + d6, 5)
        hz = max(float(np.hypot(*site_pos(m, d, [0, 0, 0, 0, q5, 0])[0][:2])) for q5 in np.linspace(-math.pi, math.pi, 721))
        out["max_horizontal_flange_stretched_arm_m"] = round(hz, 4)
    if model == "irb6700":
        def ff(q):
            return -float(np.hypot(*site_pos(m, d, q)[0][:2]))
        bb = None
        for _ in range(20):
            x0 = np.array([RNG.uniform(lo, hi) for lo, hi in bounds])
            r = minimize(ff, x0, bounds=bounds, method="L-BFGS-B")
            if bb is None or r.fun < bb.fun:
                bb = r
        out["max_horizontal_flange_m"] = round(-float(bb.fun), 4)
    return out


if __name__ == "__main__":
    reports = [run(mdl) for mdl in ("ur10e", "irb6700")]
    (BUILD / "check_report.json").write_text(json.dumps(reports, indent=2))
    for r in reports:
        print(f"\n===== {r['model']} =====")
        print("contract errors:", r["contract_errors"] or "none")
        print("MJCF:", r["mjcf"])
        print("body names == link names:", r["names_match"], "| joints:", r["joint_names"])
        print("range mismatch:", r["range_mismatch_max"], "| damping/armature/frictionloss all 0:", r["damping_armature_frictionloss_all_zero"])
        print(f"total mass {r['total_mass_kg']:.3f} kg (moving {r['moving_mass_kg']:.3f} kg); published: {r['published_mass']}")
        print("link masses:", {k: round(v, 3) for k, v in r["link_masses"].items()})
        print("FK:", r["fk"])
        print("tcp site vs JSON max err:", r["tcp_site_vs_json_max_err"])
        print("step finite:", r["step_2s_from_home_finite"], r["step_2s_from_zero_finite"])
        print("gravity torques with payload", r["gravity_torques_with_payload"]["payload_kg"], "kg:")
        for k, v in r["gravity_torques_with_payload"]["poses"].items():
            print(f"   {k:45s} tau={v['tau_Nm']}  flange={v['flange_xyz']} (horiz {v['flange_horizontal_dist_m']} m)")
        if "max_torque_published" in r:
            print("   published max joint torque:", r["max_torque_published"])
        print("reach:", r["reach"])
        if "balancer_fit" in r:
            print("balancer fit (assumption):", r["balancer_fit"])
        print(f"GLB total {r['glb']['total_MB']} MB:", {k: f"{v / 1024:.0f} KB" for k, v in r["glb"]["files"].items()})
        print("   extensionsRequired:", r["glb"]["extensionsRequired"], "materials:", r["glb"]["materials"],
              "missing in JSON:", r["glb"]["materials_missing_in_json"])
        print(f"MJCF {r['mjcf_bytes']} B, geometry JSON {r['geometry_json_bytes']} B")
