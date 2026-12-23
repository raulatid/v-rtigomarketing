"""Murcia as it is, packed for the home page.

In:  cat/b.json, cat/p.json   Catastro (INSPIRE buildings and their parts), cut to the centre
     osm/o.json               OpenStreetMap, `out body geom`
     orto/o.png               IGN aerial photograph (PNOA), 0.5 m per pixel: the colour of the roofs, and every tree (canopy.py)
     fachadas.jsonl           beside this script: what each facade is like, read off the Catastro's photographs
Out: murcia.bin + murcia.json (layout and names)

Frame: metres, x east, z south, origin at the foot of the cathedral's tower.
"""
import colorsys, json, math, struct, sys, collections, os, pickle, time
from multiprocessing import get_context
import numpy as np, shapely
from shapely.geometry import Polygon, LineString, Point, box, MultiPolygon
from shapely.ops import unary_union, polygonize, linemerge
from shapely import STRtree
from PIL import Image, ImageDraw
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import canopy, facades, plane

SRC, OUT = sys.argv[1], sys.argv[2]
X0, Y0 = 662716, 4204160
OX, OY = 1634.0, 1573.0
W, H = 3012.0, 3168.0
TILE = 128.0
AREA = box(-OX + 6, OY - H + 6, W - OX - 6, OY - 6)
started = time.time()
def say(*a): print(f'{time.time() - started:5.1f}s', *a, flush=True)
def ll(lon, lat):
    e, n = plane.utm30(lon, lat); return (e - X0 - OX, -(n - Y0 - OY))
def loc(p): return (p[0] - OX, -(p[1] - OY))
def polys(g):
    if g is None or g.is_empty: return []
    if g.geom_type == 'Polygon': return [g]
    if hasattr(g, 'geoms'): return [q for s in g.geoms for q in polys(s)]
    return []
def lines(g):
    if g.is_empty: return []
    if g.geom_type in ('LineString', 'LinearRing'): return [g]
    return [q for s in getattr(g, 'geoms', []) for q in lines(s)]

osm = json.load(open(f'{SRC}/osm/o.json'))['elements']
def geom(e):
    if 'geometry' in e: return [ll(p['lon'], p['lat']) for p in e['geometry']]
def area(e):
    if e['type'] == 'way':
        g = geom(e)
        if g and len(g) > 3 and g[0] == g[-1]: return shapely.make_valid(Polygon(g))
        return None
    if e['type'] == 'relation':
        o = [LineString(geom(m)) for m in e['members'] if m['type'] == 'way' and 'geometry' in m and m.get('role') != 'inner' and len(m['geometry']) > 1]
        i = [LineString(geom(m)) for m in e['members'] if m['type'] == 'way' and 'geometry' in m and m.get('role') == 'inner' and len(m['geometry']) > 1]
        out = unary_union(list(polygonize(unary_union(o)))) if o else None
        if out is not None and i: out = out.difference(unary_union(list(polygonize(unary_union(i)))))
        return out
T = lambda e: e.get('tags', {})

# --- Buildings ---------------------------------------------------------------
meta = {b['id']: b for b in json.load(open(f'{SRC}/cat/b.json'))}
# Built stone by stone in src/city/landmarks: they leave the packed city and only their plan travels.
MODELLED = {27865525: 'catedral', 7907674: 'ayuntamiento', 7907676: 'episcopal', 553602057: 'moneo', 27907763: 'romea',
            688734896: 'almodovar', 723797065: 'victoria', 178777291: 'domingo', 2854867: 'toros',
            112046890: 'casino', 307703068: 'almudi', 626719603: 'veronicas', 748955736: 'circo',
            373763500: 'catalina', 194836909: 'sanpedro', 553706187: 'sannicolas', 156743296: 'sanbartolome', 105665348: 'sanlorenzo',
            105665314: 'merced', 553602072: 'sanjuan', 54851486: 'carmen',
            55166190: 'eulalia', 724617070: 'sanmiguel', 732685505: 'sanesteban', 274929890: 'sanandres', 274929891: 'salzillo',
            275672283: 'sanantolin', 350921869: 'santaana', 7926904: 'agustinas',
            576657591: 'banco', 723883334: 'campuzano', 1124168563: 'vinader', 724156031: 'mubam', 7563312: 'arqueologico',
            10128715: 'palaciosanesteban', 1504272: 'derecho', 553710033: 'almacenes', 39968530: 'auditorio', 55150800: 'delegacion'}
MODELLED_PARTS = {'4362302XH6046S': 'cerda', '5468003XH6056N': 'fuertes', '3856735XH6035N': 'consejo'}
WHOLE = ('4362302', '3856735') # with every floor they have; of the other, only the towers
# The stands of the old football ground, measured on their own in landmarks/condomina.ts. Part 1 is the shed on the corner, and stays.
CARVED = {f'5061406XH6046S_part{i}' for i in range(2, 8)}
taken = {}
for e in osm:
    if e['id'] in MODELLED and T(e): taken[MODELLED[e['id']]] = area(e)
