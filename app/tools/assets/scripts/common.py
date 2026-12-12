"""Shared helpers for the Reef robot asset pipeline.

Conventions used everywhere in this pipeline:
  * Right-handed, Z-up, metres, radians.
  * Quaternions are [w, x, y, z] (MuJoCo order).
  * URDF rpy = fixed-axis roll(x), pitch(y), yaw(z):  R = Rz(yaw) @ Ry(pitch) @ Rx(roll).
  * A transform T is a 4x4 homogeneous matrix mapping child-frame coordinates into parent-frame coordinates.
"""
from __future__ import annotations

import json
import math
import os
import struct
from pathlib import Path

import numpy as np

TOOLS = Path(__file__).resolve().parent.parent          # app/tools/assets
APP = TOOLS.parent.parent                                # app/
SOURCES = TOOLS / "sources"
BUILD = TOOLS / "build"
PUBLIC_MODELS = APP / "public" / "models"
PUBLIC_MUJOCO = APP / "public" / "mujoco"
SRC_ROBOTS = APP / "src" / "sim" / "robots"


# --------------------------------------------------------------------------- rotations
def rot_x(a):
    c, s = math.cos(a), math.sin(a)
    return np.array([[1, 0, 0], [0, c, -s], [0, s, c]], float)


def rot_y(a):
    c, s = math.cos(a), math.sin(a)
    return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]], float)


def rot_z(a):
    c, s = math.cos(a), math.sin(a)
    return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]], float)


def rpy_to_R(roll, pitch, yaw):
    return rot_z(yaw) @ rot_y(pitch) @ rot_x(roll)


def axis_angle_R(axis, angle):
    axis = np.asarray(axis, float)
    axis = axis / np.linalg.norm(axis)
    x, y, z = axis
    c, s = math.cos(angle), math.sin(angle)
    C = 1 - c
    return np.array([
        [c + x * x * C, x * y * C - z * s, x * z * C + y * s],
        [y * x * C + z * s, c + y * y * C, y * z * C - x * s],
        [z * x * C - y * s, z * y * C + x * s, c + z * z * C],
    ])


def R_to_quat(R):
    """Rotation matrix -> unit quaternion [w,x,y,z] with w >= 0."""
    R = np.asarray(R, float)
    t = np.trace(R)
    if t > 0:
        s = math.sqrt(t + 1.0) * 2
        w = 0.25 * s
        x = (R[2, 1] - R[1, 2]) / s
        y = (R[0, 2] - R[2, 0]) / s
        z = (R[1, 0] - R[0, 1]) / s
    elif R[0, 0] > R[1, 1] and R[0, 0] > R[2, 2]:
        s = math.sqrt(1.0 + R[0, 0] - R[1, 1] - R[2, 2]) * 2
        w = (R[2, 1] - R[1, 2]) / s
        x = 0.25 * s
        y = (R[0, 1] + R[1, 0]) / s
        z = (R[0, 2] + R[2, 0]) / s
    elif R[1, 1] > R[2, 2]:
        s = math.sqrt(1.0 + R[1, 1] - R[0, 0] - R[2, 2]) * 2
        w = (R[0, 2] - R[2, 0]) / s
        x = (R[0, 1] + R[1, 0]) / s
        y = 0.25 * s
        z = (R[1, 2] + R[2, 1]) / s
    else:
        s = math.sqrt(1.0 + R[2, 2] - R[0, 0] - R[1, 1]) * 2
        w = (R[1, 0] - R[0, 1]) / s
        x = (R[0, 2] + R[2, 0]) / s
        y = (R[1, 2] + R[2, 1]) / s
        z = 0.25 * s
    q = np.array([w, x, y, z])
    q /= np.linalg.norm(q)
    if q[0] < 0:
        q = -q
    return q


def quat_to_R(q):
    w, x, y, z = np.asarray(q, float) / np.linalg.norm(q)
    return np.array([
        [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)],
        [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
        [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)],
    ])


def make_T(R=None, p=None):
    T = np.eye(4)
    if R is not None:
        T[:3, :3] = R
    if p is not None:
        T[:3, 3] = p
    return T


def inv_T(T):
    Ti = np.eye(4)
    Ti[:3, :3] = T[:3, :3].T
    Ti[:3, 3] = -T[:3, :3].T @ T[:3, 3]
    return Ti


def apply_T(T, pts):
    pts = np.asarray(pts, float)
    return pts @ T[:3, :3].T + T[:3, 3]


def clean(v, nd=9):
    """Round for JSON/XML output and kill -0.0 and float noise."""
    a = np.round(np.asarray(v, float), nd)
    a[np.abs(a) < 10 ** (-nd)] = 0.0
    return [float(x) for x in a.ravel()]


def fmt(v, nd=9):
    return " ".join(f"{x:.{nd}g}" if abs(x) >= 1e-12 else "0" for x in clean(v, nd))


