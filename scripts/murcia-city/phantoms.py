"""Bodies of the cadastre that are not there: basements that come out as a floor, plots drawn as if they were built, a house that the motorway
took. And those that are there and it does not have. After `facades.py`; then `gaps.ts` and `retouch.py` give back the walls that leant on the first.

    python phantoms.py <folder of murcia.bin> <osm.json> <orto.png>

Each has been looked at in the aerial photograph. In its place goes the ground that shows there, with its trees and its courts, off the same photograph.
"""
import colorsys, json, math, struct, sys
import numpy as np, shapely
from PIL import Image
from shapely import STRtree
from shapely.geometry import LineString, MultiLineString, Point, Polygon, box
from shapely.ops import unary_union
import canopy, facades, plane
from retouch import ASPHALT, City, GRASS, OX, OY, ll, lines, polys, q10

Image.MAX_IMAGE_PIXELS = None
#: A spot under its roof, and what is there instead: a kind of ground, or None for the one that already was.
PHANTOMS = (
    ((-929.1, 323.1), None), ((-880.3, 305.2), None),  # under the viaduct of the A-30
    ((-799.8, 753.5), ASPHALT), ((-854.1, 750.4), ASPHALT),  # a car park
    ((-606.2, -910.2), GRASS), ((-567.2, -976.0), None),  # the courts and the garden of the tennis club, and what goes round its pool
    ((615.7, 451.6), GRASS),  # seven floors all round the garden of three blocks of flats
    ((751.6, 137.1), None),  # the basement of the Reina Sofía, that reaches the avenue
    ((-606.9, -1236.2), None), ((586.8, -1429.6), None), ((242.4, -1120.2), None), ((908.9, 931.1), None), ((901.2, 910.6), None), ((-550.1, 1361.2), None),  # courts and yards
    ((-108.4, -1368.0), None), ((847.4, 852.5), None), ((831.5, 877.5), None),  # the trees of three schools
    ((1076.9, 1099.9), None),  # a haulier's yard by the motorway
    # Pulled down, and nothing in their place: along the old railway, a workshop's corner and four plots gone wild
    *(((x, z), GRASS) for x, z in ((-817.3, 1026.7), (-796.9, 1027.0), (-789.9, 1027.0), (-791.9, 1027.4), (-782.4, 1025.3), (-771.8, 1025.4))),
    ((-649.6, 1362.1), None), ((-652.8, 1379.8), None), ((-622.8, 1363.7), GRASS), ((-482.5, 1390.9), GRASS), ((-508.8, 1394.4), GRASS), ((-935.3, 1225.1), GRASS), ((-922.7, 1218.7), GRASS), ((-215.7, 1217.6), GRASS), ((-239.1, 1219.0), GRASS),
    *(((x, z), GRASS) for x, z in ((-133.8, 1262.0), (-140.4, 1268.7), (-125.4, 1302.4), (-134.1, 1296.1), (-138.0, 1284.1), (-130.5, 1292.3), (-130.8, 1304.2))),
)
SPORTS = dict(soccer=0, futsal=0, tennis=1, padel=2, basketball=3, multi=3, skateboard=5)
#: White plates with small square windows, over shops behind a row of pillars.
PLATES = dict(mat='metal', color='#e0e0de', planta='V', hueco='normal', marco='#4a4640', bajo='soportal', color_bajo='#3a3a3a', cornisa=0)
#: Its outline (and its yards), its floors, and its front: a record as those of `fachadas.jsonl`, or a spot under the roof of the one it looks like.
MISSING = (
    # The flats that stood inside the seven floors of that ring: the one in the middle, whole, and the one of the south-west.
    (([(567.9, 407.9), (571.2, 417), (571.7, 416.8), (573, 420.5), (579.2, 418.2), (582.1, 426.3), (577.9, 427.7), (577.4, 426.4), (573.3, 427.9), (579.3, 444.2), (576.8, 445.2), (578.1, 448.9), (577.2, 449.2), (581, 460), (573.6, 462.6), (572, 458.2),
       (567.6, 459.7), (569.2, 464.2), (562.3, 466.7), (557.3, 454.2), (550.9, 456.3), (548, 448.6), (552.2, 447.1), (552.7, 448.3), (556.5, 446.9), (550.8, 430.4), (553.7, 429.4), (548.9, 414.7), (556.4, 412), (558, 416.4), (562.3, 414.9), (560.6, 410.5)],
      [(562.7, 428.6), (559.7, 429.8), (565.6, 446.6), (562.2, 447.8), (564.3, 453.8), (569.3, 452), (567.3, 446), (570.4, 444.9), (564.3, 428), (567.8, 426.6), (565.8, 420.8), (560.4, 422.7)]), 8, (608, 430)),
    (([(512.4, 464.9), (511.3, 461.4), (519.2, 458.7), (520.7, 463.2), (523, 462.4), (525, 468.1), (531.3, 465.8), (531, 464.8), (535.8, 464.3), (539.7, 474.7), (532.8, 477.2), (531.1, 473), (526.5, 474.6), (528.2, 478.9), (521.2, 481.5), (517.4, 470.9), (514.8, 471.8)],), 7, (608, 430)),
    # The block of the avenue of Alfonso X with Lepanto, whose plot the cadastre keeps for its basement alone, and what stands on its roof.
    ([(-223.4, -720.8), (-213.5, -723.2), (-197, -726.2), (-196.6, -728), (-183.9, -730.1), (-180.9, -715.5), (-181.3, -713.6), (-182.6, -712.3), (-185, -711.6), (-221, -705.9), (-221.9, -710.9), (-223, -717.8)], 9, PLATES),
    *((ring, 10, (-190, -717)) for ring in ([(-221.5, -720.6), (-214.8, -722), (-213, -710.5), (-219.7, -709.3)], [(-211, -717.5), (-202, -719.2), (-200.3, -710), (-209.3, -708.3)], [(-197.5, -728), (-191.2, -729.2), (-190, -722), (-196.3, -720.9)])),
)
#: Trees of the map and of the photograph that would grow out of a statue: Alfonso X's and the Sardinero's.
FELLED = ((-176.7, -783.4), (-199, 301.5))
DRY = 1.2  # metres from a wall or a court to the nearest trunk

