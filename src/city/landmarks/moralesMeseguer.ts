/**
 * The Hospital Morales Meseguer: a comb of white wards, with the block of pale stone
 * to its south, the new one clad in clay along the street to the east and a long shed
 * of solar panels to the north. Every body, with its floors, is the cadastre's; the
 * roofs and their panels are off the aerial photograph, and so is the height of a
 * floor: the shadow of the block of stone is as long as twenty-five metres, for its
 * eight. The columns of windows of the two white fronts to the avenue are counted from
 * the street, five and seven. How they run elsewhere is a guess, and so are the shed
 * and the hall at the entrance, that no picture shows: those are left sober.
 */
import { type Mason, paint, type Paint, type Point } from './mason'
import { hut, late, pane, UNLIT } from './publicKit'
import { closer, Frame, WORLD } from './santoDomingoKit'

const WHITE = paint(0xe8d9ba, 'plaster'), STONE = paint(0xcbb088, 'ashlar'), CLAY = paint(0xc58f60, 'plaster'), RUST = paint(0xa06f49, 'plaster'), GREY = paint(0xa7a49a, 'plaster'), SEAM = paint(0xa09a8c, 'plaster'), DARK = paint(0x35373a, 'metal'), BLIND = paint(0xf0ece0, 'plaster')
const TILES = paint(0x97573f, 'plaster'), GRAVEL = paint(0x9d9585, 'plaster'), FELT = paint(0x858684, 'plaster'), CELLS = paint(0x101a2c, 'glow')
const FLOOR = 3.15, LEDGE = 0.9

