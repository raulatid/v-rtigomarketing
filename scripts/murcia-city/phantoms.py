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
    # A plot in San Andrés where people park: seven houses, and the wing of an eighth (LOPPED)
    *(((x, z), None) for x, z in ((-290.0, 569.9), (-285.3, 568.7), (-280.6, 586.6), (-285.9, 579.3), (-293.5, 576.2), (-289.1, 574.1), (-293.4, 572.8))),
)
#: A house that is there but for a part of it: a spot under the roof that stays, and the ground it does not cover.
LOPPED = (((-308.0, 594.0), ((-298.8, 591.1), (-303.0, 599.0), (-297.9, 600.0), (-283.0, 603.0), (-274.0, 595.5), (-286.0, 580.5), (-291.0, 578.0), (-298.8, 588.0))),)
#: Packed earth where people park: a sheet like those of the courts, that call 4 the sand (`Pitch`, in `format.ts`). It runs in under the houses beside it.
EARTH = ([4, -291.3, 585.7, -0.593, 0.805, 17.5, 13.15],)
#: Lawns whose green passes for crowns: before the stage of the open-air theatre of Murcia Parque, and behind its stand.
LAWNS = (
    ((-636.5, 330.4), (-620.2, 324.6), (-616.6, 326.0), (-614.6, 332.8), (-614.1, 340.2), (-614.4, 344.2), (-616.0, 351.8), (-618.7, 359.1), (-622.0, 366.0), (-628.4, 366.2), (-639.4, 358.0), (-638.6, 345.4)),
    ((-612.9, 359.3), (-609.2, 357.2), (-601.8, 364.3), (-611.8, 372.8), (-620.6, 369.8), (-617.4, 366.0)),
)
SPORTS = dict(soccer=0, futsal=0, tennis=1, padel=2, basketball=3, multi=3, skateboard=5)
#: White plates with small square windows, over shops behind a row of pillars.
PLATES = dict(mat='metal', color='#e0e0de', planta='V', hueco='normal', marco='#4a4640', bajo='soportal', color_bajo='#3a3a3a', cornisa=0)
#: Nobody has photographed these, or we have not seen it: a plain front of each trade.
SCHOOL = dict(mat='enfoscado', color='#cdb796', planta='V', hueco='ancho', marco='#d8d4cc', bajo='vivienda', color_bajo='#b98d6a', cornisa=1)
SHOP = dict(mat='enfoscado', color='#d2c8b6', planta='V', hueco='ancho', marco='#8e8e8c', bajo='comercio', color_bajo='#c9bda8', cornisa=0)
LIBRARY = dict(mat='hormigon', color='#d6d4ce', planta='W', hueco='ancho', marco='#3c4146', bajo='vivienda', color_bajo='#c8c6c0', cornisa=1)
HALL = dict(mat='metal', color='#cfd1cf', planta='C', ultima='W', hueco='ancho', marco='#7e8486', bajo='ciego', color_bajo='#b9a58c', cornisa=0)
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
    # La Flota: a school in three wings, and the one by the river, with what the language school lacks of its own.
    ([(513, -1064.1), (564.2, -1099.1), (568.5, -1092), (516.1, -1054.7)], 2, SCHOOL),
    ([(532.5, -1125.2), (539.2, -1126.2), (541.5, -1120), (544.5, -1120), (549, -1114), (553.5, -1110.5), (555.8, -1102.2), (553.2, -1098), (538.2, -1089), (526, -1105), (531.7, -1110.8), (530.8, -1117), (534.2, -1119)], 1, SCHOOL, True),
    ([(525.5, -1053.8), (531.6, -1057), (542.8, -1058.5), (559.6, -1068.7), (562, -1061.3), (554.9, -1052.9), (545.6, -1053.8), (539.1, -1047.3), (528.8, -1049.1)], 1, SCHOOL),
    ([(396.5, -1398.7), (411.4, -1403.9), (427.2, -1368.9), (410.8, -1363.7)], 2, SCHOOL, True),
    ([(412.3, -1356.8), (430.6, -1363.3), (438.4, -1350.3), (420.1, -1342)], 2, SCHOOL, True),
    ([(392.5, -1327.8), (419.2, -1338), (423.9, -1330.9), (397.2, -1318.7)], 1, SCHOOL),
    ([(386.4, -1419.5), (403.1, -1425.6), (410.7, -1405.8), (393.1, -1399.2)], 1, SCHOOL),
    ([(366.5, -1390.9), (390.9, -1401.5), (392.2, -1395.9), (368.5, -1386.6)], 1, SCHOOL, True),
    ([(428.8, -1392.6), (434.3, -1396.3), (440.6, -1390.8), (445.9, -1395.3), (463, -1372.4), (459.3, -1366.3), (456.6, -1362.1), (458.6, -1361.2), (454.2, -1356.9)], 3, (458, -1390)),
    # The shop round three towers of Jorge Manrique, and two towers by the Infante of which the cadastre has a corner, that are like their neighbours.
    ([(1011.8, 283.6), (1069, 271.1), (1070.9, 280.8), (1039.5, 292.3), (1049.4, 337), (1001, 343.6), (996.7, 339.5), (994.5, 332), (1015, 325.5), (1015, 307.8)], 1, SHOP),
    ([(766.6, 398), (768.2, 403.8), (772.4, 403), (772, 401.5), (780.8, 399.3), (780.9, 400.2), (782.8, 407.7), (782.2, 407.9), (774.8, 409.7), (775.8, 413.8), (779.8, 412.9), (781.5, 420.3), (780.2, 420.6), (780.6, 421.9), (772.7, 423.5), (771.3, 416.4), (767.6, 417.4), (768.1, 419.9), (759.3, 421.9), (757.4, 414.3), (765.8, 412.4), (766.2, 412.3), (765.2, 407.8), (764.6, 407.8), (759.8, 408.8), (757.9, 400.7), (758.8, 400.6), (758.7, 399.7), (766.6, 398)], 8, (707, 366)),
    ([(720.4, 404.2), (722, 410), (726.2, 409.2), (725.8, 407.7), (734.6, 405.5), (734.7, 406.4), (736.6, 413.9), (736, 414.1), (728.6, 415.9), (729.6, 420), (733.6, 419.1), (735.3, 426.5), (734, 426.8), (734.4, 428.1), (726.5, 429.7), (725.1, 422.6), (721.4, 423.6), (721.9, 426.1), (713.1, 428.1), (711.2, 420.5), (719.6, 418.6), (720, 418.5), (719, 414), (718.4, 414), (713.6, 415), (711.7, 406.9), (712.6, 406.8), (712.5, 405.9), (720.4, 404.2)], 8, (707, 366)),
    # By the seminary, its red wing and its grey one; the nursery in a curve; the hall of tiles behind La Fama.
    ([(663.8, 47.4), (706.1, 36.2), (709.3, 51), (709.7, 61.9), (704.9, 62.9), (702, 57.5), (697.1, 53.6), (691.6, 51), (664, 54.2)], 1, SCHOOL),
    ([(672.4, 61.9), (683.2, 59), (682.6, 57.1), (694.5, 54.6), (702, 57.5), (704.9, 62.9), (698.8, 69.1), (677.1, 71.6)], 2, SCHOOL),
    ([(977.7, 928.1), (984.3, 924.6), (1004.1, 917.7), (1017.8, 915.9), (1017.8, 905.7), (1025.8, 904.1), (1031.9, 907), (1035.4, 914.2), (1034.6, 921.3), (1030.3, 926.4), (1018.7, 928.1)], 1, SCHOOL),
    ([(977.7, 928.3), (1018.7, 928.3), (1018.7, 940.8), (984.3, 940.3), (979.4, 936.6)], 1, SCHOOL),
    ([(806, -417.4), (837.1, -418.6), (838, -398.8), (807.3, -395.3)], 2, SCHOOL, True),
    # Two wings of a school to the north-west, a library, and what is left of the police station.
    ([(-506.2, -1007.8), (-468, -1019.3), (-465.6, -1012), (-504.6, -1000)], 2, SCHOOL),
    ([(-504.5, -998), (-493.4, -1000.7), (-484.5, -970.4), (-495.6, -967.8)], 2, SCHOOL),
    ([(277.7, 1351.9), (281, 1369.4), (303.2, 1365.3), (299.8, 1347.8)], 2, LIBRARY),
    ([(-1026, -180), (-1026.5, -183.8), (-1016.8, -184.5), (-1016, -176.5), (-1010, -168.5), (-1010, -163), (-1022, -160), (-1023.5, -164)], 1, SCHOOL),
    # Pools and halls: the Infante's, the Mar Menor's, the one of the west; and the platforms of the coaches.
    ([(604.3, 839.7), (665.3, 821.1), (673, 846.7), (647, 854.3), (646.3, 849.1), (609.9, 858.7)], 2, SCHOOL),
    ([(617.4, 873.6), (657.4, 870.7), (659.3, 891.5), (667, 891.6), (669.7, 925.3), (623.5, 926.3), (621.4, 896), (619, 896)], 4, HALL),
    ([(659.3, 890.9), (676.1, 889.9), (679.3, 930.3), (624.3, 934), (623.5, 926.3), (669.7, 925.3), (667, 891.6)], 2, HALL),
    ([(-717.5, -1279.5), (-698, -1283.8), (-688, -1283.3), (-683.3, -1279), (-679.8, -1265), (-676.7, -1247), (-678.2, -1237.5), (-706.5, -1230.2)], 2, HALL),
    ([(-1305.9, 180), (-1336.9, 183.7), (-1334.9, 200.4), (-1303.9, 196.7)], 1, HALL),
    ([(-1046.7, -152.1), (-1031.3, -155), (-1013.4, -63), (-1028.3, -60.1)], 1, HALL),
    # Two low houses in the gardens to the north.
    ([(-143.5, -693.9), (-135.3, -693.1), (-129, -689.8), (-128.5, -681.7), (-141.2, -679.1), (-142, -686.4), (-143.2, -686.9)], 1, SCHOOL),
    ([(201.3, -688.2), (200.9, -699.4), (176.7, -698.5), (177.1, -687.2)], 1, SHOP),
)
#: Trees of the map and of the photograph that would grow out of a statue (Alfonso X's and the Sardinero's), out of the creeper on the
#: pergola of the Plaza de la Universidad, which is what the photograph shows there, and out of the pond of the Salitre, whose banks they hang over.
FELLED = (
    (-176.7, -783.4), (-199, 301.5),
    (179, -435), (187.5, -446.5), (197, -452), (203, -454), (209, -456.5), (214, -453.5), (222, -454.5), (231.5, -445.5), (236.5, -445),
    (-772.5, -601), (-746, -633), (-745.5, -624), (-781.5, -615.5), (-746, -603), (-753.5, -629), (-776.5, -599), (-732, -605), (-750.5, -622.5), (-743, -608), (-746, -617.5), (-750.5, -618), (-737.5, -624.5),
)
DRY = 1.2  # metres from a wall or a court to the nearest trunk