def body_at(city, x, z):
    p = Point(x, z)
    for t in city.tiles:
        v = [struct.unpack('<2hH2B', r) for r in t['roof']]
        if not v or not (min(q[0] for q in v) <= x * 10 <= max(q[0] for q in v) and min(q[1] for q in v) <= z * 10 <= max(q[1] for q in v)): continue
        f = [struct.unpack('<H', r)[0] for r in t['tops']]
        for k in range(0, len(f), 3):
            q = [v[j] for j in f[k:k + 3]]; g = Polygon([(a[0] / 10, a[1] / 10) for a in q])
            if g.is_valid and g.contains(p): return q[0][2]
    return None

def away(city, body):
    """Its walls and its roof. The number stays, so that nobody else's changes."""
    for t in city.tiles:
        t['wall'] = [r for r in t['wall'] if struct.unpack_from('<H', r, 12)[0] != body]
        v = [struct.unpack_from('<H', r, 4)[0] for r in t['roof']]
        if body not in v: continue
        f = [struct.unpack('<H', r)[0] for r in t['tops']]; keep = [k for k, b in enumerate(v) if b != body]; at = {k: n for n, k in enumerate(keep)}
        t['roof'] = [t['roof'][k] for k in keep]
        t['tops'] = [struct.pack('<H', at[j]) for j in f if v[j] != body]