# --------------------------------------------------------------------------- forward kinematics
def chain_fk(links, q):
    """links: list of dicts {name,parent,pos,quat,joint:{index,axis}|None} (parent before child).
    Returns {name: 4x4 world(base-frame) transform}."""
    out = {}
    for L in links:
        T_parent = np.eye(4) if L["parent"] is None else out[L["parent"]]
        T = T_parent @ make_T(quat_to_R(L["quat"]), L["pos"])
        if L.get("joint"):
            T = T @ make_T(axis_angle_R(L["joint"]["axis"], q[L["joint"]["index"]]))
        out[L["name"]] = T
    return out


# --------------------------------------------------------------------------- meshes
def weld(vertices, faces, tol=1e-6):
    """Merge vertices closer than tol (by rounding to a grid); drop degenerate faces."""
    v = np.asarray(vertices, float)
    key = np.round(v / tol).astype(np.int64)
    _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True)
    nv = v[first]
    nf = inv.ravel()[np.asarray(faces, np.int64)]
    ok = (nf[:, 0] != nf[:, 1]) & (nf[:, 1] != nf[:, 2]) & (nf[:, 0] != nf[:, 2])
    return nv, nf[ok]


def crease_normals(vertices, faces, angle_deg=35.0):
    """Auto-smooth: split vertices along edges whose dihedral angle exceeds angle_deg and give every
    remaining vertex the corner-angle-weighted average normal of the faces in its smoothing fan.
    Works per vertex (like Blender's auto smooth), so a sharp edge stays sharp even when the two
    faces are also connected through a smooth path elsewhere.
    Returns (positions float32 Nx3, normals float32 Nx3, faces uint32 Mx3)."""
    import trimesh
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components

    v, f = weld(vertices, faces)
    m = trimesh.Trimesh(v, f, process=False)
    fn = m.face_normals
    nF = len(f)
    # corner angles for weighting
    p = v[f]                                            # (F,3,3)
    def ang(a, b, c):
        u, w = b - a, c - a
        nu = np.linalg.norm(u, axis=1); nw = np.linalg.norm(w, axis=1)
        cosv = np.einsum("ij,ij->i", u, w) / np.maximum(nu * nw, 1e-20)
        return np.arccos(np.clip(cosv, -1, 1))
    corner_w = np.stack([ang(p[:, 0], p[:, 1], p[:, 2]), ang(p[:, 1], p[:, 2], p[:, 0]),
                         ang(p[:, 2], p[:, 0], p[:, 1])], 1)
    adj = m.face_adjacency                               # (E,2) face pairs
    edges = m.face_adjacency_edges                       # (E,2) vertex ids
    angles = m.face_adjacency_angles
    smooth = angles < np.radians(angle_deg)
    adj, edges = adj[smooth], edges[smooth]
    # corner id = face*3 + local index of vertex in that face
    def corner(fids, vids):
        loc = np.argmax(f[fids] == vids[:, None], axis=1)
        return fids * 3 + loc
    rows, cols = [], []
    for k in (0, 1):
        rows.append(corner(adj[:, 0], edges[:, k]))
        cols.append(corner(adj[:, 1], edges[:, k]))
    rows = np.concatenate(rows); cols = np.concatenate(cols)
    n = nF * 3
    g = coo_matrix((np.ones(len(rows)), (rows, cols)), shape=(n, n))
    ncomp, label = connected_components(g, directed=False)
    # new vertex per component
    corner_vid = f.ravel()
    pos = np.zeros((ncomp, 3))
    pos[label] = v[corner_vid]
    nrm = np.zeros((ncomp, 3))
    np.add.at(nrm, label, (fn[:, None, :] * corner_w[:, :, None]).reshape(-1, 3))
    ln = np.linalg.norm(nrm, axis=1, keepdims=True)
    nrm = np.where(ln > 1e-12, nrm / np.maximum(ln, 1e-12), np.array([0, 0, 1.0]))
    new_faces = label.reshape(-1, 3)
    return pos.astype(np.float32), nrm.astype(np.float32), new_faces.astype(np.uint32)