ring = next((area(e) for e in osm if e['id'] == 2854867), None)
worship = [a for a in (area(e) for e in osm if T(e).get('amenity') == 'place_of_worship' and e['type'] != 'node') if a is not None and not a.is_empty]
public = [a for a in (area(e) for e in osm if e['type'] != 'node' and T(e).get('building') and (T(e).get('amenity') in ('school', 'college', 'university', 'hospital', 'library', 'courthouse', 'police', 'arts_centre', 'theatre', 'marketplace', 'clinic', 'townhall') or T(e).get('building') in ('public', 'university', 'school', 'hospital') or T(e).get('tourism') == 'museum')) if a is not None and not a.is_empty]
wt, pt = STRtree(worship), STRtree(public)
def inside(tree_, list_, g):
    c = g.representative_point(); return any(list_[i].contains(c) for i in tree_.query(c))
plans = {k: [g] for k, g in taken.items()}
groups = collections.defaultdict(list)
PARTS = json.load(open(f'{SRC}/cat/p.json'))
# The cadastre has balconies a metre wide with eighteen floors on blocks of eleven: slips of its own, that would stand
# over the roofs like blades. What passes the body of its building by six floors or more, and is a sliver, goes back into it.
bodies = collections.defaultdict(int)
def rings(p): return [Polygon([loc(q) for q in s[0]]) for s in p['s'] if len(s[0]) > 3]
def across(g):
    c = np.array(g.minimum_rotated_rectangle.exterior.coords); return min(np.hypot(*(c[1] - c[0])), np.hypot(*(c[2] - c[1])))
for p in PARTS:
    f, home = int(p['up'] or 0), p['id'].split('_part')[0]
    if f > bodies[home] and any(g.area >= 45 and across(g) >= 5 for g in rings(p)): bodies[home] = f
def floors_of(p):
    f, body = int(p['up'] or 0), bodies[p['id'].split('_part')[0]]
    if body < 6 or f < body + 6 or max((g.area for g in rings(p)), default=0) >= 45: return f
    return body - 2 if max(across(g) for g in rings(p)) < 2.7 else body
for p in PARTS:
    f = floors_of(p)
    if f < 1 or p['id'] in CARVED: continue
    apart = MODELLED_PARTS.get(p['id'].split('_part')[0]) if f > 11 or p['id'].startswith(WHOLE) else None
    for s in p['s']:
        if len(s[0]) < 4: continue
        g = shapely.make_valid(Polygon([loc(q) for q in s[0]], [[loc(q) for q in r] for r in s[1:] if len(r) > 3]))
        for q in polys(g):
            if q.area < 4 or not AREA.contains(q.centroid): continue
            if apart: plans.setdefault(apart, []).append(q); continue
            # A point is not enough: some parts are rings, and theirs falls in the hole.
            if any(t.intersects(q) and t.intersection(q).area > q.area * .5 for t in taken.values()): continue
            groups[(p['id'].split('_part')[0], f)].append(q)
B = []  # (polygon, floors, building id)
for (bid, f), gs in groups.items():
    u = gs[0] if len(gs) == 1 else unary_union([g.buffer(0.04, join_style='mitre') for g in gs]).buffer(-0.04, join_style='mitre')
    u = shapely.set_precision(u, 0.01)
    for q in polys(u):
        q = q.simplify(0.12)
        if q.area > 4 and q.is_valid: B.append((shapely.geometry.polygon.orient(q, 1.0), f, bid))
# Roofs the cadastre has where there is none, seen on the satellite in December 2026, and how much of each goes: the fan of the open-air theatre of
# Murcia Parque; what the slab of the Reina Sofía covers of the pavement; two plots, one of scrub and one where people park; and a strip on the
# edge of the dig of San Esteban.
ROOFLESS = [(Point(-632, 344), Polygon([(-645, 334), (-627, 322), (-611, 323), (-607, 343), (-618, 369), (-646, 355)])),
            (Point(692, 201), Polygon([(590, 233), (609, 231), (623, 228), (643, 223), (664, 218), (682, 215), (704, 215), (718, 212), (760, 205), (760, 290), (590, 290)])),
            (Point(972, -369), None), (Point(-275, 580), None), (Point(-397, -443), None)]
def uncover(body):
    g, f, bid = body
    for spot, cut in ROOFLESS:
        if g.contains(spot): return [(shapely.geometry.polygon.orient(q, 1.0), f, bid) for q in polys(g.difference(cut).buffer(-.6).buffer(.6, join_style='mitre')) if q.area > 40] if cut else []
    return [body]
scrub = [g for g, _, _ in B if g.contains(ROOFLESS[2][0])]; before = len(B)
B = [b for body in B for b in uncover(body)]
say('cuerpos', len(B), 'antes de destapar', before)
geoms = np.array([b[0] for b in B]); floors = np.array([b[1] for b in B])
tree = STRtree(geoms)
mass = unary_union([g.buffer(0.06, join_style='mitre') for g in geoms]).buffer(-0.06, join_style='mitre')
patios = [Polygon(r) for m in polys(mass) for r in m.interiors if Polygon(r).area < 900]
patio_tree = STRtree(patios); shapely.prepare(mass); say('masa')

ids = {}; table = []
def style(bid, f, g):
    m = meta.get(bid, {}); y = int(m['year']) if (m.get('year') or '').isdigit() else 1965
    if inside(wt, worship, g): return 5, y
    if inside(pt, public, g): return 3, y
    use = m.get('use') or ''
    if 'industrial' in use or 'agric' in use: return 4, y
    if 'public' in use or ('office' in use and f > 2): return 3, y
    if y < 1945 or (y < 1960 and f <= 4): return 0, y
    if y < 1985: return 1, y
    return 2, y
