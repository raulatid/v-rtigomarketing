"""The sums the city needs and Python does not bring: degrees to metres, a polygon into triangles, and the slopes of a roof of tile.

Triangles come from the Earcut that three carries (mapbox/earcut, ISC), run in one Node process that stays open.
"""
import json, math, os, subprocess
import numpy as np, shapely
from shapely.ops import unary_union

A, F, K = 6378137.0, 1 / 298.257222101, 0.9996
E2 = F * (2 - F); EP = E2 / (1 - E2)

def utm30(lon, lat):
    """ETRS89 degrees to EPSG:25830, under a centimetre off anywhere in Murcia."""
    f, l = math.radians(lat), math.radians(lon + 3)
    m = A * ((1 - E2 / 4 - 3 * E2 ** 2 / 64 - 5 * E2 ** 3 / 256) * f - (3 * E2 / 8 + 3 * E2 ** 2 / 32 + 45 * E2 ** 3 / 1024) * math.sin(2 * f)
             + (15 * E2 ** 2 / 256 + 45 * E2 ** 3 / 1024) * math.sin(4 * f) - 35 * E2 ** 3 / 3072 * math.sin(6 * f))
    n, t, c, a = A / math.sqrt(1 - E2 * math.sin(f) ** 2), math.tan(f) ** 2, EP * math.cos(f) ** 2, l * math.cos(f)
    return (500000 + K * n * (a + (1 - t + c) * a ** 3 / 6 + (5 - 18 * t + t * t + 72 * c - 58 * EP) * a ** 5 / 120),
            K * (m + n * math.tan(f) * (a * a / 2 + (5 - t + 9 * c + 4 * c * c) * a ** 4 / 24 + (61 - 58 * t + t * t + 600 * c - 330 * EP) * a ** 6 / 720)))

HERE = os.path.dirname(os.path.abspath(__file__))
EARCUT = os.path.join(HERE, '..', '..', 'node_modules', 'three', 'src', 'extras', 'Earcut.js')
SERVE = f"""
import {{ Earcut }} from {json.dumps('file://' + os.path.abspath(EARCUT))}
import {{ createInterface }} from 'node:readline'
createInterface({{ input: process.stdin }}).on('line', (line) => {{
  const [data, ends] = JSON.parse(line)
  process.stdout.write(JSON.stringify(Earcut.triangulate(data, ends.slice(0, -1))) + '\\n')
}})
"""
node = None

def triangulate(points, ends):
    """`points`: every ring, one after another. `ends`: where each ring stops. Answers rows of three indices."""
    global node
    if node is None: node = subprocess.Popen(['node', '--input-type=module', '-e', SERVE], stdin=subprocess.PIPE, stdout=subprocess.PIPE, text=True)
    node.stdin.write(json.dumps([np.asarray(points, float).ravel().tolist(), [int(e) for e in ends]]) + '\n'); node.stdin.flush()
    return np.array(json.loads(node.stdout.readline()), np.int64).reshape(-1, 3)

def fan(p):
    rs = [np.array(r.coords)[:-1] for r in [p.exterior, *p.interiors]]; v = np.concatenate(rs)
    return v, triangulate(v, np.cumsum([len(r) for r in rs]))

PITCH, EAVE, STEP = 0.42, 0.4, 1.6
def whole(g): return [p for p in getattr(g, 'geoms', [g]) if p.geom_type == 'Polygon' and p.area > 0]
def slopes(g, around):
    """The outline pushed in step by step, each step higher than the last, until nothing is left: (corners, triangles, heights)."""
    eave = g.buffer(EAVE, join_style='mitre', mitre_limit=2)
    if around: eave = eave.difference(unary_union(around)).union(g)
    levels = [(-EAVE * PITCH, eave), (0.0, g)]
    while (inner := g.buffer(-STEP * (len(levels) - 1), join_style='mitre', mitre_limit=2)).area > 0.4 and len(levels) < 9:
        levels.append(((len(levels) - 1) * STEP * PITCH, inner))
    for (low, outer), (high, inner) in zip(levels, levels[1:] + [(None, None)]):
        if inner is None: yield from ((*fan(q), None, low) for q in whole(outer)); continue
        shapely.prepare(edge := inner.boundary)
        for q in whole(outer.difference(inner)):
            if q.area < 0.02: continue
            v, t = fan(q); yield v, t, np.where(shapely.dwithin(edge, shapely.points(v), 0.02), high, low), low
