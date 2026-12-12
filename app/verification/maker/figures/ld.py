import json, sys
from collections import Counter, defaultdict
P = json.load(open(sys.argv[1]))
x0, x1, y0, y1 = [float(v) for v in sys.argv[2:6]]   # pixel coords of L=0, L=Lmax_grid, Z=0, Z=Zmax_grid
Lg, Zg = float(sys.argv[6]), float(sys.argv[7])
L = lambda x: (x - x0) / (x1 - x0) * Lg
Z = lambda y: (y - y0) / (y1 - y0) * Zg
inside = [p for p in P if all(x0-3 <= x <= x1+3 and min(y0,y1)-3 <= y <= max(y0,y1)+3 for x, y in p['pts'])]
print(Counter(p['lw'] for p in inside))
lw = float(sys.argv[8]) if len(sys.argv) > 8 else None
segs = [p for p in inside if lw is None or abs(p['lw'] - lw) < 1e-6]
# chain segments into polylines by matching endpoints
pts = []
for p in segs:
    for a, b in zip(p['pts'][:-1], p['pts'][1:]):
        pts.append((tuple(a), tuple(b)))
adj = defaultdict(list)
key = lambda q: (round(q[0], 1), round(q[1], 1))
for a, b in pts:
    adj[key(a)].append(key(b)); adj[key(b)].append(key(a))
seen = set(); chains = []
for n in adj:
    if n in seen or len(adj[n]) != 1: continue
    chain = [n]; seen.add(n); cur = n
    while True:
        nxt = [m for m in adj[cur] if m not in seen]
        if not nxt: break
        cur = nxt[0]; seen.add(cur); chain.append(cur)
    chains.append(chain)
for c in sorted(chains, key=lambda c: -len(c)):
    if len(c) < 3: continue
    print(len(c), " ".join(f"({L(x):.3f},{Z(y):.3f})" for x, y in c))