def stand(city, orto, rings, floors, front, tile=False):
    """One more building: its roof, of the colour of the photograph, and walls wherever what is beside it does not reach as high."""
    outline = Polygon(rings[0], rings[1:]) if isinstance(rings[0], list) else Polygon(rings); near = list(city.roofs(outline.buffer(4)).values()); S = city.sections; body = len(S['buildings'])
    # What is there already and as tall keeps its place.
    g = outline.buffer(0).difference(unary_union([p.buffer(0.02, join_style=2) for f, p in near if f >= floors])); g = max(polys(g.buffer(-0.15, join_style=2).buffer(0.15, join_style=2)), key=lambda q: q.area); g = shapely.geometry.polygon.orient(g, 1.0)
    photo, _ = photograph(orto, box(*g.centroid.buffer(min(6, math.sqrt(g.area) / 4)).bounds), 0); sun = photo.reshape(-1, 3); sun = sun[sun.sum(axis=1) >= np.median(sun.sum(axis=1))]
    if isinstance(front, dict):
        record = facades.pack(front, facades.spacing_of(front, 0)); style, seed, card = 2, 0, S['facades'].index(record) if record in S['facades'] else len(S['facades'])
        if card == len(S['facades']): S['facades'].append(record)
    else: like = S['buildings'][body_at(city, *front)]; style, seed, card = like[0], like[1], like[2] | like[7] << 8
    S['buildings'].append(struct.pack('<8B', style, (seed + body * 37) % 256, card & 255, min(255, floors), *(int(v) for v in np.median(sun, axis=0)), card >> 8)); t = city.tiles[city.at(*g.representative_point().coords[0])]
    def tallest(x, z): return max((f for f, p in near if p.contains(Point(x, z))), default=0)
    def lay(v, tri, heights):
        o = len(t['roof']); t['roof'] += [struct.pack('<2hH2B', q10(x), q10(z), body, floors, h) for (x, z), h in zip(v, heights)]
        for a, b, c in tri: t['tops'] += [struct.pack('<H', o + int(k)) for k in ((a, c, b) if (v[b][0] - v[a][0]) * (v[c][1] - v[a][1]) > (v[b][1] - v[a][1]) * (v[c][0] - v[a][0]) else (a, b, c))]
    if tile:
        # As in `build_city.py`.
        for v, tri, heights, level in plane.slopes(g, [p for f, p in near if f >= floors]): lay(v, tri, [max(1, round(((1.0 if floors > 1 else 0.35) + h) * 10)) for h in (heights if heights is not None else [level] * len(v))])
    else: v, tri = plane.fan(g); lay(v, tri, [0] * len(v))
    n = 0
    for r in (g.exterior, *g.interiors):
        runs = []
        for (ax, az), (bx, bz) in zip(r.coords, r.coords[1:]):
            l = math.hypot(bx - ax, bz - az); ux, uz = (bx - ax) / l, (bz - az) / l; steps = max(1, round(l / 0.5)); was = None
            for i in range(steps):
                x, z = ax + ux * l * (i + 0.5) / steps, az + uz * l * (i + 0.5) / steps; low = min(floors, tallest(x + uz * 0.3, z - ux * 0.3)); blind = low > 0 or tallest(x + uz * 2.2, z - ux * 2.2) >= floors
                here = (low, blind)
                if here != was: runs.append([here, (ax + ux * l * i / steps, az + uz * l * i / steps), None, (ux, uz)]); was = here
                runs[-1][2] = (ax + ux * l * (i + 1) / steps, az + uz * l * (i + 1) / steps)
        # What goes on round a soft corner is one front, and its windows are shared out along all of it.
        k = 0
        while k < len(runs):
            j = k + 1
            while j < len(runs) and runs[j][0] == runs[k][0] and np.dot(runs[j][3], runs[j - 1][3]) > 0.93: j += 1
            long = sum(math.dist(a, b) for _, a, b, _ in runs[k:j]); u = 0
            for (low, blind), a, b, _ in runs[k:j]:
                if low < floors: city.tiles[city.at((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)]['wall'].append(struct.pack('<4h2HH3B', *map(q10, (*a, *b)), min(65535, round(u * 100)), min(65535, round(long * 100)), body, low, floors, int(blind))); n += 1
                u += math.dist(a, b)
            k = j
    print('levantado', body, 'plantas', floors, 'm2', round(g.area), 'paredes', n, 'tejado', S['buildings'][-1][4:7].hex())
    return g

def relay(city, region, kind):
    """That ground is of another kind now, with a kerb round it if cars go on it."""
    for i in city.under(region):
        t = city.tiles[i]
        for old in range(4):
            if old == kind: continue
            rows = [(k, p) for k, p in city.triangles(i, old) if p.intersects(region) and p.intersection(region).area > 0.01]
            if not rows: continue
            whole = unary_union([p.buffer(0) for _, p in rows]); left, new = (g.simplify(0.03) for g in (whole.difference(region), whole.intersection(region)))
            gone = {k + j for k, _ in rows for j in range(3)}; t['floor'] = [r for k, r in enumerate(t['floor']) if k not in gone]
            city.lay(i, left, old); city.lay(i, new, kind)
            if (kind == ASPHALT) == (old == ASPHALT): continue
            for l in lines(shapely.line_merge(MultiLineString(lines(left.boundary.intersection(new.boundary.buffer(0.01)))))) if not left.is_empty else []:
                t['kerb'] += [struct.pack('<4h', *(q10(v) for p in (a, b) for v in p)) for a, b in zip(l.coords, l.coords[1:]) if math.dist(a, b) > 0.3]
        # Vertices that no triangle uses any more.
        used = sorted({struct.unpack('<H', r)[0] for r in t['floor']}); at = {k: n for n, k in enumerate(used)}
        t['ground'] = [t['ground'][k] for k in used]; t['floor'] = [struct.pack('<H', at[struct.unpack('<H', r)[0]]) for r in t['floor']]

def photograph(orto, region, room):
    x0, z0, x1, z1 = region.bounds; i0, j0, i1, j1 = (max(0, int(v)) for v in ((x0 - room + OX) * 2, (z0 - room + 3072 - OY) * 2, (x1 + room + OX) * 2, (z1 + room + 3072 - OY) * 2))
    return np.asarray(orto.crop((i0, j0, i1, j1)).convert('RGB')), (i0 / 2 - OX, j0 / 2 - 3072 + OY)

def courts(city, osm, orto, region):
    """What is played there. The paint is told as in `build_city.py`: 0 grey, 1 red, 2 green, 3 blue."""
    found = []
    for e in osm:
        t = e.get('tags') or {}
        if e['type'] != 'way' or t.get('leisure') != 'pitch' or len(e['geometry']) < 4: continue
        g = Polygon([ll(p) for p in e['geometry']]).buffer(0)
        if not region.contains(g.centroid): continue
        c = np.array(g.minimum_rotated_rectangle.exterior.coords); a, b = c[1] - c[0], c[2] - c[1]
        if np.hypot(*a) < np.hypot(*b): a, b = b, a
        l, w = np.hypot(*a), np.hypot(*b); m = c[:4].mean(axis=0); photo, _ = photograph(orto, Point(*m).buffer(w * 0.3), 0)
        r, green, blue = (float(v) / 255 for v in np.median(photo.reshape(-1, 3), axis=0)); h, sat, _ = colorsys.rgb_to_hsv(r, green, blue)
        coat = 2 if green >= max(r, blue) and sat > .055 and h < .47 else 0 if sat < .1 else 1 if h < .17 or h > .9 else 3
        turf = 10 if t.get('surface') in ('grass', 'artificial_turf') else 0
        found.append([SPORTS.get(t.get('sport'), 3) + turf + 20 * (0 if turf else coat), *(round(float(v), 2) for v in (*m, *(a / l), l / 2, w / 2))])
    print('pistas', found); city.index['pitches'] += found
    return unary_union([Point(p[1], p[2]).buffer(p[5] * 0.8) for p in found])

def trees(city, orto, region, courts_, rng):
    """As in `build_city.py`: the crowns of the photograph that had a roof over them, there where nothing is built."""
    photo, origin = photograph(orto, region, 12); near = {b: p for b, (_, p) in city.roofs(region.buffer(14)).items()}; mass = unary_union(list(near.values())) if near else Polygon()
    outlines = [([*q.exterior.coords], False) for g in near.values() for q in polys(g)] + [([*r.coords], True) for g in near.values() for q in polys(g) for r in q.interiors]
    road = unary_union([p for i in city.under(region.buffer(10)) for _, p in city.triangles(i, ASPHALT) if p.intersects(region.buffer(10))])
    old = [struct.unpack_from('<2h', r) for r in city.sections['trees']]; have = STRtree([Point(x / 10, z / 10) for x, z in old]); n = 0
    for x, z, r, light in canopy.crowns(photo, outlines, origin):
        p = Point(x, z)
        if r < 1.3 or not region.buffer(1).contains(p) or courts_.contains(p) or road.dwithin(p, 0.5) or mass.dwithin(p, DRY) or len(have.query(p.buffer(max(2.2, r)), predicate='contains')): continue
        r = min(r, mass.distance(p) + 0.9); kind = 0 if r < 1.75 else (4 if r > 4.6 else 5) if light < 78 else 3 if (int(x * 7) + int(z * 3)) % 5 < 3 else 5
        city.sections['trees'].append(struct.pack('<2hBB', q10(x), q10(z), kind | min(31, round(r * 4)) << 3, int(rng.integers(256)))); n += 1
    return n

if __name__ == '__main__':
    folder, osm, orto = sys.argv[1:4]; city = City(folder); osm = json.load(open(osm)); osm = osm['elements'] if isinstance(osm, dict) else osm
    orto = Image.open(orto); rng = np.random.default_rng(30002); found = []
    for (x, z), ground in PHANTOMS:
        body = body_at(city, x, z)
        if body is None: print('ya no está', x, z); continue
        region = city.roofs(Point(x, z).buffer(130))[body][1]; away(city, body); found.append((region, ground)); print('fuera', body, 'm2', round(region.area))
    for region, ground in found:
        # What another building covers keeps what it had.
        if ground is not None: relay(city, region.buffer(0.05, join_style=2), ground)
    risen = unary_union([*(stand(city, orto, *row) for row in MISSING), *(Point(p).buffer(0.2) for p in FELLED)]); T = city.sections['trees']; felled = [i for i, r in enumerate(T) if risen.dwithin(Point(*(v / 10 for v in struct.unpack_from('<2h', r))), 0.4)]
    city.sections['trees'] = [r for i, r in enumerate(T) if i not in set(felled)]; city.index['mapped'] -= sum(i < city.index['mapped'] for i in felled); print('árboles que estaban en un tejado o en una estatua', len(felled))
    for region, ground in found: print('árboles', trees(city, orto, region, courts(city, osm, orto, region), rng))
    city.save()
