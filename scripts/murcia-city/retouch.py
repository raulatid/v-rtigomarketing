"""What the map and the cadastre get wrong once they are put together, set right in a city already built. After `facades.py`,
before `columns.py`; `gaps.json` comes from `gaps.ts`.

    python retouch.py <folder of murcia.bin> <osm.json> <gaps.json>

- A roadway that the photograph shows ending square does so, and not in half a disc of asphalt; and where the map runs one over a square that
  the aerial photograph shows paved from side to side, there is none.
- The trees of the avenue before the big store, that the map has beside their planters, stand in them.
- A house has a wall wherever nothing leans on it any more: those that a landmark built by hand has left bare.
"""
import collections, json, math, struct, sys
import numpy as np, shapely
from shapely import STRtree
from shapely.geometry import LineString, MultiLineString, Point, Polygon, box
from shapely.ops import unary_union
import plane

X0, Y0, OX, OY, TILE = 662716, 4204160, 1634.0, 1573.0, 128.0
WIDTH = dict(motorway=8, motorway_link=5, trunk=8, primary=7.5, primary_link=4.5, secondary=7, secondary_link=4.5, tertiary=7, residential=5.2, living_street=4.2, unclassified=5.5, service=3.4)
ASPHALT, PAVEMENT, STONE, GRASS, PEDESTRIAN = 0, 1, 2, 3, 20
#: Ways of the map that are pavement in the photograph: the one before the big store.
PAVED = (178927747,)
#: Dead ends of the centre that the photograph shows square, or running on as pavement: the way, and which of its ends. The rest
#: are in the shade, or round, or nobody has looked at them: they stay as they were.
SQUARE = {(55147443, 0), (39968606, -1), (425303195, 0), (49811574, 0), (27937991, -1), (732158242, -1), (1262271953, -1), (492433301, -1), (253530388, -1), (1110714969, -1), (684433691, -1), (253530387, -1), (1591463071, -1), (49925740, -1), (1486915592, 0), (499612423, -1), (1486915591, -1), (253996399, 0), (596533376, 0), (891612803, 0), (62192448, 0), (417328945, 0), (39968578, 0), (105665320, -1), (146641503, 0), (146641504, -1), (55166549, -1), (55785458, -1), (437163769, 0), (541020343, 0), (553602047, 0), (724449854, -1), (500938566, -1), (553602048, -1), (55806603, -1), (553602044, -1), (105665344, 0), (962308614, 0), (553602046, 0), (105665356, -1), (55794647, 0), (137334333, -1), (178927749, -1), (55794646, -1), (748955704, 0), (55794620, -1), (557815298, 0)}
#: Planters up to so many square metres; how far off, east and south, the map has their trees, and how much more or less; and how
#: much earth each has round its trunk.
PLANTER, SLIP, NEAR, ROOM = 400, (2.0, -2.6), 1.3, (1.3, 0.9, 0.6, 0.3)
AVENUE = box(-530, -680, -380, -545)
#: Tiles stand this far out of their wall.
EAVE = 0.4

def ll(p):
    e, n = plane.utm30(p['lon'], p['lat']); return e - X0 - OX, -(n - Y0 - OY)
def polys(g):
    return [] if g.is_empty else [g] if g.geom_type == 'Polygon' else [q for s in getattr(g, 'geoms', []) for q in polys(s)]
def lines(g):
    return [] if g.is_empty else [g] if g.geom_type in ('LineString', 'LinearRing') else [q for s in getattr(g, 'geoms', []) for q in lines(s)]
q10 = lambda v: int(round(v * 10))

