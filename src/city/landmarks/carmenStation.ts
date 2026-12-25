/**
 * The station of El Carmen as it is while its works go on: the new building under a white roof that
 * runs level over the tracks and climbs to a point over the street, the old one of 1862 beside it, the
 * hall that does for both meanwhile, the green footbridge, and the platforms with their canopies. Plans are off
 * OpenStreetMap, the cadastre and the aerial photograph; 11 and 13.5 m are the map's for the roof, and
 * its point, the storeys of the old building and the painted water tank are by eye. The street side
 * has been seen from the pavement; the walls over the tracks and the yards are a guess. What is still a
 * building site is left as bare ground.
 */
import { type Mason, paint, type Paint, type Point, RAIL } from './mason'
import { arched, block, coolers, deck, hut, joints, lifts, mass, pane, ribbon, shutter, trail, UNLIT, yard } from './publicKit'
import { lettering } from './romea'
import { closer, Frame, type Local, WORLD } from './santoDomingoKit'

const WHITE = paint(0xe4e4e0, 'plaster'), PALE = paint(0xc9cbca, 'plaster'), UNDER = paint(0xd6cfbf, 'plaster'), GREY = paint(0xa9acab, 'plaster'), SMOKE = paint(0x3a3d40, 'plaster'), NIGHT = paint(0x232a33, 'plaster')
const BRICK = paint(0xa98a7b, 'brick'), TRIM = paint(0xe0d9c9, 'plaster'), BASE = paint(0x9b8e7e, 'plaster'), DOOR = paint(0x5a3d28, 'wood')
const GREEN = paint(0x2f7355, 'plaster'), BALLAST = paint(0x55534f, 'plaster'), STEEL = paint(0x9aa0a4, 'plaster'), KERB = paint(0xb5ada0, 'plaster'), TRAIN = paint(0xb9c0c5, 'plaster'), LAMP = paint(0xffe7c0, 'glow')
const SKIN = { wall: BRICK, coping: TRIM, roof: paint(0xd9d8d2, 'plaster') }, PLAIN = { wall: GREY, coping: GREY, roof: paint(0x8f9290, 'plaster') }

/** The new building, from its corner on the west over the tracks; and the old one, from its corner on the east on the street. */
const f = new Frame([-153.6, 1120.1], [-60, 1130.6]), h = new Frame([-195.1, 1068.2], [-284.8, 1058.5])
const LONG = 91.8, DEEP = -48.6, TOP = 13.5, SOFFIT = 11, BAY = 10.2

export function carmenStation(m: Mason): void {
  m.flood = { colour: [0.32, 0.32, 0.33], from: [0], reach: 6 }
  roof(m)
  body(m)
  m.flood = { colour: [0.42, 0.36, 0.28], from: [0], reach: 5 }
  old(m)
  meanwhile(m)
  m.flood = UNLIT
  tracks(m)
  platforms(m)
  footbridge(m)
  fence(m)
  tank(m)
}

/** A roof with its edge and its underside. */
function plate(m: Mason, g: Frame, at: readonly [number, number, number, number], y0: number, y1: number, edge: Paint, lid: Paint): void {
  hut(m, g, at, y0, y1, edge, lid)
  const [u0, u1, d0, d1] = at
  m.at(g.at(0, 0), g.at(1, 0))
  m.quad([u0, y0, d0], [u1, y0, d0], [u1, y0, d1], [u0, y0, d1], UNDER)
}

