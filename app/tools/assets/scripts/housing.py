"""Measure the cylindrical joint housing around a joint axis directly from mesh triangles.

Method: keep triangles whose normal points radially outward from the joint axis (|n.axis| < 0.2 and
n.r_hat > 0.93), i.e. pieces of surfaces of revolution coaxial with the joint.  Histogram them by radius,
area-weighted (2 mm bins).  The housing is the coaxial cylinder carrying the most area inside the given
axial/radial window; its radius is the area-weighted mean radius of that cluster and its length the
axial extent (1st-99th area percentile) of the cluster.  The centre is the mid-point of that extent on
the joint axis.
"""
from __future__ import annotations

import numpy as np


def _tri_props(tris):
    a, b, c = tris[:, 0], tris[:, 1], tris[:, 2]
    n = np.cross(b - a, c - a)
    area2 = np.linalg.norm(n, axis=1)
    n = n / np.maximum(area2[:, None], 1e-20)
    return (a + b + c) / 3.0, n, 0.5 * area2


def coaxial_faces(tris, axis, origin):
    axis = np.asarray(axis, float) / np.linalg.norm(axis)
    cen, n, area = _tri_props(np.asarray(tris, float))
    rel = cen - origin
    t = rel @ axis
    rv = rel - t[:, None] * axis
    r = np.linalg.norm(rv, axis=1)
    rh = rv / np.maximum(r[:, None], 1e-12)
    radial = np.einsum("ij,ij->i", n, rh)
    along = np.abs(n @ axis)
    keep = (along < 0.2) & (radial > 0.93) & (r > 0.01)
    return r[keep], t[keep], area[keep]


def wpercentile(x, w, q):
    o = np.argsort(x)
    x, w = x[o], w[o]
    cw = np.cumsum(w) / w.sum()
    return float(np.interp(q / 100.0, cw, x))


def clusters(r, t, a, bin_mm=2.0):
    bins = np.arange(0, r.max() + 0.004, bin_mm / 1000.0)
    h, e = np.histogram(r, bins=bins, weights=a)
    h = np.convolve(h, np.ones(3), mode="same")       # +-1 bin: a cylinder whose radius straddles bins stays one peak
    out = []
    taken = np.zeros(len(h), bool)
    for i in np.argsort(-h):
        if len(out) >= 12:
            break
        if taken[max(0, i - 2):i + 3].any():           # non-maximum suppression: one entry per peak
            continue
        taken[i] = True
        if h[i] <= 0:
            continue
        m = (r >= e[i] - 0.002) & (r < e[i + 1] + 0.002)
        out.append({"r": float(np.average(r[m], weights=a[m])), "area_cm2": float(a[m].sum() * 1e4),
                    "t_lo": wpercentile(t[m], a[m], 1), "t_hi": wpercentile(t[m], a[m], 99)})
    return out


def measure_housing(tris, axis, origin=np.zeros(3), name="", t_window=None, r_window=None, pick=None,
                    explore=False):
    axis = np.asarray(axis, float) / np.linalg.norm(axis)
    r, t, a = coaxial_faces(tris, axis, np.asarray(origin, float))
    m = np.ones(len(r), bool)
    if t_window is not None:
        m &= (t >= t_window[0]) & (t <= t_window[1])
    if r_window is not None:
        m &= (r >= r_window[0]) & (r <= r_window[1])
    r, t, a = r[m], t[m], a[m]
    cl = clusters(r, t, a)
    if explore or not cl:
        print(f"[{name}] coaxial clusters (r mm, area cm2, t range mm):")
        for c in cl:
            print(f"    r={c['r'] * 1000:7.1f}  area={c['area_cm2']:8.1f}  t=[{c['t_lo'] * 1000:7.1f}, {c['t_hi'] * 1000:7.1f}]")
    if not cl:
        raise RuntimeError(f"no coaxial surface found for {name}")
    best = cl[0] if pick is None else pick(cl)
    # refine: all faces within +-3 mm of that radius
    sel = np.abs(r - best["r"]) < 0.003
    radius = float(np.average(r[sel], weights=a[sel]))
    t_lo, t_hi = wpercentile(t[sel], a[sel], 1), wpercentile(t[sel], a[sel], 99)
    center = np.asarray(origin, float) + axis * 0.5 * (t_lo + t_hi)
    return {"radius": radius, "length": float(t_hi - t_lo), "center": center,
            "debug": {"clusters": cl[:6], "t_lo": t_lo, "t_hi": t_hi}}
