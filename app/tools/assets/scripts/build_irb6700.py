"""Build the ABB IRB 6700-235/2.65 assets:
  build/irb6700/<link>.glb         uncompressed per-link GLB in the link frame (compressed later by compress.mjs)
  public/mujoco/irb6700.xml        physics-only MJCF with ESTIMATED inertials (ABB publishes none)
  src/sim/robots/irb6700.geometry.json
Sources: ROS-Industrial abb_irb6700_support (irb6700_235_265 macro + STL meshes, Apache-2.0) for kinematics
and geometry; ABB product specification / product manual figures (via the research data pack) for joint
ranges, speeds and assembly masses.  Every non-ABB number below is an assumption listed in ASSETS_NOTES.md.
"""
from __future__ import annotations

import math
import sys
from pathlib import Path

import numpy as np
import trimesh

sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import (BUILD, PUBLIC_MUJOCO, SRC_ROBOTS, SOURCES, R_to_quat, rpy_to_R, make_T, inv_T, apply_T,
                    crease_normals, write_glb, write_json, box_like_inertia_solid_cylinder, combine_inertials)
from robot_io import write_mjcf, write_geometry, bounds_at, fk_with_aim
from housing import measure_housing

OUT = BUILD / "irb6700"
MESH = SOURCES / "abb" / "abb_irb6700_support" / "meshes"
FILES = {
    "base": "irb6700/visual/base_link.stl",
    "link_1": "irb6700/visual/link_1.stl",
    "link_2": "irb6700_235_265/visual/link_2.stl",
    "link_3": "irb6700_235_265/visual/link_3.stl",
    "link_4": "irb6700_235_265/visual/link_4.stl",
    "link_5": "irb6700/visual/link_5.stl",
    "link_6": "irb6700/visual/link_6.stl",
    "balancer_cylinder": "irb6700/visual/cylinder.stl",
    "balancer_piston": "irb6700/visual/piston.stl",
}

# RAL 7035 graphite white is ABB's standard colour since 2014 (abb_resources common_colours.xacro:
# 0.7725 0.7804 0.7686 = #C5C7C4).  Flange and balancer rod are bare metal on the real robot.
MATERIALS = {
    "abb_graphite_white": {"color": "#c5c7c4", "metalness": 0.05, "roughness": 0.48},
    "abb_flange_steel": {"color": "#8d9196", "metalness": 1.0, "roughness": 0.32},
    "abb_balancer_rod": {"color": "#d9dcdf", "metalness": 1.0, "roughness": 0.12},
}
LINK_MATERIAL = {"link_6": "abb_flange_steel", "balancer_piston": "abb_balancer_rod"}
CREASE_DEG = 40.0
LABELS = [f"Axis {i}" for i in range(1, 7)]

# ---------------------------------------------------------------- ABB published data (data pack section 2)
DEG = math.pi / 180
RANGES = [(-170, 170), (-65, 85), (-180, 70), (-300, 300), (-130, 130), (-360, 360)]   # PS p.89
SPEEDS = [100, 90, 90, 170, 120, 190]                                                   # PS p.101, deg/s
M_TOTAL, M_ARM_SYSTEM, M_BASE_G1 = 1300.0, 1100.0, 240.0
M_LOWER_ARM, M_UPPER_ARM_WITH_WRIST, M_WRIST, M_BALANCER = 145.0, 360.0, 125.0, 140.0
M_MOTOR = [25.0, 28.0, 26.0, 13.0, 12.0, 9.0]
M_GEAR = [92.0, 83.0, 56.0]
RHO_STEEL = 7850.0
WRIST_SPLIT_X = 0.65      # link_4 frame: bolted flange ring between arm tube and wrist unit (mesh slices)

# ---------------------------------------------------------------- URDF kinematics (irb6700_235_265_macro.xacro)
URDF_JOINTS = [  # child, parent, xyz, axis
    ("link_1", "base", (0, 0, 0.78), (0, 0, 1)),
    ("link_2", "link_1", (0.32, 0, 0), (0, 1, 0)),
    ("link_3", "link_2", (0, 0, 1.135), (0, 1, 0)),
    ("link_4", "link_3", (0, 0, 0.2), (1, 0, 0)),
    ("link_5", "link_4", (1.1825, 0, 0), (0, 1, 0)),
    ("link_6", "link_5", (0.2, 0, 0), (1, 0, 0)),
]
CYL_ORIGIN = np.array([-0.349, -0.194, -0.142])          # cylinder_joint origin in link_1
R_PISTON = rpy_to_R(0.20897, 0, -math.pi / 2)            # piston_joint rpy in the cylinder frame (q=0)