/** Nine bays, each folded down along its middle; the first three go on to the street, where the corner of the first is lifted to a point. */
function roof(m: Mason): void {
  const LOW = TOP - 0.35
  const fold = (u0: number, u1: number, d0: number, d1: number, [left, middle, right] = [TOP, LOW, TOP]): void => {
    const mid = (u0 + u1) / 2
    f.slope(m, [[u0, TOP, d1], [mid, LOW, d1], [mid, middle!, d0], [u0, left!, d0]], WHITE)
    f.slope(m, [[mid, LOW, d1], [u1, TOP, d1], [u1, right!, d0], [mid, middle!, d0]], PALE)
  }
  // Rows of skylights that look north, two to a pair of bays.
  const teeth = (u: number, first: number, rows: number): void => {
    fold(u, u + BAY, DEEP, first)
    fold(u + BAY, u + 2 * BAY, DEEP, first)
    for (let k = 0; k < rows; k += 1) {
      const d = first + 6.1 * k
      f.slope(m, [[u, TOP, d + 6.1], [u + 2 * BAY, TOP, d + 6.1], [u + 2 * BAY, TOP + 0.95, d + 0.9], [u, TOP + 0.95, d + 0.9]], WHITE)
      f.slope(m, [[u, TOP + 0.04, d], [u + 2 * BAY, TOP + 0.04, d], [u + 2 * BAY, TOP + 0.04, d + 0.9], [u, TOP + 0.04, d + 0.9]], SMOKE)
      const l = f.stand(m, 'back', u, u + 2 * BAY, d + 0.9, d + 1.2)
      m.panel(0, l, TOP, TOP + 0.95, 0, NIGHT)
      m.panel(l / 2 - 0.25, l / 2 + 0.25, TOP, TOP + 0.95, 0.03, WHITE)
      f.stand(m, 'left', u, u + 2 * BAY, d + 0.9, d + 6.1)
      m.quad([0, TOP, 0], [5.2, TOP, 0], [0, TOP + 0.95, 0], [0, TOP + 0.95, 0], WHITE)
      f.stand(m, 'right', u, u + 2 * BAY, d + 0.9, d + 6.1)
      m.quad([0, TOP, 0], [5.2, TOP, 0], [5.2, TOP + 0.95, 0], [5.2, TOP + 0.95, 0], WHITE)
    }
    if (first + 6.1 * rows < -3) for (const s of [0, 1]) fold(u + s * BAY, u + (s + 1) * BAY, first + 6.1 * rows, 0)
    else deck(m, f, [u, u + 2 * BAY, first + 6.1 * rows, 0], TOP, WHITE, 0.85)
  }
  const half = BAY / 2, north = -62
  f.slope(m, [[0, TOP, 0], [half, LOW, 0], [half, LOW, -52.4], [0, TOP, -42.7]], WHITE)
  f.slope(m, [[half, LOW, 0], [BAY, TOP, 0], [BAY, TOP, DEEP], [half, LOW, DEEP]], PALE)
  f.slope(m, [[half, LOW, DEEP], [BAY, TOP, DEEP], [BAY, 14.4, north], [half, LOW, -52.4]], PALE)
  f.slope(m, [[-11.3, 18, north], [0, TOP, -42.7], [half, LOW, -52.4], [BAY, 14.4, north]], WHITE)
  fold(BAY, 2 * BAY, DEEP, 0)
  fold(BAY, 2 * BAY, north, DEEP, [14.4, 13.9, 14])
  fold(2 * BAY, 3 * BAY, DEEP, 0)
  f.slope(m, [[2 * BAY, TOP, DEEP], [29.2, TOP, DEEP], [20.9, 14, north], [2 * BAY, 14, north]], WHITE)
  teeth(3 * BAY, -41.2, 5)
  for (const [d0, d1] of [[DEEP, -39.8], [-7.3, 0]] as const) deck(m, f, [51, 60.6, d0, d1], TOP, WHITE, 0.85)
  fold(60.6, 7 * BAY, DEEP, 0)
  teeth(7 * BAY, -41.3, 6)
  const edge = (a: Point, b: Point, low = [SOFFIT, SOFFIT], high = [TOP, TOP]): void => {
    const l = m.at(f.at(...a), f.at(...b))
    m.quad([0, low[0]!, 0], [l, low[1]!, 0], [l, high[1]!, 0], [0, high[0]!, 0], WHITE)
    if (high[0] !== high[1]) return
    joints(m, 0, l, SOFFIT, TOP, 5.1, [], PALE)
    m.back(0, l, LOW, TOP, -0.05, WHITE)
  }
  edge([0, 0], [LONG, 0])
  edge([LONG, 0], [LONG, DEEP])
  edge([LONG, DEEP], [29.2, DEEP])
  edge([29.2, DEEP], [20.9, north], [SOFFIT, 11.6], [TOP, 14])
  edge([20.9, north], [BAY, north], [11.6, 12.2], [14, 14.4])
  edge([BAY, north], [-11.3, north], [12.2, 16.9], [14.4, 18])
  edge([-11.3, north], [0, -42.7], [16.9, SOFFIT], [18, TOP])
  edge([0, -42.7], [0, 0])
  m.at(f.at(0, 0), f.at(1, 0))
  const under = (...ring: readonly [Local, Local, Local, Local]): void => m.quad(...ring, UNDER)
  under([0, SOFFIT, DEEP], [LONG, SOFFIT, DEEP], [LONG, SOFFIT, 0], [0, SOFFIT, 0])
  under([-11.3, 16.9, north], [BAY, 12.2, north], [BAY, SOFFIT, DEEP], [0, SOFFIT, -42.7])
  under([BAY, 12.2, north], [20.9, 11.6, -62], [29.2, SOFFIT, DEEP], [BAY, SOFFIT, DEEP])
  for (const [u, d, top] of [[-3.5, -57.5, 14.3], [6.5, -57.5, 12.8], [16.5, -57.5, 11.9], [1.2, -47.5, 11.5], [27.5, -48, 11.3]] as const) m.turned(u, d, 0, [[0.42, 0], [0.42, top]], WHITE, 10)
  closer(m, 1, () => { for (let u = 3; u < 27; u += 4) for (const d of [-55, -50]) m.quad([u, SOFFIT - 0.02 + (d < -52 ? 0.55 : 0.1), d - 0.2], [u + 1.4, SOFFIT - 0.02 + (d < -52 ? 0.55 : 0.1), d - 0.2], [u + 1.4, SOFFIT - 0.02 + (d < -52 ? 0.5 : 0.05), d + 0.2], [u, SOFFIT - 0.02 + (d < -52 ? 0.5 : 0.05), d + 0.2], LAMP) })
}