class City:
    """The records of each square, in lists that can be added to."""
    RUNS = (('wall', 2, 17), ('roof', 4, 8), ('tops', 6, 2), ('ground', 8, 6), ('floor', 10, 2), ('kerb', 12, 8))
    def __init__(self, folder):
        self.folder, self.index = folder, json.load(open(f'{folder}/murcia.json'))
        blob = open(f'{folder}/murcia.bin', 'rb').read()
        self.tiles = [{name: [blob[t[at] + i * size:t[at] + (i + 1) * size] for i in range(t[at + 1])] for name, at, size in self.RUNS} for t in self.index['tiles']]
        size = dict(buildings=8, trees=6, lamps=8, crossings=8, facades=48)
        self.sections = {name: [blob[at + i * size[name]:at + (i + 1) * size[name]] for i in range(n)] for name, (at, n) in self.index['sections'].items()}
    def at(self, x, z):
        key = [int((x + OX) // TILE), int((OY - z) // TILE)]
        return next(i for i, t in enumerate(self.index['tiles']) if t[:2] == key)
    def under(self, area):
        """The squares it touches."""
        return [i for i, (a, b, *_) in enumerate(self.index['tiles']) if area.intersects(box(a * TILE - OX - 1, OY - (b + 1) * TILE - 1, (a + 1) * TILE - OX + 1, OY - b * TILE + 1))]
    def save(self):
        blob = bytearray()
        def put(rows):
            while len(blob) % 4: blob.append(0)
            at = len(blob); blob.extend(b''.join(rows)); return [at, len(rows)]
        S = self.index['sections']; S['buildings'] = put(self.sections['buildings'])
        for t, rows in zip(self.index['tiles'], self.tiles):
            for name, at, _ in self.RUNS: t[at:at + 2] = put(rows[name])
        for name in self.sections:
            if name != 'buildings': S[name] = put(self.sections[name])
        open(f'{self.folder}/murcia.bin', 'wb').write(blob); json.dump(self.index, open(f'{self.folder}/murcia.json', 'w'), ensure_ascii=False, separators=(',', ':'))
        print('bin', len(blob))

    def roofs(self, near):
        """Of the buildings that touch `near`: number -> its outline and its floors."""
        out = {}
        for i in self.under(near):
            t = self.tiles[i]; v = [struct.unpack('<2hH2B', r) for r in t['roof']]; f = [struct.unpack('<H', r)[0] for r in t['tops']]
            for k in range(0, len(f), 3):
                q = [v[j] for j in f[k:k + 3]]; out.setdefault(q[0][2], (q[0][3], []))[1].append(Polygon([(a[0] / 10, a[1] / 10) for a in q]).buffer(0.02, join_style=2))
        return {b: (floors, unary_union(g).simplify(0.1)) for b, (floors, g) in out.items() if any(p.intersects(near) for p in g)}

    def triangles(self, i, kind):
        """The triangles of that ground in a square: where each starts in its list, and its outline."""
        t = self.tiles[i]; v = [struct.unpack('<2h2B', r) for r in t['ground']]; f = [struct.unpack('<H', r)[0] for r in t['floor']]
        return [(k, Polygon([(v[j][0] / 10, v[j][1] / 10) for j in f[k:k + 3]])) for k in range(0, len(f), 3) if v[f[k]][2] == kind]
    def lay(self, i, g, kind):
        t = self.tiles[i]
        for p in polys(g):
            if p.area < 0.05: continue
            rings = [np.array(r.coords)[:-1] for r in [p.exterior, *p.interiors]]; v = np.concatenate(rings); o = len(t['ground'])
            t['ground'] += [struct.pack('<2h2B', q10(x), q10(z), kind, 0) for x, z in v]
            for a, b, c in plane.triangulate(v, np.cumsum([len(r) for r in rings])):
                n = (v[b][0] - v[a][0]) * (v[c][1] - v[a][1]) - (v[b][1] - v[a][1]) * (v[c][0] - v[a][0])
                t['floor'] += [struct.pack('<H', o + k) for k in ((a, c, b) if n > 0 else (a, b, c))]


def roads(osm):
    """Of each roadway: its number, its line and its width. And how many of them meet in each point."""
    ways, meet = [], collections.Counter()
    for e in osm:
        t = e.get('tags') or {}; hw = t.get('highway')
        if e['type'] != 'way' or hw not in WIDTH or len(e.get('geometry') or []) < 2: continue
        ends = [(p['lon'], p['lat']) for p in e['geometry']]
        for p in ends[1:-1]: meet[p] += 2
        meet[ends[0]] += 1; meet[ends[-1]] += 1
        if t.get('tunnel') == 'yes' or t.get('layer', '0').startswith('-'): continue
        lanes = t.get('lanes', ''); w = float(lanes) * 3.1 + 0.8 if lanes.isdigit() else WIDTH[hw]
        try: w = float(t['width']) if 'width' in t else w
        except ValueError: pass
        ways.append((e['id'], ends, [ll(p) for p in e['geometry']], w))
    return ways, meet

def unpaved(osm):
    """The asphalt that has to go: the round end of whatever ends in the open, and the whole of what is no roadway, with all its ribbon."""
    ways, meet = roads(osm); laid = [LineString(q).buffer(w / 2, quad_segs=4) for *_, q, w in ways]; tree = STRtree(laid); out = []
    for k, (number, ends, q, w) in enumerate(ways):
        others = unary_union([laid[j] for j in tree.query(laid[k].buffer(1)) if j != k and ways[j][0] not in PAVED])
        if number in PAVED: out.append((laid[k].buffer(0.35).difference(others.buffer(0.02)), laid[k])); continue
        for side, (x, z), (px, pz) in ((0, q[0], q[1]), (-1, q[-1], q[-2])):
            if (number, side) not in SQUARE or meet[ends[side]] != 1: continue
            l = math.hypot(x - px, z - pz) or 1; dx, dz = (x - px) / l, (z - pz) / l; r = w / 2 + 0.35
            cap = Polygon([(x - dz * r, z + dx * r), (x + dz * r, z - dx * r), (x + dz * r + dx * r, z - dx * r + dz * r), (x - dz * r + dx * r, z + dx * r + dz * r)])
            if not (cap := cap.difference(others.buffer(0.02))).is_empty: out.append((cap, None))
    return out

def pave(city, osm):
    """That asphalt becomes what is round it, with a kerb where the roadway stops now."""
    caps = ways = 0
    for region, way in unpaved(osm):
        touched, here, ring = False, city.under(region), region.buffer(0.6)
        kind = max((PAVEMENT, STONE, GRASS), key=lambda k: sum(p.intersection(ring).area for i in here for _, p in city.triangles(i, k) if p.intersects(ring)))
        for i in here:
            rows = [(k, p) for k, p in city.triangles(i, ASPHALT) if p.intersects(region) and p.intersection(region).area > 0.01]
            if not rows: continue
            touched = True; whole = unary_union([p.buffer(0) for _, p in rows]); left, new = whole.difference(region), whole.intersection(region)
            t, away = city.tiles[i], {k + j for k, _ in rows for j in range(3)}
            t['floor'] = [r for k, r in enumerate(t['floor']) if k not in away]
            city.lay(i, left, ASPHALT); city.lay(i, new, kind)
            edge = [LineString([a, b]) for l in lines(shapely.line_merge(MultiLineString(lines(left.boundary.intersection(new.boundary.buffer(0.01)))))) for a, b in zip(l.coords, l.coords[1:])]
            kerbs, tight = [], region.buffer(0.08)
            for r in t['kerb']:
                x0, z0, x1, z1 = (v / 10 for v in struct.unpack('<4h', r)); line = LineString([(x0, z0), (x1, z1)])
                if not line.intersects(tight): kerbs.append(r); continue
                kerbs += [struct.pack('<4h', *(q10(v) for p in (l.coords[0], l.coords[-1]) for v in p)) for l in lines(line.difference(tight)) if l.length > 0.15]
            t['kerb'] = kerbs + [struct.pack('<4h', *(q10(v) for p in l.coords for v in p)) for l in edge if l.length > 0.3]
        caps += touched and way is None; ways += touched and way is not None
        if way is not None:
            city.sections['crossings'] = [r for r in city.sections['crossings'] if not region.buffer(1).contains(Point(*(v / 10 for v in struct.unpack_from('<2h', r))))]
            # People walk along it, and no car does.
            for s in city.index['streets']:
                if s[3] < PEDESTRIAN and way.buffer(0.5).contains(LineString(np.array(s[4]).reshape(-1, 2))): s[3:4] = [PEDESTRIAN]; s[5:7] = [0, 0]
    print('calzadas cortadas a escuadra', caps, 'que son acera', ways)

def pot(city):
    """Trees of the avenue into the planters they belong to: the map draws both a hand apart."""
    beds = [b for b in polys(unary_union([p.buffer(0.02) for i in city.under(AVENUE) for _, p in city.triangles(i, GRASS)])) if b.area < PLANTER]; tree = STRtree(beds); trees = city.sections['trees']; moved = []
    for i in range(city.index['mapped']):
        x, z, *rest = struct.unpack('<2h2B', trees[i]); p = Point(x / 10, z / 10)
        if not AVENUE.contains(p): continue
        # The ones that are no planter's stand by themselves, each in its pit.
        near = [beds[j] for j in tree.query(p, predicate='intersects')]
        if not near: p = Point(p.x - SLIP[0], p.y - SLIP[1]); near = [beds[j] for j in tree.query(p.buffer(NEAR), predicate='intersects')]
        if not near: continue
        bed = min(near, key=p.distance)
        # Inside the hedge that goes round the earth (`planters.ts`), or as far in as the bed is wide.
        for room in ROOM:
            if polys(inner := bed.buffer(-room)): break
        else: continue
        q = shapely.shortest_line(inner, p).coords[0]; trees[i] = struct.pack('<2h2B', q10(q[0]), q10(q[1]), *rest); moved.append((i, x / 10, z / 10, round(q[0], 1), round(q[1], 1)))
    print('árboles a su parterre', len(moved), moved)

def wall(city, gaps):
    """The walls that are missing, from the floor where whatever stands in front ends; with the ends of the ones beside them."""
    ends = collections.defaultdict(list)
    for t in city.tiles:
        for r in t['wall']:
            x0, z0, x1, z1, _, _, body, *_ = struct.unpack('<4h2HH3B', r); ends[body] += [(x0, z0), (x1, z1)]
    n = 0
    for g in gaps:
        (x0, z0, x1, z1), l = g['line'], g['metres'] * 10
        if l < 10: continue
        out = ((z1 - z0) / l, (x0 - x1) / l); by = EAVE * 10 if g['tiled'] else 0
        def snap(x, z):
            x, z = x - out[0] * by, z - out[1] * by; best = min(ends[g['body']], key=lambda p: math.hypot(p[0] - x, p[1] - z), default=(x, z))
            return tuple(map(round, best if math.hypot(best[0] - x, best[1] - z) < 3 + by else (x, z)))
        a, b = snap(x0, z0), snap(x1, z1); long = math.hypot(b[0] - a[0], b[1] - a[1]) / 10
        if long < 0.4: continue
        # As in `build_city.py`: with its balconies, unless something as tall stands before it.
        before = Point((a[0] + b[0]) / 20 + out[0] * 2.2, (a[1] + b[1]) / 20 + out[1] * 2.2); blind = any(f >= g['top'] and p.contains(before) for f, p in city.roofs(before.buffer(0.1)).values())
        city.tiles[city.at((a[0] + b[0]) / 20, (a[1] + b[1]) / 20)]['wall'].append(struct.pack('<4h2HH3B', *a, *b, 0, min(65535, round(long * 100)), g['body'], g['low'], g['top'], int(blind))); n += 1
    print('paredes que faltaban', n)

if __name__ == '__main__':
    folder, osm, gaps = sys.argv[1:4]; city = City(folder); osm = json.load(open(osm)); osm = osm['elements'] if isinstance(osm, dict) else osm
    pave(city, osm); pot(city); wall(city, json.load(open(gaps))); city.save()