/** How many floors, and then every corner with the floor from which the wall to the next one is seen: as many as the body has, and there is no wall. */
type Body = readonly number[]
/** The wards: white, in a comb. */
const WARDS: readonly Body[] = [
  [9, -83.9, -1147.2, 8, -73.7, -1150.1, 6, -75.8, -1157.7, 6, -79.7, -1156.5, 7, -78.8, -1154.1, 7, -88.9, -1150.9, 7, -87.4, -1146.2, 1],
  [9, -108.1, -1112.3, 1, -107.9, -1111.3, 1, -99.2, -1113.8, 8, -95.6, -1114.8, 0, -94.1, -1115.3, 0, -94.4, -1116.5, 8, -96.4, -1122.6, 8, -75.6, -1128.7, 8, -77.6, -1135.9, 8, -80.6, -1135.1, 1, -98.5, -1129.8, 1, -99.9, -1134.6, 1, -104.5, -1137.3, 1, -105.5, -1141.1, 7, -112.6, -1139.1, 1, -111.3, -1135.3, 1, -113.7, -1130.4, 1, -112.2, -1125.8, 1, -130.3, -1120.4, 8, -132.9, -1119.6, 8, -130.7, -1112.6, 8, -110, -1118.5, 8],
  [9, -144.5, -1130.1, 8, -133.9, -1133.1, 1, -130.6, -1134.1, 7, -131.8, -1138.5, 7, -141.6, -1135.7, 7, -142.4, -1138.6, 6, -146.5, -1137.3, 0],
  [8, -94.4, -1116.5, 0, -69.9, -1123.5, 0, -70, -1124.1, 0, -64.4, -1125.7, 0, -71.7, -1150.7, 6, -73.7, -1150.1, 8, -83.9, -1147.2, 1, -80.6, -1135.1, 8, -77.6, -1135.9, 8, -75.6, -1128.7, 8, -96.4, -1122.6, 8],
  [8, -94.1, -1109.9, 0, -95.6, -1114.8, 8, -99.2, -1113.8, 1, -97.8, -1109, 8],
  [8, -144.5, -1130.1, 0, -146, -1129.7, 0, -138.7, -1104.1, 0, -116.9, -1109.8, 1, -108.1, -1112.3, 8, -110, -1118.5, 8, -130.7, -1112.6, 8, -132.9, -1119.6, 8, -130.3, -1120.4, 1, -133.9, -1133.1, 8],
  [7, -142.4, -1138.6, 7, -141.6, -1135.7, 7, -131.8, -1138.5, 7, -130.6, -1134.1, 1, -112.6, -1139.1, 7, -105.5, -1141.1, 1, -87.4, -1146.2, 7, -88.9, -1150.9, 7, -78.8, -1154.1, 7, -79.7, -1156.5, 6, -89.5, -1153.9, 2, -105.8, -1149.2, 6, -116.6, -1146.1, 2, -132.8, -1141.4, 6],
  [6, -89.5, -1153.9, 6, -75.8, -1157.7, 0, -81.8, -1178.4, 5, -95.4, -1174.3, 2],
  [6, -105.8, -1149.2, 2, -111.5, -1169.5, 4, -122.4, -1166.4, 2, -116.6, -1146.1, 6],
  [6, -146.5, -1137.3, 6, -132.8, -1141.4, 2, -138.7, -1162, 5, -152.3, -1157.8, 0],
  [5, -81.8, -1178.4, 0, -83, -1182.5, 3, -96.6, -1178.5, 2, -95.4, -1174.3, 5],
  [5, -138.7, -1162, 2, -139.8, -1166, 3, -153.5, -1161.9, 0, -152.3, -1157.8, 5],
  [4, -122.4, -1166.4, 4, -111.5, -1169.5, 2, -113.9, -1178, 0, -124.8, -1174.8, 2],
  [3, -83, -1182.5, 0, -84.1, -1186.6, 0, -97.9, -1182.6, 2, -96.6, -1178.5, 3],
  [3, -139.8, -1166, 2, -141.1, -1170.1, 0, -154.7, -1166.2, 0, -153.5, -1161.9, 3],
  [2, -113.9, -1178, 2, -105.8, -1149.2, 2, -89.5, -1153.9, 2, -97.9, -1182.6, 0],
  [2, -141.1, -1170.1, 2, -132.8, -1141.4, 2, -116.6, -1146.1, 2, -124.8, -1174.8, 0],
  [1, -99.9, -1134.6, 1, -98.5, -1129.8, 1, -80.6, -1135.1, 1, -83.9, -1147.2, 1, -105.5, -1141.1, 1, -104.5, -1137.3, 1],
  [1, -115, -1103.9, 1, -97.8, -1109, 1, -99.2, -1113.8, 1, -107.9, -1111.3, 1, -108.1, -1112.3, 1, -116.9, -1109.8, 0],
  [1, -113.7, -1130.4, 1, -111.3, -1135.3, 1, -112.6, -1139.1, 1, -133.9, -1133.1, 1, -130.3, -1120.4, 1, -112.2, -1125.8, 1],
]
/** The block to the south, of pale stone, and the hall at its foot. */
const SOUTH: readonly Body[] = [
  [9, -96.9, -1106.1, 8, -93.3, -1094.1, 8, -84.2, -1097.1, 8, -83, -1093.5, 8, -81.5, -1092.5, 8, -79.8, -1092.4, 8, -78.1, -1093.5, 8, -77.3, -1095.4, 8, -77.6, -1097.2, 8, -79.2, -1098.6, 8, -69.3, -1101.5, 8, -69.5, -1105.6, 8, -82.5, -1110.1, 0, -89.8, -1111.1, 0, -94.1, -1109.9, 8, -97.8, -1109, 2],
  [8, -129.6, -1096.6, 0, -134.1, -1095.3, 0, -127.7, -1080.1, 0, -126.3, -1079.2, 0, -92, -1088.6, 0, -90.6, -1084.7, 1, -89.2, -1083.6, 1, -87.4, -1084.4, 1, -87.4, -1090.3, 1, -81.4, -1091.9, 0, -58.4, -1098.3, 0, -60.9, -1113.5, 0, -61.8, -1114.2, 0, -63.6, -1114.2, 0, -64.9, -1113, 0, -64.1, -1108, 0, -64.7, -1107.7, 0, -67, -1114.6, 0, -82.5, -1110.1, 8, -69.5, -1105.6, 8, -69.3, -1101.5, 8, -79.2, -1098.6, 8, -77.6, -1097.2, 8, -77.3, -1095.4, 8, -78.1, -1093.5, 8, -79.8, -1092.4, 8, -81.5, -1092.5, 8, -83, -1093.5, 8, -84.2, -1097.1, 8, -93.3, -1094.1, 8, -96.9, -1106.1, 2],
  [2, -117.8, -1060, 0, -114, -1051.6, 0, -110.5, -1048.8, 0, -107.2, -1048.4, 0, -93.8, -1050.3, 0, -77.5, -1055.4, 0, -68.8, -1059.5, 0, -68.5, -1059.1, 0, -65.7, -1061.3, 0, -67.7, -1068.3, 1, -69, -1072.9, 0, -73, -1086.8, 0, -76.8, -1085.8, 1, -90, -1082, 0, -123.2, -1072.2, 0, -119, -1062.7, 1, -100.1, -1069, 1, -99.2, -1066.2, 1],
  [2, -129.6, -1096.6, 2, -96.9, -1106.1, 2, -97.8, -1109, 1, -115, -1103.9, 0, -130.5, -1099.4, 0],
  [1, -67.7, -1068.3, 0, -54.3, -1071.9, 0, -55.7, -1076.4, 0, -69, -1072.9, 1],
  [1, -91.3, -1086.3, 0, -90, -1082, 1, -76.8, -1085.8, 0, -77.3, -1087.7, 0, -78.1, -1088.2, 0, -80.3, -1087.7, 0, -81.4, -1091.9, 1, -87.4, -1090.3, 1, -87.2, -1085.1, 1, -88, -1083.8, 1, -90, -1083.9, 1],
  [1, -117.8, -1060, 1, -99.2, -1066.2, 1, -100.1, -1069, 1, -119, -1062.7, 0],
]
/** The new block along the street to the east, clad in clay. */
const NEW: readonly Body[] = [
  [7, -47.1, -1156.8, 0, -44.5, -1155.3, 0, -42.9, -1215.5, 0, -43.5, -1220.3, 0, -46.7, -1231.4, 0, -58.2, -1227.4, 0, -64, -1227.1, 0, -59.2, -1210.2, 5, -57.6, -1204.3, 1, -54.5, -1205.2, 2, -52.5, -1205.8, 2, -50, -1189.7, 1, -53.2, -1188.8, 5, -52.5, -1186.6, 6, -49.8, -1184.6, 6, -48.2, -1181.7, 6, -48.5, -1172.5, 2, -47.2, -1168, 2, -47.1, -1161.8, 2, -49.5, -1161.1, 6, -49.7, -1158.2, 5],
  [7, -64.5, -1151, 6, -51.7, -1154.9, 6, -56.2, -1159, 6, -57.7, -1165, 6, -67.8, -1162.2, 0, -67.2, -1160.2, 6, -65, -1152.6, 0],
  [6, -63.9, -1208.9, 0, -65.8, -1208.4, 0, -67.2, -1211.5, 0, -82.1, -1211.8, 0, -73.8, -1183, 5, -72.7, -1179.2, 0, -67.8, -1162.2, 6, -57.7, -1165, 6, -56.2, -1159, 6, -51.7, -1154.9, 6, -64.5, -1151, 0, -62.5, -1143.9, 5, -55.4, -1145.3, 5, -52.2, -1147.6, 5, -50.2, -1151.5, 5, -49.7, -1158.2, 6, -49.5, -1161.1, 2, -48.5, -1172.5, 6, -47.9, -1180, 5, -48.9, -1183.4, 5, -51.3, -1185.9, 5, -54.4, -1187.2, 5, -58, -1186.9, 5],
  [6, -65, -1152.6, 6, -67.2, -1160.2, 0, -75.8, -1157.7, 6, -73.7, -1150.1, 6, -71.7, -1150.7, 0],
  [5, -47.1, -1156.8, 5, -49.7, -1158.2, 5, -50.3, -1150.9, 5, -52.9, -1146.9, 5, -55.4, -1145.3, 5, -62.5, -1143.9, 0, -61.7, -1141.3, 0, -54.9, -1142.6, 0, -51, -1144.9, 0, -49, -1147.2, 0, -47.7, -1150, 0],
  [5, -63.9, -1208.9, 5, -58, -1186.9, 5, -55.5, -1187.3, 5, -52.5, -1186.6, 5, -53.2, -1188.8, 1, -57.6, -1204.3, 5, -59.2, -1210.2, 0],
  [5, -73.8, -1183, 0, -79.7, -1181.3, 0, -78.7, -1177.5, 0, -72.7, -1179.2, 5],
  [2, -48.5, -1172.5, 2, -49.5, -1161.1, 2, -47.1, -1161.8, 2, -47.2, -1168, 2],
  [2, -50, -1189.7, 2, -52.5, -1205.8, 2, -54.5, -1205.2, 1],
  [1, -53.2, -1188.8, 1, -50, -1189.7, 1, -54.5, -1205.2, 1, -57.6, -1204.3, 1],
]
/** The long shed to the north, that is all solar panels. */
const SHED: readonly Body[] = [
  [2, -165.7, -1201, 0, -173.4, -1198.7, 0, -164.2, -1168.1, 0, -83.2, -1192.2, 0, -92.4, -1223, 0],
]
/** What stands along the street to the north. */
const LODGES: readonly Body[] = [
  [2, -149, -1208.8, 0, -131.4, -1214.2, 0, -134.7, -1225.2, 0, -152.2, -1220, 1],
  [1, -93.5, -1246.8, 0, -92.1, -1242.8, 0, -76.1, -1248.2, 0, -77.5, -1252.5, 0],
  [1, -119.9, -1235.8, 0, -126.5, -1233.8, 0, -124.5, -1227.1, 0, -117.8, -1229.1, 0],
  [1, -152.2, -1220, 0, -171.1, -1214.3, 0, -171.5, -1215.7, 0, -182.3, -1212.5, 0, -181.9, -1211.2, 0, -183.8, -1210.7, 0, -180.4, -1199.2, 0, -149, -1208.8, 1],
]