orto = np.asarray(Image.open(f'{SRC}/orto/o.png').convert('RGB'))
def roof_colour(g):
    c = g.representative_point(); a = []
    for dx in (-1.5, 0, 1.5):
        for dz in (-1.5, 0, 1.5):
            x, z = c.x + dx, c.y + dz
            i, j = int((x + OX) * 2), int(6144 - (OY - z) * 2)
            if 0 <= i < 6144 and 0 <= j < 6144: a.append(orto[j, i])
    return np.mean(a, axis=0).astype(int) if a else np.array([128, 120, 110])

verts = np.unique(np.concatenate([shapely.get_coordinates(g) for g in geoms]).round(2), axis=0)
vtree = STRtree(shapely.points(verts))
rings = []
for k, (g, f, bid) in enumerate(B):
    for r in [g.exterior, *g.interiors]: rings.append((k, np.array(r.coords)[:-1]))
A = []; Bk = []
for k, c in rings:
    for i in range(len(c)): A.append((c[i], c[(i + 1) % len(c)])); 
segs = shapely.linestrings(np.array(A))
qi, vi = vtree.query(segs, predicate='dwithin', distance=0.07)
cuts = collections.defaultdict(list)
for q, v in zip(qi, vi): cuts[q].append(verts[v])
sub = []; owner = []; s = 0
for k, c in rings:
    for i in range(len(c)):
        a, b = c[i], c[(i + 1) % len(c)]; d = b - a; n = math.hypot(*d)
        if n > 1e-6:
            ts = sorted({0.0, 1.0, *[round(float(np.dot(p - a, d)) / n / n, 4) for p in cuts.get(s, [])]})
            ts = [t for t in ts if 0 <= t <= 1]
            keep = [0.0]
            for t in ts[1:]:
                if (t - keep[-1]) * n > 0.15 or t == 1.0: keep.append(t)
            for t0, t1 in zip(keep, keep[1:]):
                p, q = a + d * t0, a + d * t1
                sub.append((p, q, i)); owner.append((k, s))
        s += 1
P = np.array([x[0] for x in sub]); Q = np.array([x[1] for x in sub]); own = np.array([o[0] for o in owner])
D = Q - P; N = np.hypot(D[:, 0], D[:, 1]); N[N == 0] = 1e-6
# Rings are counter-clockwise in (x, z): the outside is to the right of travel.
out = np.stack([D[:, 1] / N, -D[:, 0] / N], 1); mid = (P + Q) / 2
def tallest(points):
    best = np.zeros(len(points), int); i, j = tree.query(shapely.points(points), predicate='within')
    np.maximum.at(best, i, floors[j]); return best
near = tallest(mid + out * 0.14)
in_patio = np.zeros(len(mid), bool); in_patio[np.unique(patio_tree.query(shapely.points(mid + out * 0.6), predicate='within')[0])] = True
blocked = tallest(mid + out * 2.2) >= np.maximum(1, floors[own])

walls = []
i = 0; n = len(sub)
key = [(owner[i][0], near[i] < floors[own[i]], int(min(near[i], floors[own[i]])), bool(in_patio[i] or blocked[i])) for i in range(n)]
while i < n:
    if not key[i][1]: i += 1; continue
    run = [i]; j = i + 1
    while j < n and key[j] == key[i] and np.hypot(*(P[j] - Q[j - 1])) < 0.03 and np.dot(D[j], D[j - 1]) / N[j] / N[j - 1] > 0.93: run.append(j); j += 1
    L = N[run].sum(); u = 0.0; k = own[i]
    # Collinear pieces of a run are one wall.
    pieces = []
    for r in run:
        if pieces and np.dot(D[r], pieces[-1][1] - pieces[-1][0]) / N[r] / max(1e-6, np.hypot(*(pieces[-1][1] - pieces[-1][0]))) > 0.9995: pieces[-1][1] = Q[r]
        else: pieces.append([P[r].copy(), Q[r].copy()])
    for a, b in pieces:
        l = np.hypot(*(b - a))
        if l > 0.12: walls.append((a, b, u, L, key[i][2], floors[k], k, key[i][3]))
        u += l
    i = j
say('muros', len(walls))

# --- Ground ------------------------------------------------------------------
WIDTH = dict(motorway=8, motorway_link=5, trunk=8, primary=7.5, primary_link=4.5, secondary=7, secondary_link=4.5, tertiary=7, residential=5.2, living_street=4.2, unclassified=5.5, service=3.4)
road, walkway, cycle, decks, names, arches = [], [], [], [], [], []
def stretch(g, by=9.0):
    """The map ends its bridges at the water; the wall they rest on is behind (see `banks`)."""
    p = np.array(g, float); a, b = p[0] - p[1], p[-1] - p[-2]
    return LineString([p[0] + a / np.hypot(*a) * by, *p[1:-1], p[-1] + b / np.hypot(*b) * by])