#: The cuttings and the holes of the underpass of Atalayas (`outline` and `WELLS` in `landmarks/underpassPlan.ts`), and how its four lines change: those points, and what they become.
DUG = (
    [(587.6, -747.8), (715.5, -712), (711.4, -697), (583.4, -732.9)],
    [(1120.4, -396.1), (1115.5, -422), (1106.4, -453.6), (1098.9, -471.9), (1090.2, -491.3), (1075, -516.7), (1088.2, -524.7), (1103.8, -498.7), (1113.1, -478.1), (1121.2, -458.4), (1130.5, -425.6), (1135.6, -398.9)],
    [(771.8, -680), (772, -683.5), (773.5, -688), (777, -691.8), (780.5, -692.8), (785, -692), (788, -690.5), (791, -687), (792.2, -683), (791.5, -679), (789.2, -675.5)],
    [(977, -629.7), (974.5, -624.7), (966, -625), (961.5, -627.5), (958.5, -631), (957.5, -635), (958.5, -638)],
    [(1071.3, -545.8), (1070.8, -543.7), (1069.2, -542.2), (1067.2, -541.7), (1065.1, -542.2), (1063.6, -543.8), (1063.1, -545.8), (1063.6, -547.9), (1065.2, -549.4), (1067.2, -549.9), (1069.3, -549.4), (1070.8, -547.8)],
)
BENT = (
    ([712.7, -700.0], [712.7, -700.0, 722.3, -697.3]), ([715.1, -707.5], [724.7, -704.8, 715.1, -707.5]),
    ([1079.3, -518.2], [1074.2, -526.8, 1079.3, -518.2]), ([1085.3, -521.7], [1085.3, -521.7, 1080.2, -530.3]),
    ([1122.1, -407.1, 1124.3, -390.9], [1122.1, -407.1, 1123.4, -397.6, 1124.3, -390.9]), ([1131.9, -396.5, 1128.1, -418.0], [1131.9, -396.5, 1131.6, -398.3, 1128.1, -418.0]),
)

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