interface Skin { wall: Paint; roof: Paint; yard?: Paint; height(floors: number): number; dress(m: Mason, l: number, low: number, high: number, from: Point): void }
const rise = (floors: number): number => floors * FLOOR + (floors ? 0.5 : 0)

export function moralesMeseguer(m: Mason): void {
  m.flood = UNLIT
  stand(m, WARDS, { wall: WHITE, roof: TILES, yard: GRAVEL, height: rise, dress: ward })
  stand(m, SOUTH, { wall: STONE, roof: GRAVEL, height: rise, dress: south })
  stand(m, NEW, { wall: CLAY, roof: FELT, height: rise, dress: clad })
  stand(m, SHED, { wall: GREY, roof: FELT, height: (floors) => floors * 4.5, dress: plain })
  stand(m, LODGES, { wall: GREY, roof: FELT, height: (floors) => floors * 3.4, dress: plain })
  roofs(m)
}

function stand(m: Mason, bodies: readonly Body[], { wall, roof, yard = roof, height, dress }: Skin): void {
  for (const [floors = 0, ...rest] of bodies) {
    const n = rest.length / 3, corner = (i: number): Point => [rest[(i % n) * 3]!, rest[(i % n) * 3 + 1]!], ring = Array.from({ length: n }, (_, i) => corner(i)), top = height(floors)
    m.slab(ring, top, floors < 3 ? yard : roof, 0.88)
    ring.forEach((p, i) => {
      const low = rest[i * 3 + 2]!
      if (low >= floors) return
      const l = m.at(p, corner(i + 1))
      // From a little under the roof it stands on, whichever skin that one is of.
      m.panel(0, l, low * 3, top + LEDGE, 0, wall)
      closer(m, 1, () => {
        m.back(0, l, top, top + LEDGE, -0.3, wall)
        m.quad([0, top + LEDGE, 0], [l, top + LEDGE, 0], [l, top + LEDGE, -0.3], [0, top + LEDGE, -0.3], wall)
      })
      dress(m, l, low, floors, p)
    })
  }
}