streets = []; oneway = {}  # by the line's id: 1 along it, -1 against it, 0 both ways; and its lanes, 0 if not known
for e in osm:
    t = T(e); hw = t.get('highway')
    if e['type'] != 'way' or not hw: continue
    g = geom(e)
    if not g or len(g) < 2: continue
    closed = g[0] == g[-1] and len(g) > 3 and (t.get('area') == 'yes' or hw in ('pedestrian', 'platform'))
    ln = LineString(g)
    way = t.get('oneway'); oneway[id(g)] = (1 if way == 'yes' or t.get('junction') == 'roundabout' or hw.startswith('motorway') else -1 if way == '-1' else 0, int(t['lanes']) if t.get('lanes', '').isdigit() else 0)
    if t.get('tunnel') == 'yes' or t.get('layer', '0').startswith('-'): continue
    if hw in WIDTH:
        lanes = t.get('lanes', ''); w = float(lanes) * 3.1 + 0.8 if lanes.isdigit() else WIDTH[hw]
        try: w = float(t['width']) if 'width' in t else w
        except ValueError: pass
        s = ln.buffer(w / 2, cap_style='round', join_style='round', quad_segs=4)
        road.append(s)
        if t.get('bridge') and t['bridge'] != 'no': decks.append(stretch(g).buffer(w / 2 + 2.2, cap_style='flat'))
        streets.append((t.get('name', ''), g, w, hw))
    elif hw == 'cycleway': cycle.append(ln.buffer(1.1, cap_style='flat', quad_segs=2))
    elif hw in ('pedestrian', 'footway', 'path', 'steps'):
        if closed: walkway.append(shapely.make_valid(Polygon(g)))
        else: walkway.append(ln.buffer(2.6 if hw == 'pedestrian' else 1.3, quad_segs=2))
        if t.get('bridge') and t['bridge'] != 'no': decks.append(stretch(g).buffer(2.2, cap_style='flat'))
        if hw == 'pedestrian' or t.get('name'): streets.append((t.get('name', ''), g, 5 if hw == 'pedestrian' else 2.5, hw))
water, green, pitch = [], [], []
for e in osm:
    t = T(e)
    if e['type'] not in ('way', 'relation'): continue
    if t.get('natural') == 'water' or t.get('waterway') == 'riverbank' or t.get('amenity') == 'fountain' or t.get('leisure') == 'swimming_pool':
        g = area(e)
        if g is not None: (water if t.get('natural') == 'water' or t.get('waterway') else pitch).append(g) if t.get('amenity') != 'fountain' else None
    if t.get('leisure') in ('park', 'garden') or t.get('landuse') in ('grass', 'orchard', 'greenfield', 'village_green', 'meadow') or t.get('natural') in ('scrub', 'wood', 'grassland'):
        g = area(e)
        if g is not None: green.append(g)
green.extend(scrub)
river = unary_union([g for g in water if g.area > 3000]).intersection(AREA) if water else MultiPolygon()
# The map draws the edge of the water. The wall is behind it, with a dirt walk and a bank of bushes in between: metres, off the
# aerial photograph, by x. West of the old bridge, and in front of the mills, the wall does drop straight into the water.
BANK = dict(north=[(-372, 0), (-345, 5), (-262, 5), (-250, 7.5), (1335, 7.5), (1370, 0)], south=[(-88, 0), (-60, 5.5), (1335, 5.5), (1370, 0)])
def banks(water_):
    ring, wide, n = water_.exterior, [], int(water_.exterior.length / .8)
    shapely.prepare(water_)
    for i in range(n):
        a = ring.interpolate(i / n, normalized=True); wet = lambda d: water_.contains(Point(a.x, a.y + d))
        # A bank has the river in front of it: in a corner between two houses, or on the edge of the map, there is none to speak of.
        side = 'north' if wet(1) and wet(14) and not wet(-2) else 'south' if wet(-1) and wet(-14) and not wet(2) else None
        if side and (d := float(np.interp(a.x, *zip(*BANK[side])))) > .9: wide.append(a.buffer(d, quad_segs=6))
    # Houses stop the bank, not the water: the mills stand across it.
    bank = unary_union(wide).buffer(.8).buffer(-.8).simplify(.25).difference(mass.buffer(1.2))
    whole = max(polys(unary_union([water_, bank]).buffer(-.5, join_style='mitre').buffer(.5, join_style='mitre')), key=lambda q: q.area)
    if whole.area < water_.area: sys.exit(f'the bank has cut the river: {whole.area:.0f} m2 of {water_.area:.0f}')
    return Polygon(whole.simplify(.1).exterior)
pieces_ = sorted(polys(river), key=lambda q: -q.area); say('río, agua', int(pieces_[0].area))
river = MultiPolygon([shapely.geometry.polygon.orient(banks(pieces_[0])), *pieces_[1:]]).intersection(AREA)
if river.geom_type != 'MultiPolygon': river = MultiPolygon(polys(river))
say('río m2', int(river.area), [int(g.area) for g in water][:12])
json.dump([list(map(list, p.exterior.coords)) for p in polys(river)], open(f'{SRC}/rio.json', 'w'))
solid = mass.buffer(0.9, quad_segs=1); say('sólido')
decks = unary_union(decks).intersection(river.buffer(9)) if decks else MultiPolygon()
road = unary_union(road).difference(solid).buffer(-0.6).buffer(0.6, quad_segs=2)
road = road.difference(river.difference(decks))
walkway = unary_union(walkway); cycle = unary_union(cycle).difference(solid).difference(road)
green = unary_union(green).difference(road).difference(walkway).difference(solid).buffer(-0.4).buffer(0.4, quad_segs=1)
say('calzadas'); old = Point(-60, 40).buffer(520)
C_ASPHALT, C_PAVE, C_STONE, C_GRASS, C_CYCLE = 0, 1, 2, 3, 4
river_hole = river.difference(decks)
land = AREA.difference(river_hole)
stone = unary_union([walkway.difference(green), old]).difference(road).difference(green)
layers = [(C_ASPHALT, road), (C_CYCLE, cycle), (C_GRASS, green.difference(cycle)), (C_STONE, stone.difference(cycle))]
rest = land.difference(unary_union([g for _, g in layers])); layers.append((C_PAVE, rest))
layers = [(c, shapely.make_valid(g.intersection(land)).simplify(0.08)) for c, g in layers]; say('suelo')