def roof(city, g, body, floors, tile, taller):
    """Its roof: flat, or of tile, as in `build_city.py`."""
    t = city.tiles[city.at(*g.representative_point().coords[0])]
    def lay(v, tri, heights):
        o = len(t['roof']); t['roof'] += [struct.pack('<2hH2B', q10(x), q10(z), body, floors, h) for (x, z), h in zip(v, heights)]
        for a, b, c in tri: t['tops'] += [struct.pack('<H', o + int(k)) for k in ((a, c, b) if (v[b][0] - v[a][0]) * (v[c][1] - v[a][1]) > (v[b][1] - v[a][1]) * (v[c][0] - v[a][0]) else (a, b, c))]
    if tile:
        for v, tri, heights, level in plane.slopes(g, taller): lay(v, tri, [max(1, round(((1.0 if floors > 1 else 0.35) + h) * 10)) for h in (heights if heights is not None else [level] * len(v))])
    else: v, tri = plane.fan(g); lay(v, tri, [0] * len(v))

def enclose(city, g, body, floors, near, done=None, bare=False):
    """Its walls, wherever what is beside it does not reach as high and there is none yet; `bare`, those of a house that has lost the one that leant on it."""
    def tallest(x, z): return max((f for f, p in near if p.contains(Point(x, z))), default=0)
    n = 0
    for r in (g.exterior, *g.interiors):
        runs = []
        for (ax, az), (bx, bz) in zip(r.coords, r.coords[1:]):
            l = math.hypot(bx - ax, bz - az); ux, uz = (bx - ax) / l, (bz - az) / l; steps = max(1, round(l / 0.5)); was = None
            for i in range(steps):
                x, z = ax + ux * l * (i + 0.5) / steps, az + uz * l * (i + 0.5) / steps; low = min(floors, tallest(x + uz * 0.3, z - ux * 0.3)); blind = low > 0 or tallest(x + uz * 2.2, z - ux * 2.2) >= floors
                here = (floors if done is not None and done.contains(Point(x, z)) else low, blind or bare)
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
    return n