/** A window laid on the wall: those with a light, from wherever they are seen; the rest, as slim things are. */
function light(m: Mason, u: number, w: number, y0: number, y1: number, one: number, blind?: Paint): void {
  const tone = late(m, one), down = m.random()
  m.slim = tone < 0.62
  pane(m, u, w, { y0, y1 }, 0.05, tone)
  m.slim = false
  if (blind && down > 0.3) closer(m, 1, () => m.panel(u - w / 2, u + w / 2, y1 - (y1 - y0) * (0.2 + 0.6 * down), y1, 0.09, blind))
}

/** The fronts whose columns have been counted, by the corner they start from. */
const COUNTED: readonly (readonly [x: number, z: number, columns: number])[] = [[-146, -1129.7, 5], [-152.3, -1157.8, 7], [-146.5, -1137.3, 1], [-134.1, -1095.3, 1]]
const columns = (l: number, pitch: number, [x, z]: Point): number => COUNTED.find(([a, b]) => a === x && b === z)?.[2] ?? Math.round((l - 0.8) / pitch)

function ward(m: Mason, l: number, low: number, high: number, from: Point): void {
  const n = columns(l, 3.9, from)
  for (let j = low; j < high; j += 1) {
    const y = rise(j)
    for (let i = 0; i < n; i += 1) light(m, ((i + 0.5) * l) / n, 1.5, y + 1, y + 2.5, 3, BLIND)
    if (j > low) closer(m, 2, () => m.panel(0, l, y - 0.04, y + 0.04, 0.03, SEAM))
  }
}

