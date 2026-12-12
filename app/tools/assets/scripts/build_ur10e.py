"""Build the UR10e assets:
  build/ur10e/<link>.glb        uncompressed per-link GLB in the link frame (compressed later by compress.mjs)
  public/mujoco/ur10e.xml       physics-only MJCF with UR's own inertials
  src/sim/robots/ur10e.geometry.json
Sources: UR ROS2 description (kinematics, physical parameters, joint limits, visual meshes + offsets).
"""
from __future__ import annotations

import math
import sys
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import (BUILD, PUBLIC_MUJOCO, SRC_ROBOTS, R_to_quat, rpy_to_R, make_T, apply_T, crease_normals,
                    write_glb, write_json, rot_x, rot_y, rot_z)
import ur10e_source as S
from robot_io import write_mjcf, write_geometry, bounds_at
from housing import measure_housing

OUT = BUILD / "ur10e"

# Neutral PBR colours close to the real e-Series (UR's own DAE colours: LinkGrey 0.82, JointGrey 0.278,
# URBlue (125,173,204)/255, Black 0.033).  Names describe the part so the 3D engineer can restyle by name.
MATERIALS = {
    "ur_tube_aluminium": {"color": "#c9cbcd", "metalness": 0.8, "roughness": 0.38},   # LinkGrey: tubes, tool flange
    "ur_joint_housing": {"color": "#d4d6d8", "metalness": 0.15, "roughness": 0.45},   # JointGrey: joint covers
    "ur_blue_cap": {"color": "#7dadcc", "metalness": 0.0, "roughness": 0.42},         # URBlue: joint lids
    "ur_black_plastic": {"color": "#1a1a1a", "metalness": 0.0, "roughness": 0.6},     # Black: seal rings, base foot
}
DAE_TO_MAT = {"LinkGrey": "ur_tube_aluminium", "JointGrey": "ur_joint_housing",
              "URBlue": "ur_blue_cap", "Black": "ur_black_plastic"}
CREASE_DEG = 32.0
LABELS = ["Base", "Shoulder", "Elbow", "Wrist 1", "Wrist 2", "Wrist 3"]