def write_glb(path, primitives, materials, node_name=None, extras=None):
    """Minimal deterministic glTF 2.0 binary writer.

    primitives: list of dicts {material: str, positions: (N,3), normals: (N,3), indices: (M,3)}
    materials:  {name: {"color": "#rrggbb", "metalness": f, "roughness": f}}
    One mesh with one primitive per entry, one node, no transform (the link frame).
    """
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    mat_names = []
    for p in primitives:
        if p["material"] not in mat_names:
            mat_names.append(p["material"])

    bin_chunks = []
    offset = 0
    buffer_views, accessors, gl_prims = [], [], []

    def add_view(data: bytes, target):
        nonlocal offset
        pad = (-offset) % 4
        if pad:
            bin_chunks.append(b"\x00" * pad)
            offset += pad
        buffer_views.append({"buffer": 0, "byteOffset": offset, "byteLength": len(data), "target": target})
        bin_chunks.append(data)
        offset += len(data)
        return len(buffer_views) - 1

    for p in primitives:
        pos = np.ascontiguousarray(p["positions"], np.float32)
        nrm = np.ascontiguousarray(p["normals"], np.float32)
        nrm = nrm / np.maximum(np.linalg.norm(nrm, axis=1, keepdims=True), 1e-12)
        idx = np.ascontiguousarray(p["indices"], np.uint32).ravel()
        v_pos = add_view(pos.tobytes(), 34962)
        accessors.append({"bufferView": v_pos, "componentType": 5126, "count": len(pos), "type": "VEC3",
                          "min": pos.min(0).tolist(), "max": pos.max(0).tolist()})
        a_pos = len(accessors) - 1
        v_nrm = add_view(nrm.astype(np.float32).tobytes(), 34962)
        accessors.append({"bufferView": v_nrm, "componentType": 5126, "count": len(nrm), "type": "VEC3"})
        a_nrm = len(accessors) - 1
        v_idx = add_view(idx.tobytes(), 34963)
        accessors.append({"bufferView": v_idx, "componentType": 5125, "count": int(idx.size), "type": "SCALAR"})
        a_idx = len(accessors) - 1
        gl_prims.append({"attributes": {"POSITION": a_pos, "NORMAL": a_nrm}, "indices": a_idx,
                         "material": mat_names.index(p["material"]), "mode": 4})

    def hex_to_lin(h):
        h = h.lstrip("#")
        srgb = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
        lin = [c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in srgb]
        return lin + [1.0]

    gl_mats = []
    for n in mat_names:
        m = materials[n]
        gl_mats.append({"name": n, "pbrMetallicRoughness": {
            "baseColorFactor": [round(c, 6) for c in hex_to_lin(m["color"])],
            "metallicFactor": m["metalness"], "roughnessFactor": m["roughness"]}})

    binary = b"".join(bin_chunks)
    binary += b"\x00" * ((-len(binary)) % 4)
    name = node_name or path.stem
    gltf = {
        "asset": {"version": "2.0", "generator": "reef-assets/common.py"},
        "scene": 0,
        "scenes": [{"name": name, "nodes": [0]}],
        "nodes": [{"name": name, "mesh": 0}],
        "meshes": [{"name": name, "primitives": gl_prims}],
        "materials": gl_mats,
        "buffers": [{"byteLength": len(binary)}],
        "bufferViews": buffer_views,
        "accessors": accessors,
    }
    if extras:
        gltf["scenes"][0]["extras"] = extras
    js = json.dumps(gltf, separators=(",", ":")).encode()
    js += b" " * ((-len(js)) % 4)
    total = 12 + 8 + len(js) + 8 + len(binary)
    with open(path, "wb") as f:
        f.write(struct.pack("<III", 0x46546C67, 2, total))
        f.write(struct.pack("<II", len(js), 0x4E4F534A))
        f.write(js)
        f.write(struct.pack("<II", len(binary), 0x004E4942))
        f.write(binary)
    return path


def write_json(path, obj):
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    with open(path, "w") as f:
        json.dump(obj, f, indent=2)
        f.write("\n")


# --------------------------------------------------------------------------- inertia helpers
def box_like_inertia_solid_cylinder(mass, radius, length, axis):
    """Inertia tensor (about own centre) of a solid cylinder whose axis is `axis` (unit, any direction)."""
    a = np.asarray(axis, float)
    a /= np.linalg.norm(a)
    Ia = 0.5 * mass * radius ** 2
    It = mass * (3 * radius ** 2 + length ** 2) / 12.0
    return It * np.eye(3) + (Ia - It) * np.outer(a, a)


def parallel_axis(I_c, mass, d):
    d = np.asarray(d, float)
    return I_c + mass * (np.dot(d, d) * np.eye(3) - np.outer(d, d))


def combine_inertials(parts):
    """parts: list of (mass, com(3), I_about_com(3x3)) in a common frame -> (mass, com, I_about_com)."""
    M = sum(p[0] for p in parts)
    c = sum(p[0] * np.asarray(p[1], float) for p in parts) / M
    I = np.zeros((3, 3))
    for m, com, Ic in parts:
        I += parallel_axis(np.asarray(Ic, float), m, np.asarray(com, float) - c)
    return M, c, I


def voxel_mass_props(mesh, pitch=0.005):
    """Uniform-density (rho = 1) volume, centre of mass and inertia about the CoM of the solid enclosed by
    `mesh`, from a filled voxelisation.  Robust to small holes / non-watertight shells.  Returns
    (volume, com, I, points) where points are the voxel centres (for region splitting)."""
    vg = mesh.voxelized(pitch).fill()
    P = np.asarray(vg.points, float)
    return props_from_points(P, pitch) + (P,)


def props_from_points(P, pitch):
    dv = pitch ** 3
    vol = len(P) * dv
    com = P.mean(0)
    d = P - com
    I = dv * (np.sum(d * d) * np.eye(3) - d.T @ d)
    I += np.eye(3) * vol * pitch ** 2 / 6.0          # each voxel's own (cube) inertia
    return vol, com, I