function south(m: Mason, l: number, low: number, high: number, from: Point): void {
  const n = columns(l, 2.85, from)
  // The hall at the entrance and the plinth: a band of glass.
  if (high < 3) { plain(m, l, low, high); return }
  for (let j = low; j < high; j += 1) for (let i = 0; i < n; i += 1) light(m, ((i + 0.5) * l) / n, 1.35, rise(j) + 0.75, rise(j) + 2.6, 3, BLIND)
  // The slot down the front to the south, by its corner.
  if (from[0] === -126.3) m.panel(3, 3.9, 0.3, rise(high), 0.06, DARK)
}

function plain(m: Mason, l: number, low: number, high: number): void {
  const n = Math.floor((l - 1) / 3.6), y = high > 1 ? 5 : 1.7
  if (low < high) for (let i = 0; i < n; i += 1) light(m, ((i + 0.5) * l) / n, 3.1, y, y + 1.1, 4)
}

/** Clay, in bands of two tones, and slots that shift from floor to floor; to the north, the bands of glass over its door. */
function clad(m: Mason, l: number, low: number, high: number, [x, z]: Point): void {
  closer(m, 1, () => { for (let j = Math.max(low, 1); j < high; j += 3) m.panel(0, l, rise(j), rise(j + 1), 0.03, RUST) })
  if (x === -46.7) {
    for (const j of [3, 4, 5]) for (let i = 0; i < 4; i += 1) light(m, l * (0.2 + 0.2 * i), l * 0.19, rise(j) + 0.9, rise(j) + 2.3, 2)
    m.panel(l * 0.2, l * 0.8, 0.2, 6.6, 0.05, DARK)
    for (let i = 0; i < 3; i += 1) light(m, l * (0.32 + 0.18 * i), l * 0.15, 0.4, 5.9, 1.4)
    return
  }
  const wide = z < -1211 && l > 12 && l < 16, n = wide ? 1 : Math.round((l - 1) / 7.6)
  for (let j = low; j < high; j += 1) for (let i = 0; i < n; i += 1) {
    const u = ((i + 0.5) * l) / n + (wide ? 0 : j % 2 ? 1 : -1) * Math.min(1.3, l / n / 8), w = wide ? 2 : Math.min(3.3, (l / n) * 0.6)
    light(m, u, w, rise(j) + 1.2, rise(j) + (wide ? 2.6 : 2.1), 4)
  }
}