/** White boxes that stop short of the roof, with a dark gap in between. */
function body(m: Mason): void {
  const ring: readonly Point[] = [[1.5, -1.2], [90.6, -1.2], [90.6, -46.8], [29, -46.8], [29, -44.4], [1.5, -44.4]]
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length]!, l = m.at(f.at(...a), f.at(...b))
    lifts(m, 0, l, 0, 10.2, WHITE)
    m.panel(0, l, 10.2, SOFFIT + 0.3, 0, SMOKE)
    joints(m, 0, l, 0, 10.2, 3.4, [3.4, 6.8], PALE)
    if (i === 0) ribbon(m, 6, l - 6, 0.3, 4, { bay: 3.4, blank: WHITE, every: 6, one: 3, sheet: NIGHT })
    if (i === 2) { ribbon(m, 20, 44, 0.3, 6.6, { bay: 2, blank: STEEL, every: 0, one: 6, sheet: NIGHT }); shutter(m, 6, 10, 0, 3.4) }
    if (i === 4) {
      // The way in, and over it the clock, that is nothing but its strokes, and the name.
      for (let u = 3; u < 15; u += 2) pane(m, u + 1, 1.9, { y0: 0.1, y1: 3.3 }, 0.05, 0.8)
      lettering(m, 'MURCIA DEL CARMEN', 19.4, 7, 0.95, 0.12, SMOKE, 0.8, true)
      closer(m, 1, () => { for (let k = 0; k < 12; k += 1) { const c = Math.cos((k * Math.PI) / 6), s = Math.sin((k * Math.PI) / 6), t = 0.07, [r0, r1] = [0.95, 1.25]; m.quad([4 + c * r0 + s * t, 7.4 + s * r0 - c * t, 0.06], [4 + c * r1 + s * t, 7.4 + s * r1 - c * t, 0.06], [4 + c * r1 - s * t, 7.4 + s * r1 + c * t, 0.06], [4 + c * r0 - s * t, 7.4 + s * r0 + c * t, 0.06], SMOKE) } })
    }
  })
  // The long yard that brings daylight down to the trains.
  yard(m, f, [51, 60.6, -39.8, -7.3], (l) => { m.panel(0, l, 0, TOP, 0, NIGHT); ribbon(m, 0.6, l - 0.6, 6.6, 10.6, { bay: 2.4, blank: PALE, every: 0, one: 3, sheet: SMOKE }) })
  deck(m, f, [51, 60.6, -39.8, -7.3], 0.2, SMOKE, 0.7)
}