# Lumped drive masses (positions read from mesh slices, see ASSETS_NOTES.md).  (mass, centre, axis, radius, length)
LUMPS = {
    "base": [("gearbox axis 1", M_GEAR[0], (0, 0, 0.30), (0, 0, 1), 0.18, 0.14)],
    "link_1": [
        ("motor axis 1", M_MOTOR[0], (-0.12, 0.085, -0.30), (0, 0, 1), 0.09, 0.30),
        ("motor axis 2", M_MOTOR[1], (0.32, 0.225, 0.0), (0, 1, 0), 0.09, 0.25),
        ("gearbox axis 2", M_GEAR[1], (0.32, -0.08, 0.0), (0, 1, 0), 0.17, 0.12),
    ],
    "link_3": [
        ("motor axis 3", M_MOTOR[2], (0.0, 0.05, 0.0), (0, 1, 0), 0.09, 0.30),
        ("gearbox axis 3", M_GEAR[2], (0.0, -0.215, 0.0), (0, 1, 0), 0.14, 0.13),
        ("motor axis 4", M_MOTOR[3], (0.0, 0.265, 0.155), (1, 0, 0), 0.065, 0.25),
    ],
}


def load(name):
    m = trimesh.load(str(MESH / FILES[name]), force="mesh")
    m.merge_vertices()
    parts = sorted(m.split(only_watertight=False), key=lambda c: -len(c.faces))
    if len(parts) > 1:      # drop stray slivers (base: 98-face inverted shell; link_4: 2-face sliver)
        m = parts[0]
    return m


def mesh_props(m):
    """volume, com, inertia about com (rho = 1) by exact surface integrals."""
    return float(m.volume), np.asarray(m.center_mass, float), np.asarray(m.moment_inertia, float) / 1.0


def lump_parts(link):
    parts = []
    for (_, mass, c, ax, r, L) in LUMPS.get(link, []):
        parts.append((mass, np.array(c, float), box_like_inertia_solid_cylinder(mass, r, L, ax)))
    return parts


def link_inertial(link, structure_mass, meshes_rho1):
    """structure mass spread at uniform density over the given mesh pieces, plus the link's lumps."""
    vol = sum(v for v, _, _ in meshes_rho1)
    rho = structure_mass / vol
    parts = [(rho * v, c, rho * I) for v, c, I in meshes_rho1]
    parts += lump_parts(link)
    M, com, I = combine_inertials(parts)
    return M, com, I, rho