def build():
    OUT.mkdir(parents=True, exist_ok=True)
    for f in OUT.glob("*.glb"):
        f.unlink()
    kin = S.kinematics()
    phys = S.physical()
    lim = S.limits()

    # ------------------------------------------------------------------ links (URDF frames)
    links = []
    link_vertices = {}
    for i, (name, key, dae) in enumerate(S.LINKS):
        if i == 0:
            pos, quat, joint = [0.0, 0.0, 0.0], [1.0, 0.0, 0.0, 0.0], None
            mass = phys["base_mass"]
            r, h = phys["links"]["base"]["radius"], phys["links"]["base"]["length"]
            Ixx = mass * (3 * r * r + h * h) / 12.0
            I = np.diag([Ixx, Ixx, 0.5 * mass * r * r])        # UR xacro cylinder_inertial, at the origin
            com = np.zeros(3)
        else:
            k = kin[key]
            pos = [k["x"], k["y"], k["z"]]
            quat = R_to_quat(rpy_to_R(k["roll"], k["pitch"], k["yaw"]))
            joint = {"index": i - 1, "axis": [0.0, 0.0, 1.0]}
            mass = phys[f"{key}_mass"]
            c = phys["center_of_mass"][f"{key}_cog"]
            com = np.array([c["x"], c["y"], c["z"]], float)
            rot = phys["rotation"][key]
            Rin = rpy_to_R(rot["roll"], rot["pitch"], rot["yaw"])
            t = phys["tensor"][key]
            Iin = np.array([[t["ixx"], t["ixy"], t["ixz"]], [t["ixy"], t["iyy"], t["iyz"]], [t["ixz"], t["iyz"], t["izz"]]])
            I = Rin @ Iin @ Rin.T                               # inertia about the CoM, expressed in the link frame
        # visual meshes
        groups = S.dae_meshes_in_link_frame(key, dae)
        prims = []
        allv = []
        for dae_mat in ["LinkGrey", "JointGrey", "URBlue", "Black"]:
            if dae_mat not in groups:
                continue
            V, F = groups[dae_mat]
            p, n, f = crease_normals(V, F, CREASE_DEG)
            prims.append({"material": DAE_TO_MAT[dae_mat], "positions": p, "normals": n, "indices": f})
            allv.append(p)
        write_glb(OUT / f"{name}.glb", prims, MATERIALS, node_name=name)
        link_vertices[name] = np.vstack(allv).astype(float)
        links.append({
            "name": name, "parent": None if i == 0 else links[-1]["name"], "pos": pos, "quat": quat,
            "joint": joint, "mass": float(mass), "com": com, "inertia": I,
            "meshes": [{"url": f"/models/ur10e/{name}.glb"}],
            "_groups": {DAE_TO_MAT[k]: v for k, v in groups.items()},
        })

    # ------------------------------------------------------------------ tool flange / payload
    # URDF: flange = wrist_3_link * rpy(0,-pi/2,-pi/2); tool0 = flange * rpy(pi/2,0,pi/2)  (z out of the flange)
    R_tool0 = rpy_to_R(0, -math.pi / 2, -math.pi / 2) @ rpy_to_R(math.pi / 2, 0, math.pi / 2)
    tcp = {"link": "wrist_3", "pos": [0.0, 0.0, 0.0], "quat": R_to_quat(R_tool0)}
    links.append({
        "name": "payload", "parent": "wrist_3", "pos": tcp["pos"], "quat": tcp["quat"], "joint": None,
        "mass": 0.001, "com": np.zeros(3), "inertia": np.eye(3) * 1e-7, "meshes": [],
    })

    # ------------------------------------------------------------------ limits
    jl = []
    for jn in S.UR_JOINTS:
        L = lim[jn]
        jl.append({"lower": L["min_position"], "upper": L["max_position"], "maxSpeed": L["max_velocity"],
                   "effort": L["max_effort"]})

    home = [0.0, -math.pi / 2, math.pi / 2, -math.pi / 2, -math.pi / 2, 0.0]
    service = [0.0, -math.pi / 2, 2.6, -2.6, -math.pi / 2, 0.0]

    robot = {
        "model": "ur10e",
        "displayName": "Universal Robots UR10e",
        "mjcf": "/mujoco/ur10e.xml",
        "links": links,
        "materials": MATERIALS,
        "tcp": tcp,
        "home": home,
        "service": service,
        "jointLimits": jl,
        "keyframes": {"home": home, "service": service},
        "mjcf_comments": [
            "Kinematics, masses, centres of mass, inertia tensors and joint limits: Universal Robots",
            "Universal_Robots_ROS2_Description config/ur10e/*.yaml (BSD-3-Clause). Body frames = URDF link frames;",
            "body 'base' = URDF base_link_inertia = UR controller Base frame. Joint angles = UR controller joint angles.",
            "Base mass 4.0 kg is UR's own value, flagged in their file as 'might be incorrect'.",
            "Payload body: placeholder 0.001 kg at the tool flange (tool0 frame, z out of the flange).",
        ],
    }

    # ------------------------------------------------------------------ joint housings (measured from meshes)
    robot["joints"] = measure_all_housings(robot)

    # ------------------------------------------------------------------ bounds at home
    lo, hi = bounds_at(robot, home, link_vertices)
    robot["bounds"] = (lo, hi)

    write_mjcf(robot, PUBLIC_MUJOCO / "ur10e.xml")
    write_geometry(robot, SRC_ROBOTS / "ur10e.geometry.json")
    # sidecar with extra data for check.py / notes (not used by the app)
    write_json(BUILD / "ur10e.meta.json", {
        "effort": [j["effort"] for j in jl],
        "triangles": {L["name"]: int(sum(len(g[1]) for g in L.get("_groups", {}).values())) for L in links},
        "housing_debug": [j.get("debug") for j in robot["joints"]],
    })
    print("ur10e: wrote GLBs to", OUT)
    return robot


# Housing measurement windows (child-frame axial coordinate t along the joint axis, metres) were chosen
# by looking at the coaxial-cylinder histogram printed by housing.py --explore; the measurement itself
# (radius and axial extent of the dominant coaxial cylinder) is automatic.
HOUSING_SPEC = {
    # joint index: (parent link, child link, which links' meshes form the housing, materials considered)
    0: ("base", "shoulder", ["base", "shoulder"]),
    1: ("shoulder", "upper_arm", ["shoulder", "upper_arm"]),
    2: ("upper_arm", "forearm", ["upper_arm", "forearm"]),
    3: ("forearm", "wrist_1", ["forearm", "wrist_1"]),
    4: ("wrist_1", "wrist_2", ["wrist_1", "wrist_2"]),
    5: ("wrist_2", "wrist_3", ["wrist_2", "wrist_3"]),
}


def measure_all_housings(robot):
    from robot_io import fk_with_aim
    from common import inv_T
    links = {L["name"]: L for L in robot["links"]}
    T0 = fk_with_aim(robot["links"], [0.0] * 6)
    out = []
    for idx in range(6):
        parent, child, mesh_links = HOUSING_SPEC[idx]
        Tc_inv = inv_T(T0[child])
        tris = []
        for ln in mesh_links:
            for mat, (V, F) in links[ln]["_groups"].items():
                Vc = apply_T(Tc_inv @ T0[ln], V)
                tris.append(Vc[F])
        tris = np.concatenate(tris)
        axis = np.asarray(links[child]["joint"]["axis"], float)
        res = measure_housing(tris, axis, origin=np.zeros(3), name=f"ur10e joint {idx + 1}")
        out.append({"index": idx, "label": LABELS[idx], "link": child, "axis": axis,
                    "center": res["center"], "housingRadius": res["radius"], "housingLength": res["length"],
                    "debug": res["debug"]})
    return out


if __name__ == "__main__":
    build()