/** Two storeys between two long wings of one: salmon brick, pale trim and a round head to every opening. */
function old(m: Mason): void {
  const cornices = (l: number, y: number): void => { m.panel(0, l, 0, 0.8, 0.05, BASE); m.box(0, l, y - 0.6, y - 0.15, 0, 0.3, TRIM); closer(m, 1, () => m.box(0, l, y - 0.95, y - 0.85, 0, 0.1, TRIM)) }
  for (const [u0, u1] of [[0, 28.2], [61.7, 90.2]] as const) mass(m, h, block(u0, u1, -9.7, 0), (i) => (i === (u0 ? 3 : 1) ? 99 : 0), 5.6, SKIN, (l, i) => {
    cornices(l, 5.6)
    if (i % 2) return
    for (let k = 0; k < 8; k += 1) { const u = ((k + 0.5) * l) / 8; if (i || k % 3 !== 1) arched(m, u, 1.5, 1, 4.1, 5, TRIM); else { m.panel(u - 0.8, u + 0.8, 0, 3.4, 0.08, DOOR); arched(m, u, 1.6, 3.3, 4.3, 3, TRIM) } }
  }, 0.9)
  mass(m, h, block(28.2, 61.7, -9.7, 0), (i) => (i % 2 ? 5.6 : 0), 11.2, SKIN, (l, i) => {
    cornices(l, 11.2)
    if (i % 2) { for (const u of [2.8, 6.9]) arched(m, u, 1.2, 7.1, 9.6, 5, TRIM); return }
    m.box(0, l, 5.7, 6.1, 0, 0.25, TRIM)
    const pier = [0.3, 12.1, 21.4, l - 0.3]
    for (const u of pier) m.box(Math.max(0, u - 0.35), Math.min(l, u + 0.35), 0.8, 10.6, 0, 0.18, BRICK)
    pier.slice(1).forEach((to, part) => {
      const from = pier[part]!, n = part === 1 ? 3 : 4
      for (let k = 0; k < n; k += 1) {
        const u = from + ((k + 0.5) * (to - from)) / n
        arched(m, u, 1.3, 6.95, 9.6, 5, TRIM)
        closer(m, 1, () => m.box(u - 0.95, u + 0.95, 6.6, 6.8, 0, 0.45, TRIM))
        if (part === 1) { m.panel(u - 0.95, u + 0.95, 0, 3.6, 0.08, DOOR); arched(m, u, 1.9, 3.4, 4.8, 1, TRIM) } else arched(m, u, 1.3, 1, 4.4, 5, TRIM)
      }
    })
    if (i) return
    // What crowns it: a clock between two scrolls.
    const c = l / 2
    m.block(c - 2, c + 2, 12.1, 14.2, -0.6, 0.12, TRIM)
    m.block(c - 2.3, c + 2.3, 14.2, 14.5, -0.7, 0.3, TRIM)
    for (const s of [-1, 1] as const) { const a: Local = [c + s * 2, 12.1, 0.1], b: Local = [c + s * 4.2, 12.1, 0.1], t: Local = [c + s * 2, 13.8, 0.1]; m.quad(...(s > 0 ? [a, b, t, t] as const : [b, a, t, t] as const), TRIM); m.quad(...(s > 0 ? [[b[0], b[1], 0], [a[0], a[1], 0], [t[0], t[1], 0], [t[0], t[1], 0]] as const : [[a[0], a[1], 0], [b[0], b[1], 0], [t[0], t[1], 0], [t[0], t[1], 0]] as const), TRIM) }
    m.disc(c, 13.15, 0.8, 0.16, SMOKE, 0.5, 16)
    m.disc(c, 13.15, 0.66, 0.2, LAMP, 0.5, 16)
    for (const u of [0.4, l - 0.4]) m.turned(u, -0.2, 12.5, [[0.16, 0], [0.42, 0.35], [0.42, 0.65], [0, 1]], TRIM, 8)
  }, 0.9)
}

