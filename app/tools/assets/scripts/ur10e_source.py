"""Read the UR10e sources: UR's ROS2 description YAMLs (maker data) and visual DAE meshes, plus the
Menagerie MJCF/OBJ (used only as an independent cross-check of the mesh placement)."""
from __future__ import annotations

import math
import re
from pathlib import Path

import numpy as np
import yaml

from common import SOURCES, rpy_to_R, make_T, R_to_quat

UR = SOURCES / "ur_description"
MEN = SOURCES / "menagerie" / "universal_robots_ur10e"

# our link name -> (UR yaml key, DAE file name)
LINKS = [
    ("base", "base", "base"),
    ("shoulder", "shoulder", "shoulder"),
    ("upper_arm", "upper_arm", "upperarm"),
    ("forearm", "forearm", "forearm"),
    ("wrist_1", "wrist_1", "wrist1"),
    ("wrist_2", "wrist_2", "wrist2"),
    ("wrist_3", "wrist_3", "wrist3"),
]
UR_JOINTS = ["shoulder_pan_joint", "shoulder_lift_joint", "elbow_joint", "wrist_1_joint", "wrist_2_joint", "wrist_3_joint"]


class _Loader(yaml.SafeLoader):
    pass


def _degrees(loader, node):
    return math.radians(float(loader.construct_scalar(node)))


_Loader.add_constructor("!degrees", _degrees)


def load_yaml(name):
    with open(UR / "config" / "ur10e" / name) as f:
        return yaml.load(f, Loader=_Loader)


def kinematics():
    return load_yaml("default_kinematics.yaml")["kinematics"]


def physical():
    return load_yaml("physical_parameters.yaml")["inertia_parameters"]


def limits():
    return load_yaml("joint_limits.yaml")["joint_limits"]


def visual():
    return load_yaml("visual_parameters.yaml")["mesh_files"]


def dae_meshes_in_link_frame(link_key, dae_name):
    """Return {material_name: (V (N,3), F (M,3))} for one link, in the URDF link frame."""
    import trimesh

    vp = visual()[link_key]["mesh_offset"]
    T_vis = make_T(rpy_to_R(vp["roll"], vp["pitch"], vp["yaw"]), [vp["x"], vp["y"], vp["z"]])
    path = UR / "meshes" / "ur10e" / "visual" / f"{dae_name}.dae"
    scene = trimesh.load(str(path), force="scene")
    # map geometry -> collada material name (trimesh drops names; recover from the file)
    text = path.read_text()
    out = {}
    for node in scene.graph.nodes_geometry:
        T_node, gname = scene.graph[node]
        g = scene.geometry[gname]
        mname = _collada_material_for_geometry(text, gname)
        V = np.asarray(g.vertices, float) @ T_node[:3, :3].T + T_node[:3, 3]
        V = V @ T_vis[:3, :3].T + T_vis[:3, 3]
        F = np.asarray(g.faces, np.int64)
        if mname in out:
            V0, F0 = out[mname]
            out[mname] = (np.vstack([V0, V]), np.vstack([F0, F + len(V0)]))
        else:
            out[mname] = (V, F)
    return out


def _collada_material_for_geometry(text, gname):
    # geometry ids look like eSeries_UR10e_010-mesh; the <triangles material="X-material"> inside it names the material
    m = re.search(r'<geometry id="%s"[^>]*>(.*?)</geometry>' % re.escape(gname), text, re.S)
    if not m:
        raise RuntimeError(f"geometry {gname} not found")
    mm = re.search(r'<(?:triangles|polylist|polygons)[^>]*material="([^"]+)"', m.group(1))
    sym = mm.group(1)
    # instance_material symbol -> target material id -> name
    im = re.search(r'<instance_material symbol="%s" target="#([^"]+)"' % re.escape(sym), text)
    mid = im.group(1) if im else sym
    nm = re.search(r'<material id="%s" name="([^"]+)"' % re.escape(mid), text)
    return nm.group(1) if nm else mid


def menagerie_world_vertices_q0():
    """Menagerie visual meshes in Menagerie world coordinates at qpos = 0 (via native MuJoCo)."""
    import mujoco

    m = mujoco.MjModel.from_xml_path(str(MEN / "ur10e.xml"))
    d = mujoco.MjData(m)
    mujoco.mj_forward(m, d)
    out = {}
    for g in range(m.ngeom):
        if m.geom_type[g] != mujoco.mjtGeom.mjGEOM_MESH:
            continue
        mid = m.geom_dataid[g]
        va, vn = m.mesh_vertadr[mid], m.mesh_vertnum[mid]
        V = m.mesh_vert[va:va + vn].astype(float)          # mesh frame (recentred by MuJoCo)
        # geom pose in world already includes the mesh re-centring offset
        R = d.geom_xmat[g].reshape(3, 3)
        P = V @ R.T + d.geom_xpos[g]
        body = mujoco.mj_id2name(m, mujoco.mjtObj.mjOBJ_BODY, m.geom_bodyid[g])
        out.setdefault(body, []).append(P)
    return {k: np.vstack(v) for k, v in out.items()}