def build():
    OUT.mkdir(parents=True, exist_ok=True)
    for f in OUT.glob("*.glb"):
        f.unlink()
    meshes = {n: load(n) for n in FILES}
    T_cyl = make_T(None, CYL_ORIGIN)                                  # cylinder frame in link_1 (q = 0)
    T_pis_in_cyl = make_T(R_PISTON, None)                             # piston frame in cylinder frame (q = 0)

    # ---- balancer geometry: rod-eye pin centre on the piston mesh (circle fit of the eye end, hole axis = piston x)
    pm = meshes["balancer_piston"]
    V = np.asarray(pm.vertices)
    eye = V[V[:, 1] > 0.40]
    y, z = eye[:, 1], eye[:, 2]
    A = np.c_[2 * y, 2 * z, np.ones(len(y))]
    sol, *_ = np.linalg.lstsq(A, y * y + z * z, rcond=None)
    pin_pis = np.array([0.0, sol[0], 0.0])        # pin centre, projected onto the rod axis (fit offset is ~1e-5 m)
    eye_r = math.sqrt(sol[2] + sol[0] ** 2 + sol[1] ** 2)
    T_l1_l2_0 = make_T(None, URDF_JOINTS[1][2])                       # link_2 frame in link_1 at q2 = 0
    pin_l1 = apply_T(T_cyl @ T_pis_in_cyl, pin_pis[None])[0]
    pin_l2 = apply_T(inv_T(T_l1_l2_0), pin_l1[None])[0]
    rod_dir_cyl = (R_PISTON @ np.array([0, 1.0, 0]))                  # pivot -> pin direction in the cylinder frame
    # piston link: origin at the pin, same orientation as the URDF piston frame at q = 0
    piston_mesh = pm.copy()
    piston_mesh.apply_translation(-pin_pis)
    meshes["balancer_piston"] = piston_mesh

    # ---- mass properties at rho = 1
    P = {n: mesh_props(m) for n, m in meshes.items()}
    m4 = meshes["link_4"]
    tube = trimesh.intersections.slice_mesh_plane(m4, [-1, 0, 0], [WRIST_SPLIT_X, 0, 0], cap=True)
    wrist = trimesh.intersections.slice_mesh_plane(m4, [1, 0, 0], [WRIST_SPLIT_X, 0, 0], cap=True)
    assert tube.is_watertight and wrist.is_watertight
    P_tube, P_wrist4 = mesh_props(tube), mesh_props(wrist)

    # ---- distribute the published assembly masses (ASSETS_NOTES.md "IRB 6700 mass model")
    m_piston = RHO_STEEL * P["balancer_piston"][0]
    m_cyl = M_BALANCER - m_piston
    m_link6 = RHO_STEEL * P["link_6"][0]
    m_frame = M_TOTAL - M_BASE_G1 - M_BALANCER - M_LOWER_ARM - M_UPPER_ARM_WITH_WRIST
    lump_sum = {k: sum(l[1] for l in v) for k, v in LUMPS.items()}
    inertials = {}
    # base: base casting + axis-1 gearbox (ABB: 240 kg together)
    inertials["base"] = link_inertial("base", M_BASE_G1 - lump_sum["base"], [P["base"]])
    inertials["link_1"] = link_inertial("link_1", m_frame - lump_sum["link_1"], [P["link_1"]])
    inertials["balancer_cylinder"] = link_inertial("balancer_cylinder", m_cyl, [P["balancer_cylinder"]])
    inertials["balancer_piston"] = link_inertial("balancer_piston", m_piston, [P["balancer_piston"]])
    inertials["link_2"] = link_inertial("link_2", M_LOWER_ARM, [P["link_2"]])
    # wrist unit (125 kg) = link_4 in front of the flange ring + link_5 + link_6 (steel)
    rho_wrist = (M_WRIST - m_link6) / (P_wrist4[0] + P["link_5"][0])
    # upper arm without wrist (235 kg) = link_3 + link_4 tube, incl. motor 3/4 and gearbox 3 lumps
    m_ua_struct = (M_UPPER_ARM_WITH_WRIST - M_WRIST) - lump_sum["link_3"]
    rho_ua = m_ua_struct / (P["link_3"][0] + P_tube[0])
    inertials["link_3"] = link_inertial("link_3", rho_ua * P["link_3"][0], [P["link_3"]])
    M4, c4, I4 = combine_inertials([(rho_ua * P_tube[0], P_tube[1], rho_ua * P_tube[2]),
                                    (rho_wrist * P_wrist4[0], P_wrist4[1], rho_wrist * P_wrist4[2])])
    inertials["link_4"] = (M4, c4, I4, None)
    inertials["link_5"] = link_inertial("link_5", rho_wrist * P["link_5"][0], [P["link_5"]])
    inertials["link_6"] = link_inertial("link_6", m_link6, [P["link_6"]])
    densities = {
        "base_structure": inertials["base"][3], "link_1_structure": inertials["link_1"][3],
        "balancer_cylinder": inertials["balancer_cylinder"][3], "balancer_piston": RHO_STEEL,
        "link_2": inertials["link_2"][3], "upper_arm_structure(link_3 + link_4 tube)": rho_ua,
        "wrist(link_4 front + link_5)": rho_wrist, "link_6": RHO_STEEL,
    }

    # ---- links
    links = []
    link_vertices = {}

    def add(name, parent, pos, quat, joint, aim=None):
        M, com, I, _ = inertials[name]
        mesh = meshes[name]
        p, n, f = crease_normals(mesh.vertices, mesh.faces, CREASE_DEG)
        mat = LINK_MATERIAL.get(name, "abb_graphite_white")
        write_glb(OUT / f"{name}.glb", [{"material": mat, "positions": p, "normals": n, "indices": f}], MATERIALS,
                  node_name=name)
        link_vertices[name] = p.astype(float)
        links.append({"name": name, "parent": parent, "pos": list(map(float, pos)), "quat": quat, "joint": joint,
                      "mass": float(M), "com": com, "inertia": I, "meshes": [{"url": f"/models/irb6700/{name}.glb", "material": mat}],
                      "aim": aim, "_tris": np.asarray(mesh.vertices)[np.asarray(mesh.faces)]})

    ident = [1.0, 0.0, 0.0, 0.0]
    add("base", None, (0, 0, 0), ident, None)
    j = {c: (par, xyz, ax) for c, par, xyz, ax in URDF_JOINTS}
    add("link_1", "base", j["link_1"][1], ident, {"index": 0, "axis": list(j["link_1"][2])})
    add("balancer_cylinder", "link_1", CYL_ORIGIN, ident, None,
        aim={"at": "link_2", "atPoint": pin_l2, "localAxis": rod_dir_cyl})
    add("link_2", "link_1", j["link_2"][1], ident, {"index": 1, "axis": list(j["link_2"][2])})
    add("balancer_piston", "link_2", pin_l2, R_to_quat(R_PISTON), None,
        aim={"at": "link_1", "atPoint": CYL_ORIGIN, "localAxis": np.array([0.0, -1.0, 0.0])})
    for idx, name in enumerate(["link_3", "link_4", "link_5", "link_6"], start=2):
        add(name, j[name][0], j[name][1], ident, {"index": idx, "axis": list(j[name][2])})

    # tool flange: link_6 origin is the flange face centre (ABB wrist length 200 mm); tool0 = rpy(0, pi/2, 0)
    tcp = {"link": "link_6", "pos": [0.0, 0.0, 0.0], "quat": R_to_quat(rpy_to_R(0, math.pi / 2, 0))}
    links.append({"name": "payload", "parent": "link_6", "pos": tcp["pos"], "quat": tcp["quat"], "joint": None,
                  "mass": 0.001, "com": np.zeros(3), "inertia": np.eye(3) * 1e-7, "meshes": []})
    # order: parent before child is already satisfied

    jl = [{"lower": lo * DEG, "upper": hi * DEG, "maxSpeed": s * DEG} for (lo, hi), s in zip(RANGES, SPEEDS)]
    home = [0.0, 0.0, 0.0, 0.0, math.pi / 2, 0.0]
    service = [0.0, -0.7, 1.15, 0.0, 0.6, 0.0]

    robot = {
        "model": "irb6700",
        "displayName": "ABB IRB 6700-235/2.65",
        "mjcf": "/mujoco/irb6700.xml",
        "links": links,
        "materials": MATERIALS,
        "tcp": tcp,
        "home": home,
        "service": service,
        "jointLimits": jl,
        "keyframes": {"home": home, "service": service},
        "mjcf_comments": [
            "Kinematics: ROS-Industrial abb_irb6700_support irb6700_235_265 (Apache-2.0); joint ranges: ABB product spec.",
            "ALL INERTIALS ARE ESTIMATES: ABB publishes assembly masses only (total 1300 kg, lower arm 145, upper arm",
            "incl. wrist 360, wrist 125, balancer 140, base+gearbox 1 240, motors, gearboxes 1-3). Masses distributed",
            "over the link meshes at uniform density plus lumped motors/gearboxes - see tools/assets/ASSETS_NOTES.md.",
            "balancer_cylinder / balancer_piston are WELDED (no joint); the real spring balancer torque on joint_2",
            "is NOT modelled here. Payload body: 0.001 kg placeholder at the flange (tool0 frame, z out of flange).",
        ],
    }
    robot["joints"] = measure_all_housings(robot)
    lo, hi = bounds_at(robot, home, link_vertices)
    robot["bounds"] = (lo, hi)

    write_mjcf(robot, PUBLIC_MUJOCO / "irb6700.xml")
    write_geometry(robot, SRC_ROBOTS / "irb6700.geometry.json")
    meta = {
        "masses": {L["name"]: L["mass"] for L in links},
        "densities_kg_m3": densities,
        "volumes_L": {k: v[0] * 1e3 for k, v in P.items()} | {"link_4_tube": P_tube[0] * 1e3, "link_4_wrist": P_wrist4[0] * 1e3},
        "frame_mass_vs_arm_system": {"used_frame_mass": m_frame,
                                     "frame_mass_implied_by_1100kg_arm_system": M_ARM_SYSTEM - M_BALANCER - M_LOWER_ARM - M_UPPER_ARM_WITH_WRIST},
        "balancer": {"pivot_in_link_1": CYL_ORIGIN.tolist(), "pin_in_link_2": pin_l2.tolist(), "eye_radius": eye_r,
                     "rod_length_pivot_to_pin_at_q0": float(np.linalg.norm(pin_l1 - CYL_ORIGIN)),
                     "piston_mass": m_piston, "cylinder_mass": m_cyl},
        "lumps": {k: [(l[0], l[1], list(l[2])) for l in v] for k, v in LUMPS.items()},
        "triangles": {n: int(len(m.faces)) for n, m in meshes.items()},
        "housing_debug": [jj.get("debug") for jj in robot["joints"]],
    }
    write_json(BUILD / "irb6700.meta.json", meta)
    print("irb6700: wrote GLBs to", OUT)
    return robot