/** The hall that serves while the new one is finished, with its ten rooflights. */
function meanwhile(m: Mason): void {
  mass(m, h, [[-9, 12.5], [7.1, 12.5], [7.1, 0], [0, 0], [0, -9.7], [-13, -9.7], [-13, -14.9], [-25, -14.9], [-24.5, 8.8], [-9, 8.8]], (i) => (i === 2 || i === 3 ? 99 : 0), 4.3, PLAIN, (l, i) => {
    joints(m, 0, l, 0, 4.7, 2.4, [], PALE)
    if (i) return
    m.panel(0, l, 0, 4.72, 0.02, WHITE)
    ribbon(m, 1, 5, 0.9, 2.9, { bay: 1.8, blank: STEEL, every: 0, one: 2 })
    m.panel(6, 14, 0, 3.1, 0.05, NIGHT)
    for (let u = 7; u < 14; u += 2) pane(m, u, 1.8, { y0: 0.1, y1: 2.9 }, 0.08, 0.85)
    lettering(m, 'MURCIA DEL CARMEN', 9.6, 3.45, 0.62, 0.1, SMOKE, 0.8, true)
  }, 0.4)
  for (const [u, d] of [[2, 3.8], [-4.9, 2], [-10.5, 4], [-17.4, 2.3], [-4.7, -4.4], [-11.1, -2.8], [-17.4, -3.2], [-5.7, -7.3], [-17.9, -9.7], [-11.9, -6.2]] as const) hut(m, h, [u - 1.6, u + 1.6, d - 0.7, d + 0.7], 4.3, 4.9, PALE, WHITE)
  coolers(m, h, [[-21, 8, 2.2], [-21, 5.5, 2.2]], 4.3)
}

/** Ballast and rails, out to where they go under the city to the east and as far as they were taken up to the west. */
const MAIN: readonly Point[] = [[-300, 1097.2], [-251, 1109], [-212.5, 1118], [-176.3, 1122.8], [-74.5, 1134], [12, 1144.2], [54, 1149.4], [121, 1154.2], [158, 1156.6], [219, 1157.8], [341, 1157.6], [394, 1159], [461, 1164.1]]
const SIDINGS: readonly (readonly Point[])[] = [
  [[-176.1, 1120.8], [-74.3, 1131.9], [8.3, 1141.8], [54.2, 1149.1]], [[-176.5, 1124.5], [-74.8, 1135.6], [54.2, 1149.1], [121, 1154.2]],
  [[-150.5, 1141.4], [-21.9, 1155.8], [52.8, 1157.9], [121, 1154.2]], [[-151.1, 1148.5], [-51.5, 1160], [-24, 1161.7], [26.2, 1160.8], [52.8, 1157.9]], [[-151.8, 1157.8], [-79, 1165.8], [-41.6, 1168], [26.2, 1160.8]],
]
/** How level what is on the ground says it is: the trains and the people have trodden most of the snow off it. */
const BARE = 0.43, TRODDEN = 0.53
function tracks(m: Mason): void {
  trail(m, MAIN.slice(0, 7), -3.7, 3.7, 0.12, BALLAST, BARE)
  trail(m, MAIN.slice(6), -2.6, 2.6, 0.12, BALLAST, BARE)
  m.slab([[-151.5, 1138], [-18, 1153], [54, 1151.5], [121, 1152.5], [121, 1156.5], [26, 1163.8], [-41, 1171], [-79, 1170.4], [-152, 1162.3]], 0.1, BALLAST, BARE)
  closer(m, 1, () => { for (const line of [...SIDINGS, MAIN.slice(0, 4), MAIN.slice(7)]) for (const s of [-0.83, 0.83]) trail(m, line, s - 0.07, s + 0.07, 0.27, STEEL, 0.3) })
}