# --- Packing -------------------------------------------------------------------
tiles = {}
def tile(x, z):
    k = (int((x + OX) // TILE), int((OY - z) // TILE)); return tiles.setdefault(k, dict(wall=[], roof=([], []), ground=([], []), kerb=[]))
bodies = [(bid, *style(bid, f, g), f) for g, f, bid in B]
fronts = collections.defaultdict(float)
for a, b, u, L, base, top, k, hidden in walls:
    if not hidden: fronts[B[k][2]] = max(fronts[B[k][2]], L)
for (g, f, bid), (_, st, y, _) in zip(B, bodies):
    c = roof_colour(g); h = sum(ord(ch) * (i * 7 + 3) for i, ch in enumerate(bid)) & 255
    table.append((st, h, 0, min(255, f), *c, 0))
q10 = lambda v: int(round(v * 10))
for a, b, u, L, base, top, k, hidden in walls:
    m = (a + b) / 2; tile(*m)['wall'].append(struct.pack('<4h2HH3B', q10(a[0]), q10(a[1]), q10(b[0]), q10(b[1]), min(65535, int(u * 100)), min(65535, int(L * 100)), k, int(base), min(255, int(top)), 1 if hidden else 0))
def cut(g):
    """The same surface, tile by tile: triangulating the whole city at once is neither robust nor cullable."""
    x0, z0, x1, z1 = g.bounds
    for i in range(int((x0 + OX) // TILE), int((x1 + OX) // TILE) + 1):
        for j in range(int((OY - z1) // TILE), int((OY - z0) // TILE) + 1):
            yield (i, j), box(i * TILE - OX, OY - (j + 1) * TILE, (i + 1) * TILE - OX, OY - j * TILE)
def fan(p):
    rs = [np.array(r.coords)[:-1] for r in [p.exterior, *p.interiors]]; v = np.concatenate(rs)
    return v, plane.triangulate(v, np.cumsum([len(r) for r in rs]))
def add(store, v, t, extra):
    # Counter-clockwise from above, whatever the triangulation answers.
    o = len(store[0])
    for x, z in v: store[0].append((q10(x), q10(z), *extra))
    for a, b, c in t:
        n = (v[b][0] - v[a][0]) * (v[c][1] - v[a][1]) - (v[b][1] - v[a][1]) * (v[c][0] - v[a][0])
        store[1].extend((o + a, o + c, o + b) if n > 0 else (o + a, o + b, o + c))
say('puntos')
PITCH, EAVE, STEP = 0.42, 0.4, 1.6
def tiled(g, f, colour, year):
    """Old and low, and the colour of clay from the air: a roof of tile. The new ones that are that colour are terraces."""
    r, _, b = map(float, colour)
    return year < 1950 and f <= 6 and g.area > 30 and r - b > 26
def slopes(g, f, around):
    """The outline pushed in step by step, each step higher than the last, until nothing is left: (corners, triangles, heights)."""
    eave = g.buffer(EAVE, join_style='mitre', mitre_limit=2)
    if around: eave = eave.difference(unary_union(around)).union(g)
    levels = [(-EAVE * PITCH, eave), (0.0, g)]
    while (inner := g.buffer(-STEP * (len(levels) - 1), join_style='mitre', mitre_limit=2)).area > 0.4 and len(levels) < 9:
        levels.append(((len(levels) - 1) * STEP * PITCH, inner))
    for (low, outer), (high, inner) in zip(levels, levels[1:] + [(None, None)]):
        if inner is None: yield from ((*fan(q), None, low) for q in polys(outer)); continue
        shapely.prepare(edge := inner.boundary)
        for q in polys(outer.difference(inner)):
            if q.area < 0.02: continue
            v, t = fan(q); yield v, t, np.where(shapely.dwithin(edge, shapely.points(v), 0.02), high, low), low
pitched = 0
for k, (g, f, bid) in enumerate(B):
    c = g.centroid; store = tile(c.x, c.y)['roof']
    if not tiled(g, f, table[k][4:7], bodies[k][2]): v, t = fan(g); add(store, v, t, (k, f, 0)); continue
    pitched += 1; wall = 1.0 if f > 1 else 0.35
    for v, t, heights, level in slopes(g, f, [geoms[i] for i in tree.query(g.buffer(EAVE)) if i != k and floors[i] >= f]):
        o = len(store[0]); add(store, v, t, (k, f, 0))
        for i in range(len(v)): store[0][o + i] = (*store[0][o + i][:4], max(1, int(round((wall + (level if heights is None else heights[i])) * 10))))
say('tejados de teja', pitched)
for c, g in layers:
    gt = polys(g); st = STRtree(gt)
    for key_, bx in cut(g):
        parts = [q for i in st.query(bx) for q in polys(gt[i].intersection(bx))]
        for q in parts:
            if q.area < 0.05: continue
            v, t = fan(q); add(tiles.setdefault(key_, dict(wall=[], roof=([], []), ground=([], []), kerb=[]))['ground'], v, t, (c, 0))
for ln in lines(road.simplify(0.08).boundary):
    c = np.array(ln.coords)
    for a, b in zip(c, c[1:]):
        m = (a + b) / 2
        if np.hypot(*(b - a)) > 0.05: tile(*m)['kerb'].append(struct.pack('<4h', q10(a[0]), q10(a[1]), q10(b[0]), q10(b[1])))

# --- Points ----------------------------------------------------------------------
trees = []
for e in osm:
    if e['type'] == 'node' and T(e).get('natural') == 'tree':
        x, z = ll(e['lon'], e['lat']); s = ' '.join(T(e).get(k, '') for k in ('species', 'genus', 'species:es', 'leaf_type', 'taxon')).lower()
        kind = 1 if any(w in s for w in ('palm', 'phoenix', 'washing', 'arec')) else 2 if any(w in s for w in ('cupres', 'cipr', 'pinus', 'needle')) else 3 if any(w in s for w in ('ficus', 'platan', 'plata', 'jacar', 'tipuana', 'meli')) else 0
        trees.append((x, z, kind))
rng = np.random.default_rng(30001)
shapely.prepare([road, river_hole, AREA, mass])
tp = shapely.points([t[:2] for t in trees])
ok = shapely.contains(AREA, tp) & ~shapely.dwithin(mass, tp, .5) & ~shapely.contains(road, tp)
trees = [[*t, 0.0] for t, k in zip(trees, ok) if k]; mapped = len(trees)
# The map knows one tree in three. The rest, and how wide each of them is, come off the photograph.
garden = unary_union([p for p in polys(green) if p.area > 250]); shapely.prepare(garden)
roofs = [([(x, z) for x, z in r.coords], hole) for g in [*geoms, *taken.values()] for q in polys(g) for r, hole in [(q.exterior, False), *((i, True) for i in q.interiors)]]
have = STRtree(shapely.points([(t[0], t[1]) for t in trees]))
# As green from above, and not a tree on it: courts, turf (the bullring had some laid that day) and pools. Nor by the old football ground.
bare = [Polygon(r) for q in polys(taken['toros']) for r in q.interiors]
for e in osm:
    if e['type'] == 'way' and T(e).get('leisure') in ('pitch', 'swimming_pool', 'track', 'stadium') and len(e.get('geometry', ())) > 3:
        g = Polygon([ll(p['lon'], p['lat']) for p in e['geometry']]).buffer(0); bare.append(g.buffer(25 if T(e).get('name') == 'Estadio de La Condomina' else .5))
bare = unary_union(bare); shapely.prepare(bare)
for x, z, r, light in canopy.crowns(orto, sorted(roofs, key=lambda r: r[1]), (-OX, OY - 3072)):
    p = Point(x, z); away = math.hypot(x, z)
    if bare.contains(p) or not AREA.contains(p) or r < (1.3 if away < 900 else 2.2 if away < 1250 else 3.2 if int(x) % 2 else 3.9): continue
    # A crown that hangs over the roadway or the water stands beside it.
    for bad in (road, river_hole):
        if bad.contains(p):
            q = shapely.ops.nearest_points(bad.boundary, p)[0]; d = q.distance(p)
            p = None if d > r else Point(q.x + (q.x - p.x) / (d or 1) * .9, q.y + (q.y - p.y) / (d or 1) * .9)
            if p is None: break
    if p is None or road.contains(p) or river_hole.contains(p) or mass.dwithin(p, .6): continue
    r = min(r, mass.distance(p) + .9)
    near_ = [i for i in have.query(p.buffer(max(2.2, r)), predicate='contains')]
    if near_:
        # The map's own: now with its width.
        first = min(near_, key=lambda i: (trees[i][0] - p.x) ** 2 + (trees[i][1] - p.y) ** 2)
        for i in near_: trees[i][3] = max(trees[i][3], r if i == first else r * .8)
        continue
    # In summer light an evergreen is dark, and whatever drops its leaves is not.
    kind = 0 if r < 1.75 else (4 if r > 4.6 else 5) if light < 78 else 3 if (int(x * 7) + int(z * 3)) % 5 < 3 else 5
    # Palms and cypresses do not show as such from above: the parks' share of them is a guess.
    if r < 3.2 and garden.contains(p): kind = 1 if light >= 74 and int(z * 5) % 4 == 0 else 2 if kind == 0 and int(z * 5) % 5 == 1 else kind
    trees.append([p.x, p.y, kind, r])
lamps = []; seen = {}
shapely.prepare(decks)
spare = road.buffer(0.3); shapely.prepare(spare)
def lamp(x, z, dx, dz, kind):
    c = (int(x // 9), int(z // 9))
    if any((c[0] + i, c[1] + j) in seen for i in (-1, 0, 1) for j in (-1, 0, 1)): return
    p = Point(x, z)
    if not AREA.contains(p) or river_hole.contains(p) or mass.contains(p): return
    seen[c] = 1; lamps.append((x, z, dx, dz, kind))
for name, g, w, hw in sorted(streets, key=lambda s: -s[2]):
    ln = LineString(g); L = ln.length; big = hw in ('primary', 'secondary', 'tertiary', 'trunk'); step = 27 if big else 21
    d = 6.0; side = 1
    while d < L:
        # A footbridge has its own lights, on its railing: a lamp post does not fit on the deck.
        if hw not in WIDTH and decks.contains(ln.interpolate(d)): d += step; continue
        a, b = ln.interpolate(d), ln.interpolate(min(L, d + .5)); dx, dz = b.x - a.x, b.y - a.y; m = math.hypot(dx, dz) or 1; dx, dz = dx / m, dz / m
        off = w / 2 + (0.9 if hw in WIDTH else 0)
        for tr_ in (off, off * .7, off * .4) if not big else (off, off + 1.5):
            x, z = a.x - dz * side * tr_, a.y + dx * side * tr_
            if not mass.contains(Point(x, z)) and not (hw in WIDTH and spare.contains(Point(x, z)) and tr_ == off): lamp(x, z, dz * side, -dx * side, 0 if big else 1); break
        side = -side; d += step
say('árboles', len(trees), 'del mapa', mapped, 'farolas', len(lamps))
FESTIVE = ('Gran Vía', 'Trapería', 'Platería', 'Alfonso X', 'Santo Domingo', 'Cardenal Belluga', 'Belluga', 'Floridablanca', 'Constitución', 'Jaime I', 'Puente Viejo', 'Tte. Flomesta', 'Teniente Flomesta', 'San Nicolás', 'Jabonerías', 'Apóstoles', 'Correos', 'Calle Correos', 'Princesa', 'Alameda de Colón', 'Alameda de Capuchinos', 'Ronda de Levante', 'Juan Carlos', 'Primo de Rivera', 'Circular', 'Libertad', 'Barrionuevo', 'Isidoro', 'Escultor Salzillo', 'Merced', 'Madre de Dios', 'Romea', 'San Bartolomé', 'Santa Catalina', 'Flores', 'San Pedro', 'Sociedad')
cross = []
rt = STRtree([LineString(s[1]) for s in streets if s[3] in WIDTH]); rs = [s for s in streets if s[3] in WIDTH]
for e in osm:
    if e['type'] == 'node' and T(e).get('highway') == 'crossing' and T(e).get('crossing') != 'unmarked':
        x, z = ll(e['lon'], e['lat']); p = Point(x, z); i = rt.nearest(p); ln = LineString(rs[i][1])
        if ln.distance(p) < 2:
            d = ln.project(p); a, b = ln.interpolate(max(0, d - .5)), ln.interpolate(min(ln.length, d + .5)); m = math.hypot(b.x - a.x, b.y - a.y) or 1
            cross.append((x, z, (b.x - a.x) / m, (b.y - a.y) / m, rs[i][2]))

blob = bytearray(); J = dict(origin=[OX, OY], tile=TILE, tiles=[], sections={}, storey=3.05, ground=4.2)
def put(b):
    while len(blob) % 4: blob.append(0)
    o = len(blob); blob.extend(b); return o
J['sections']['buildings'] = [put(b''.join(struct.pack('<8B', *map(int, r)) for r in table)), len(table)]
for (i, j), t in sorted(tiles.items()):
    rv, ri = t['roof']; gv, gi = t['ground']
    if len(rv) > 65535 or len(gv) > 65535: raise SystemExit(f'tesela {i},{j} demasiado grande')
    J['tiles'].append([i, j, put(b''.join(t['wall'])), len(t['wall']), put(b''.join(struct.pack('<2hHBB', *v) for v in rv)), len(rv), put(np.array(ri, '<u2').tobytes()), len(ri),
        put(b''.join(struct.pack('<2h2B', *v) for v in gv)), len(gv), put(np.array(gi, '<u2').tobytes()), len(gi), put(b''.join(t['kerb'])), len(t['kerb'])])
J['sections']['trees'] = [put(b''.join(struct.pack('<2hBB', q10(x), q10(z), k | min(31, round(r * 4)) << 3, int(rng.integers(256))) for x, z, k, r in trees)), len(trees)]; J['mapped'] = mapped
J['sections']['lamps'] = [put(b''.join(struct.pack('<2h2bBx', q10(x), q10(z), int(dx * 127), int(dz * 127), k) for x, z, dx, dz, k in lamps)), len(lamps)]
J['sections']['crossings'] = [put(b''.join(struct.pack('<2h2bBx', q10(x), q10(z), int(dx * 127), int(dz * 127), int(w * 10)) for x, z, dx, dz, w in cross)), len(cross)]
J['river'] = [[[round(x, 1), round(z, 1)] for x, z in p.simplify(0.4).exterior.coords] for p in polys(river)]
J['decks'] = [[[round(x, 1), round(z, 1)] for x, z in p.simplify(0.2).exterior.coords] for p in polys(decks)]
# Courts and pools: what is played, middle, unit vector along it, half its length and half its width; and the pools as they are drawn.
# What they are painted, off the aerial photograph: 0 grey, 1 red, 2 green, 3 blue, 4 bare earth.
def coat(g):
    x0, z0, x1, z1 = (int(v) for v in ((g.bounds[0] + 1634) * 2, 6144 - (1573 - g.bounds[1]) * 2, (g.bounds[2] + 1634) * 2, 6144 - (1573 - g.bounds[3]) * 2))
    # The photograph ends before the city does.
    if z0 < 0 or x0 < 0 or z1 >= orto.shape[0] or x1 >= orto.shape[1]: return 0
    mask = Image.new('L', (x1 - x0 + 1, z1 - z0 + 1)); inner = max(polys(g.buffer(-1.5)) or [g], key=lambda q: q.area)
    ImageDraw.Draw(mask).polygon([((x + 1634) * 2 - x0, 6144 - (1573 - z) * 2 - z0) for x, z in inner.exterior.coords], fill=255)
    r, g_, b = (float(v) / 255 for v in np.median(orto[z0:z1 + 1, x0:x1 + 1][np.asarray(mask) > 0], axis=0)); h, sat, _ = colorsys.rgb_to_hsv(r, g_, b)
    if g_ >= max(r, b) and sat > .055 and h < .47: return 2
    return 0 if sat < .13 else 4 if .065 < h < .17 and sat < .4 else 1 if h < .17 or h > .9 else 3
SPORTS = dict(soccer=0, futsal=0, tennis=1, padel=2, basketball=3, multi=3, volleyball=3, beachvolleyball=4, skateboard=5)
J['pitches'], J['pools'] = [], []
for e in osm:
    t = T(e)
    if e['type'] != 'way' or t.get('leisure') not in ('pitch', 'swimming_pool') or t.get('sport') == 'bullfighting': continue
    g = area(e)
    if g is None or not AREA.contains(g) or g.area < 12 or mass.contains(g.centroid) or road.intersects(g.buffer(-1.5)) or river_hole.intersects(g): continue
    if any(q.buffer(12).contains(g.centroid) for q in taken.values()) or math.hypot(g.centroid.x - 625, g.centroid.y + 213) < 70: continue
    if t['leisure'] == 'swimming_pool': J['pools'].append([[round(x, 1), round(z, 1)] for x, z in list(g.simplify(.15).exterior.coords)[:-1]] if g.geom_type == 'Polygon' else []); continue
    c = np.array(g.minimum_rotated_rectangle.exterior.coords); a, b = c[1] - c[0], c[2] - c[1]
    if np.hypot(*a) < np.hypot(*b): a, b = b, a
    l, w = np.hypot(*a), np.hypot(*b); m = c[:4].mean(axis=0); sport = SPORTS.get(t.get('sport', '').split(';')[0], 0 if l * w > 1500 else 3)
    if t.get('surface') in ('grass', 'artificial_turf') or l * w > 2500: sport += 10
    sport += 20 * coat(g)
    J['pitches'].append([sport, *(round(float(v), 2) for v in (*m, *(a / l), l / 2, w / 2))])
J['pools'] = [q for q in J['pools'] if len(q) > 3]
say('pistas', len(J['pitches']), 'piscinas', len(J['pools']))
J['plans'] = {}
J['courts'] = {name: [[[round(x, 2), round(z, 2)] for x, z in list(r.coords)[:-1]] for q in polys(g) for r in q.interiors if Polygon(r).area > 20] for name, g in taken.items() if any(q.interiors for q in polys(g))}
J['fountains'] = [[[round(v, 2) for v in ll(p['lon'], p['lat'])] for p in e['geometry'][:-1]] for e in osm if e['type'] == 'way' and T(e).get('amenity') == 'fountain' and len(e['geometry']) > 4]
for name, gs in plans.items():
    g = gs[0] if len(gs) == 1 else None
    J['plans'][name] = [[[round(x, 2), round(z, 2)] for x, z in list(q.simplify(0.15).exterior.coords)[:-1]] for h in gs for q in polys(h)]
    say('plano', name, [len(r) for r in J['plans'][name]])
nm = sorted({s[0] for s in streets}); J['names'] = nm
J['streets'] = [[nm.index(n), 1 if n and any(f in n for f in FESTIVE) else 0, round(w, 1), list(WIDTH).index(hw) if hw in WIDTH else 20, [round(v, 1) for p in LineString(g).simplify(0.4).coords for v in p], *oneway.get(id(g), (0, 0))] for n, g, w, hw in streets if AREA.intersects(LineString(g))]
THINGS = {'bench': 'bench', 'waste_basket': 'bin', 'bicycle_parking': 'bikes', 'bicycle_rental': 'bikes', 'bus_stop': 'stop', 'traffic_signals': 'signal', 'recycling': 'recycling', 'taxi': 'taxi',
          'bar': 'terrace', 'cafe': 'terrace', 'restaurant': 'terrace', 'pub': 'terrace', 'ice_cream': 'terrace'}
J['things'] = {}
for e in osm:
    if e['type'] != 'node': continue
    kind = THINGS.get(T(e).get('amenity')) or THINGS.get(T(e).get('highway'))
    if kind and AREA.contains(Point(ll(e['lon'], e['lat']))): J['things'].setdefault(kind, []).extend(round(v, 1) for v in ll(e['lon'], e['lat']))
open(f'{OUT}/murcia.bin', 'wb').write(blob); json.dump(J, open(f'{OUT}/murcia.json', 'w'), ensure_ascii=False, separators=(',', ':'))
say('bin', len(blob), 'teselas', len(tiles), 'muros', len(walls), 'pasos', len(cross), 'tejados v', sum(t[5] for t in J['tiles']), 'suelo v', sum(t[9] for t in J['tiles']))
json.dump(dict(bodies=bodies, fronts=fronts), open(f'{OUT}/bodies.json', 'w')); facades.dress(OUT); say('vestida')