# joint index -> (meshes forming the housing, t window along the axis in the CHILD frame, r window)
# Windows chosen from the coaxial-cylinder histogram (--explore) so that each joint gets its gearbox/bearing
# housing rather than the base skirt (axis 1), the coaxial motor (axis 3) or the plain arm tube (axis 4).
HOUSING_SPEC = {
    0: (["base", "link_1"], (-0.65, -0.15), (0.15, 0.30)),   # axis-1 turntable / gearbox (base top + frame foot)
    1: (["link_1", "link_2"], (-0.45, 0.20), (0.12, 0.30)),  # axis-2 gearbox hub (frame -Y face + lower-arm boss)
    2: (["link_2", "link_3"], (-0.45, 0.00), (0.12, 0.30)),  # axis-3 gearbox hub (upper-arm housing -Y side)
    3: (["link_3", "link_4"], (-0.30, 0.25), (0.10, 0.20)),  # axis-4 bearing ring at the front of the arm housing
    4: (["link_4", "link_5"], None, (0.10, 0.20)),           # axis-5 wrist tilt housing
    5: (["link_5", "link_6"], None, (0.08, 0.12)),           # axis-6 gear housing in the tilt housing nose
}
EXPLORE = False


def measure_all_housings(robot):
    links = {L["name"]: L for L in robot["links"]}
    T0 = fk_with_aim(robot["links"], [0.0] * 6)
    out = []
    for idx in range(6):
        child = [L for L in robot["links"] if L.get("joint") and L["joint"]["index"] == idx][0]["name"]
        names, tw, rw = HOUSING_SPEC[idx]
        Tc_inv = inv_T(T0[child])
        tris = np.concatenate([apply_T(Tc_inv @ T0[n], links[n]["_tris"].reshape(-1, 3)).reshape(-1, 3, 3) for n in names])
        axis = np.asarray(links[child]["joint"]["axis"], float)
        res = measure_housing(tris, axis, np.zeros(3), name=f"irb6700 axis {idx + 1}", t_window=tw, r_window=rw,
                              explore=EXPLORE)
        out.append({"index": idx, "label": LABELS[idx], "link": child, "axis": axis, "center": res["center"],
                    "housingRadius": res["radius"], "housingLength": res["length"], "debug": res["debug"]})
    return out


if __name__ == "__main__":
    if "--explore" in sys.argv:
        EXPLORE = True
    r = build()
    for jj in r["joints"]:
        print(jj["label"], jj["link"], np.round(jj["center"], 3), round(jj["housingRadius"], 3), round(jj["housingLength"], 3))
    for L in r["links"]:
        print(f"{L['name']:18s} mass={L['mass']:8.2f} com={np.round(L['com'], 3)}")
    print("total", sum(L["mass"] for L in r["links"]))