def reshape(city, body, plan):
    """The same building on another plan, of one piece or of several: it keeps its number, its floors, its front, and every wall that is still on its edge."""
    old = [struct.unpack('<2hH2B', r) for t in city.tiles for r in t['roof'] if struct.unpack_from('<H', r, 4)[0] == body]; floors, tile = old[0][3], any(v[4] for v in old)
    pieces = [shapely.geometry.polygon.orient(g, 1.0) for g in polys(plan)]; edge = unary_union([g.boundary for g in pieces]).buffer(0.15); kept = []
    for t in city.tiles:
        for r in t['wall']:
            v = struct.unpack('<4h2HH3B', r)
            if v[6] == body and edge.contains(LineString([(v[0] / 10, v[1] / 10), (v[2] / 10, v[3] / 10)])): kept.append((t, r))
    away(city, body); done = unary_union([LineString([(v[0] / 10, v[1] / 10), (v[2] / 10, v[3] / 10)]).buffer(0.12, cap_style='flat') for v in (struct.unpack('<4h', r[:8]) for _, r in kept)]) if kept else None; n = 0
    for t, r in kept: t['wall'].append(r)
    for g in pieces:
        near = list(city.roofs(g.buffer(4)).values()); roof(city, g, body, floors, tile, [p for f, p in near if f >= floors]); n += enclose(city, g, body, floors, near, done, bool(kept))
    print('rehecho', body, 'm2', [round(g.area) for g in pieces], 'paredes que siguen', len(kept), 'nuevas', n)

def footprint(city, body):
    """Its plan, without the eaves."""
    out = []
    for t in city.tiles:
        v = [struct.unpack('<2hH2B', r) for r in t['roof']]; f = [struct.unpack('<H', r)[0] for r in t['tops']]
        for k in range(0, len(f), 3):
            q = [v[j] for j in f[k:k + 3]]
            if q[0][2] == body and not any(0 < p[4] < (10 if p[3] > 1 else 3) for p in q): out.append(Polygon([(p[0] / 10, p[1] / 10) for p in q]).buffer(0.02, join_style=2))
    return unary_union(out).buffer(-0.02, join_style=2).simplify(0.05)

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
    S['buildings'].append(struct.pack('<8B', style, (seed + body * 37) % 256, card & 255, min(255, floors), *(int(v) for v in np.median(sun, axis=0)), card >> 8))
    roof(city, g, body, floors, tile, [p for f, p in near if f >= floors]); n = enclose(city, g, body, floors, near)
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