function platforms(m: Mason): void {
  for (const [u0, u1, d0, d1] of [[-6, 168, 9, 16.4], [-6, 1.5, 16.4, 30.5], [-6, 115, 30.5, 34.7]] as const) { f.block(m, u0, u1, d0, d1, 0, 0.6, KERB); deck(m, f, [u0, u1, d0, d1], 0.6, KERB, TRODDEN) }
  // One roof over the way from the bridge and both platforms.
  for (const at of [[-21.6, -6, 14, 20], [-6, 1.5, 14, 34.6], [1.5, 110, 9.9, 16], [1.5, 95.5, 30.5, 34.6]] as const) plate(m, f, at, 4.7, 5.1, STEEL, PALE)
  closer(m, 1, () => {
    m.at(f.at(0, 0), f.at(1, 0))
    for (let u = 6; u < 110; u += 8) for (const d of [13, 32.5]) if (d < 20 || u < 95) { m.box(u - 0.14, u + 0.14, 0.6, 4.7, d - 0.14, d + 0.14, GREEN); m.quad([u + 3, 4.68, d - 0.12], [u + 5, 4.68, d - 0.12], [u + 5, 4.68, d + 0.12], [u + 3, 4.68, d + 0.12], LAMP) }
  })
  for (const [at, y] of [[[25.8, 31.6, 20.6, 25.4], 3.1], [[46, 61.6, 21.2, 25.6], 0.7], [[73.3, 80.2, 21.4, 26], 3.1]] as const) hut(m, f, at, 0, y, TRIM, PALE)
  // Two trains asleep, one on each side of the south platform.
  for (const [u0, cars, each, d] of [[18.4, 3, 23.1, 28.1], [13.6, 5, 14, 37]] as const) for (let k = 0; k < cars; k += 1) {
    const a = u0 + k * each + 0.25, b = a + each - 0.5
    hut(m, f, [a, b, d - 1.45, d + 1.45], 1, 3.9, TRAIN, STEEL)
    hut(m, f, [a + 0.4, b - 0.4, d - 1.1, d + 1.1], 3.9, 4.2, STEEL, STEEL)
    f.block(m, a + 0.3, b - 0.3, d - 1.2, d + 1.2, 0.12, 1, SMOKE)
    for (const side of ['front', 'back'] as const) { const l = f.stand(m, side, a, b, d - 1.45, d + 1.45); m.panel(0.6, l - 0.6, 2.2, 3.15, 0.03, NIGHT); closer(m, 1, () => { for (const u of [l * 0.22, l * 0.78]) m.panel(u - 0.7, u + 0.7, 1.05, 3.3, 0.05, STEEL) }) }
    if (!k || k === cars - 1) { const l = f.stand(m, k ? 'right' : 'left', a, b, d - 1.45, d + 1.45); m.panel(0.3, l - 0.3, 2.2, 3.4, 0.04, NIGHT) }
  }
}