/** Panels in rows, `u` along the rows from their first corner. */
function field(m: Mason, [x, z]: Point, [ux, uz]: Point, w: number, h: number, across: number, rows: number, y: number, fill = 0.86): void {
  const spot = (u: number, v: number): readonly [number, number, number] => [x + ux * u - uz * v, y + 0.4, z + uz * u + ux * v], a = w / across, b = h / rows
  for (let j = 0; j < rows; j += 1) for (let i = 0; i < across; i += 1) WORLD.slope(m, [spot(i * a, (j + fill) * b), spot((i + 0.94) * a, (j + fill) * b), spot((i + 0.94) * a, j * b), spot(i * a, j * b)], CELLS)
}

const ALONG: Point = [0.9615, -0.2748], SHIFTED: Point = [0.9576, -0.2881]
function roofs(m: Mason): void {
  // Three rows and a half of them hide the shed.
  field(m, [-172.6, -1197.8], SHIFTED, 79, 27.6, 9, 3, 9, 0.92)
  field(m, [-164.4, -1171.3], SHIFTED, 60, 3.2, 7, 1, 9)
  field(m, [-111.6, -1131], ALONG, 12, 17.5, 4, 8, rise(9), 0.7)
  closer(m, 1, () => {
    field(m, [-131.9, -1118.6], ALONG, 20.4, 5.8, 8, 3, rise(9), 0.7)
    field(m, [-96.2, -1121.9], ALONG, 19.6, 5.8, 8, 3, rise(9), 0.7)
    field(m, [-120.8, -1163.6], ALONG, 9.4, 17, 3, 7, rise(6), 0.7)
    field(m, [-131.6, -1094.6], ALONG, 33, 5.6, 11, 2, rise(8), 0.6)
    field(m, [-128.6, -1086], ALONG, 14, 2.4, 5, 1, rise(8), 0.8)
    field(m, [-92.6, -1107.4], ALONG, 13, 6.4, 5, 3, rise(9), 0.6)
    field(m, [-116.4, -1057.9], ALONG, 16, 7.4, 5, 4, rise(2), 0.65)
    field(m, [-95.8, -1068.6], ALONG, 24, 4.2, 8, 2, rise(2), 0.6)
    field(m, [-57.2, -1225.6], ALONG, 11.4, 26, 3, 9, rise(7), 0.5)
    field(m, [-73.4, -1186.6], ALONG, 13.6, 16.8, 5, 6, rise(6), 0.7)
    // The machines on the new block, between its two heights, and the lifts of the wards.
    const new_ = new Frame([-79.8, -1206.6], [-64.4, -1210.6])
    for (let i = 0; i < 4; i += 1) hut(m, new_, [0.6, 14.4, 1.2 + i * 4.6, 3.6 + i * 4.6], rise(6), rise(6) + 1.7, DARK, GREY)
    const pipes = new Frame([-63, -1206], [-57.6, -1187.6])
    for (let i = 0; i < 4; i += 1) hut(m, pipes, [0.8 + i * 4.6, 4.2 + i * 4.6, -4.4, -1], rise(5), rise(5) + 2, GREY, FELT)
    for (const [x, z] of [[-139.4, -1110], [-142.2, -1121], [-75.6, -1142], [-71.8, -1131]] as const) { const w = new Frame([x, z], [x + 4.6, z - 1.3]); hut(m, w, [0, 3.4, -2.4, 0], rise(8), rise(8) + 2.3, WHITE, TILES) }
  })
}