def dig(city):
    """No ground nor kerbs over the underpass of Atalayas; its lanes go on for a few metres under the lid, and have a corner where the ramp starts."""
    for ring in DUG:
        hole = Polygon(ring)
        for i in city.under(hole):
            t = city.tiles[i]
            for kind in range(4):
                rows = [(k, p) for k, p in city.triangles(i, kind) if p.intersection(hole).area > 0.01]; gone = {k + j for k, _ in rows for j in range(3)}
                if not rows: continue
                t['floor'] = [r for k, r in enumerate(t['floor']) if k not in gone]; city.lay(i, unary_union([p.buffer(0) for _, p in rows]).difference(hole).simplify(0.03), kind)
            used = sorted({struct.unpack('<H', r)[0] for r in t['floor']}); at = {k: n for n, k in enumerate(used)}
            t['ground'] = [t['ground'][k] for k in used]; t['floor'] = [struct.pack('<H', at[struct.unpack('<H', r)[0]]) for r in t['floor']]
            kerbs = []
            for r in t['kerb']:
                v = struct.unpack('<4h', r); line = LineString([(v[0] / 10, v[1] / 10), (v[2] / 10, v[3] / 10)])
                if not line.intersects(wide := hole.buffer(0.35)): kerbs.append(r); continue
                kerbs += [struct.pack('<4h', *(q10(v) for p in (l.coords[0], l.coords[-1]) for v in p)) for l in lines(line.difference(wide)) if l.length > 0.15]
            t['kerb'] = kerbs
        # What stood there stands behind the wall.
        edge = hole.buffer(1.1)
        for k, r in enumerate(city.sections['lamps']):
            x, z, *rest = struct.unpack('<2h2bBx', r); p = Point(x / 10, z / 10)
            if hole.buffer(0.6).contains(p): q = edge.exterior.interpolate(edge.exterior.project(p)); city.sections['lamps'][k] = struct.pack('<2h2bBx', q10(q.x), q10(q.y), *rest)
    for before, after in BENT:
        way = next(s[4] for s in city.index['streets'] if any(s[4][k:k + len(before)] == before for k in range(0, len(s[4]), 2)))
        k = next(k for k in range(0, len(way), 2) if way[k:k + len(before)] == before); way[k:k + len(before)] = after

def mend(city, osm, orto, phantoms=PHANTOMS, lopped=LOPPED, missing=MISSING, felled=FELLED, lawns=LAWNS, earth=EARTH):
    rng = np.random.default_rng(30002); found = []
    for (x, z), ground in phantoms:
        body = body_at(city, x, z)
        if body is None: print('ya no está', x, z); continue
        region = city.roofs(Point(x, z).buffer(130))[body][1]; away(city, body); found.append((region, ground)); print('fuera', body, 'm2', round(region.area))
    for region, ground in found:
        # What another building covers keeps what it had.
        if ground is not None: relay(city, region.buffer(0.05, join_style=2), ground)
    for spot, out in lopped: body = body_at(city, *spot); reshape(city, body, max(polys(footprint(city, body).difference(Polygon(out))), key=lambda q: q.area))
    for ring in lawns: relay(city, Polygon(ring), GRASS)
    city.index['pitches'] += [list(sheet) for sheet in earth]
    risen = unary_union([*(stand(city, orto, *row) for row in missing), *(Point(p).buffer(0.2) for p in felled), *map(Polygon, lawns)]); T = city.sections['trees']; gone = {i for i, r in enumerate(T) if risen.dwithin(Point(*(v / 10 for v in struct.unpack_from('<2h', r))), 0.4)}
    city.sections['trees'] = [r for i, r in enumerate(T) if i not in gone]; city.index['mapped'] -= sum(i < city.index['mapped'] for i in gone); print('árboles que estaban en un tejado, en una estatua o en un césped', len(gone))
    for region, ground in found: print('árboles', trees(city, orto, region, courts(city, osm, orto, region), rng))
    dig(city)

if __name__ == '__main__':
    folder, osm, orto = sys.argv[1:4]; city = City(folder); osm = json.load(open(osm)); mend(city, osm['elements'] if isinstance(osm, dict) else osm, Image.open(orto)); city.save()