/** From the street to the platforms over the tracks: a white roof on a green truss, with a lift at each landing. */
function footbridge(m: Mason): void {
  const spans: readonly (readonly [Point, Point, number])[] = [[[-166.7, 1059.2], [-172.2, 1111], 5], [[-172.2, 1111], [-173.8, 1136], 5], [[-175.5, 1112.6], [-152.4, 1115.2], 3]]
  spans.forEach(([a, b, w], i) => {
    // The one to the building runs a little lower under the main roof.
    const g = new Frame(a, b), n = Math.round(g.length / 3.2), y = i > 1 ? 0.25 : 0, at = [0, g.length, -w / 2, w / 2] as const
    plate(m, g, at, 6, 6.7, GREEN, GREY)
    plate(m, g, [-0.3, g.length + 0.3, -w / 2 - 0.35, w / 2 + 0.35], 10 - y, 10.5 - y, WHITE, WHITE)
    for (const side of ['front', 'back'] as const) {
      const l = g.stand(m, side, ...at)
      m.panel(0, l, 9.3, 10 - y, 0, GREEN)
      m.back(0, l, 9.3, 10 - y, -0.1, GREEN)
      closer(m, 1, () => {
        for (let k = 0; k < n; k += 1) {
          const u0 = (k * l) / n, u1 = ((k + 1) * l) / n, [p, q] = k % 2 ? [u1, u0] : [u0, u1], t = p < q ? 0.16 : -0.16
          m.box(u0, u0 + 0.16, 6.7, 9.3, -0.1, 0, GREEN)
          m.quad([Math.min(p, p + t), 6.7, 0], [Math.max(p, p + t), 6.7, 0], [Math.max(q, q - t), 9.3, 0], [Math.min(q, q - t), 9.3, 0], GREEN)
        }
        m.panel(0, l, 6.7, 7.8, 0.02, RAIL)
      })
    }
  })
  for (const [x, z, r] of [[-170.5, 1063, 2], [-176, 1112, 1.6], [-175.8, 1135, 1.8]] as const) {
    const g = new Frame([x, z], [x + 0.9937, z + 0.1115])
    hut(m, g, [-r, r, -r, r], 0, 11.2, STEEL, WHITE)
    for (const side of ['front', 'right', 'back', 'left'] as const) { const l = g.stand(m, side, -r, r, -r, r); m.panel(0.35, l - 0.35, 0.2, 10.4, 0.03, NIGHT); m.box(0, l, 6, 6.4, 0, 0.1, GREEN) }
  }
  for (const [x, z] of [[-167.3, 1064.5], [-168.9, 1080], [-170.5, 1095], [-172.4, 1114], [-173.1, 1127.5], [-155, 1114.9], [-160, 1134.4]] as const) WORLD.block(m, x - 0.3, x + 0.3, z - 0.3, z + 0.3, 0, 6, GREEN)
  // The flights down to the street and to the platforms, under a roof that goes down with them.
  for (const [a, b] of [[[-170.6, 1060], [-186.2, 1058.2]], [[-172, 1132.7], [-155.5, 1134.6]]] as const) {
    const l = m.at(a, b), both = (d: number, y0: number, y1: number, p: Paint): void => { m.quad([0, 6.6 + y0, d], [l, 0.6 + y0, d], [l, 0.6 + y1, d], [0, 6.6 + y1, d], p); m.quad([l, 0.6 + y0, d - 0.08], [0, 6.6 + y0, d - 0.08], [0, 6.6 + y1, d - 0.08], [l, 0.6 + y1, d - 0.08], p) }
    for (const [y, w, p] of [[0, 1.5, GREY], [3.6, 1.8, WHITE]] as const) {
      m.quad([0, 6.6 + y, w], [l, 0.6 + y, w], [l, 0.6 + y, -w], [0, 6.6 + y, -w], p)
      m.quad([0, 6.5 + y, -w], [l, 0.5 + y, -w], [l, 0.5 + y, w], [0, 6.5 + y, w], UNDER)
    }
    for (const d of [-1.5, 1.5]) { both(d, -0.4, 1.1, GREEN); both(d * 1.2, 3.3, 3.7, WHITE) }
    m.box(l - 0.2, l, 0, 4.1, -1.8, -1.6, GREEN)
    m.box(l - 0.2, l, 0, 4.1, 1.6, 1.8, GREEN)
  }
}

/** Along the mulberries of Calle Industria: brick piers on a low wall, and black iron between them. */
function fence(m: Mason): void {
  const g = new Frame([-46, 1061.2], [-191, 1044.6]), n = 32, step = g.length / n
  for (let i = 0; i < n; i += 1) {
    if (i === 13) continue
    const a = i * step
    g.stand(m, 'front', a, a + step, -0.2, 0.2)
    m.block(0.3, step - 0.3, 0, 0.6, -0.35, 0, BRICK)
    m.block(-0.3, 0.3, 0, 2.4, -0.5, 0.1, BRICK)
    closer(m, 1, () => { m.block(-0.38, 0.38, 2.4, 2.55, -0.58, 0.18, TRIM); m.panel(0.3, step - 0.3, 0.6, 2.2, -0.15, RAIL) })
  }
}

/** The tank that watered the engines, on its iron legs, painted all over in bright colours. */
function tank(m: Mason): void {
  const [x, z] = [-202.6, 1048], hues = [0x2b6fb0, 0xe0b52c, 0x3c9a57, 0xc8432f].map((c) => paint(c, 'plaster'))
  hut(m, WORLD, [x - 1.5, x + 1.5, z - 1.5, z + 1.5], 0, 0.5, SMOKE, SMOKE)
  m.at([x, z], [x + 1, z])
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) m.block(a * 1.05 - 0.12, a * 1.05 + 0.12, 0.5, 4, b * 1.05 - 0.12, b * 1.05 + 0.12, hues[a + b ? 0 : 2]!)
  hues.forEach((p, k) => m.turned(0, 0, 4 + k * 0.85, [[1.65, 0], [1.65, 0.85]], p, 12))
  m.turned(0, 0, 7.4, [[1.75, 0], [0, 0.5]], hues[0]!, 12)
  m.turned(0, 0, 3.95, [[0, 0], [1.65, 0.05]], SMOKE, 12)
}
