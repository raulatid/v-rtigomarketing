/**
 * Two of the fronts that look at the river along the Paseo del Teniente
 * Flomesta: the old Delegación de Hacienda, brick over a floor of coursed stone,
 * and La Convalecencia of 1915, with its battlements. The plans are the
 * cadastre's; bays, storeys and colours, from looking at them. Neither carries
 * the lettering of its cornice.
 */
import { EUROPE, flag, REGION, SPAIN } from './civic2'
import { facade, type Skin } from './facade'
import { type Flood, GLASS, type Mason, type Opening, paint, type Paint, type Point, RAIL } from './mason'
import { clump } from './glorieta'
import { closer, Frame } from './santoDomingoKit'
import { seminary } from './seminary'
import { sweep } from './squares'

const lamps = (r: number, g: number, b: number, from: readonly number[], reach: number): Flood => ({ colour: [r, g, b], from, reach })
const VOID = paint(0x14110e, 'plaster')

/** What the lamps of the street leave over a roof. */
const ABOVE = lamps(0.1, 0.085, 0.06, [0], 40)

export function flomesta(m: Mason): void {
  hacienda(m)
  convalecencia(m)
  // Next door, and seen with them: one mesh for the whole promenade.
  seminary(m)
  fame(m)
}

/** A level roof of four corners, that keeps its snow as white as any other. */
const flat = (m: Mason, F: Frame, u0: number, u1: number, d0: number, d1: number, y: number, p: Paint): void => F.slope(m, [[u0, y, d1], [u1, y, d1], [u1, y, d0], [u0, y, d0]], p)

// --- Hacienda -----------------------------------------------------------------------------------------
const COURSED = paint(0xc4aa7c, 'ashlar'), STONE = paint(0xcbb286, 'plaster'), RED = paint(0xa2745e, 'brick'), WHITE_SASH = paint(0xd9d6cc, 'lacquer'), ROOF = paint(0xb5b0a6, 'plaster'), STEEL = paint(0x79858c, 'metal')
// The middle ends where the Catastro parts the building, 35.2 m from its corner, and as far from the other one.
const H = { long: 51.79, deep: 37.35, in: 16.56, out: 35.23, first: 5, second: 9.4, order: 13.3, eaves: 17.1, top: 17.9, back: 20.4 } as const
const HOUSE = new Frame([11.3, 172.5], [58.6, 193.6])

const SKIN: Skin = {
  wall: RED, trim: STONE, joinery: WHITE_SASH, bay: 3.31, frame: 0.24, bands: true, cornice: { h: 0.75, out: 0.72, dentils: false }, base: { h: 0.95, paint: COURSED }, flood: lamps(0.42, 0.33, 0.21, [0, H.order], 8),
  storeys: [
    { y: 0, h: H.first, sill: 1.55, head: 3.95, w: 1.32, wall: COURSED },
    { y: H.first, h: H.second - H.first, sill: 0.95, head: 3.35, w: 1.26, hood: 'flat' },
    { y: H.second, h: H.order - H.second, sill: 0.95, head: 2.75, w: 1.2 },
  ],
}

/** On the lanes, where the houses stand a few metres away. */
const PLAIN: Skin = { ...SKIN, frame: 0, base: undefined, storeys: SKIN.storeys.map((s) => ({ ...s, hood: undefined })) }

function hacienda(m: Mason): void {
  const F = HOUSE
  m.flood = SKIN.flood
  facade(m, F.at(0, 0), F.at(H.long, 0), SKIN, [H.in, H.out])
  attic(m, 0, H.in)
  attic(m, H.out, H.long)
  grilles(m, 0, H.in)
  grilles(m, H.out, H.long)
  entrance(m, F)
  // The sides and the back: the same storeys, with less to show.
  for (const side of ['right', 'left', 'back'] as const) {
    const l = F.stand(m, side, 0, H.long, -H.deep, 0), a = side === 'right' ? F.at(H.long, 0) : side === 'left' ? F.at(0, -H.deep) : F.at(H.long, -H.deep), b = side === 'right' ? F.at(H.long, -H.deep) : side === 'left' ? F.at(0, 0) : F.at(0, -H.deep)
    facade(m, a, b, side === 'right' ? { ...SKIN, bay: 3.4 } : { ...PLAIN, bay: side === 'back' ? 4.1 : 3.4 })
    attic(m, 0, l, 0, side !== 'right')
  }
  // A flat roof within its parapet, the floor that was raised behind, and the long skylight between.
  m.flood = ABOVE
  flat(m, F, 0, H.long, -H.deep, 0, H.eaves, ROOF)
  F.stand(m, 'front', 0, H.long, -H.deep, 0)
  for (const [side, u0, u1, d0, d1] of [['back', 0, H.long, -0.35, 0], ['front', 0, H.long, -H.deep, -H.deep + 0.35], ['right', 0, 0.35, -H.deep, 0], ['left', H.long - 0.35, H.long, -H.deep, 0]] as const) { const l = F.stand(m, side, u0, u1, d0, d1); m.panel(0, l, H.eaves, H.top, 0, STONE) }
  flat(m, F, 0, H.long, -0.35, 0, H.top, STONE)
  for (const [u0, u1, d0, d1] of [[1.5, 42.5, -H.deep + 1.2, -25.5], [1.5, 11.5, -25.5, -12.5], [38.6, 42.5, -25.5, -12.5]] as const) {
    flat(m, F, u0, u1, d0, d1, H.back, ROOF)
    for (const side of d1 > -20 ? ['front', 'left', 'right'] as const : ['front', 'right', 'back', 'left'] as const) {
      const l = F.stand(m, side, u0, u1, d0, d1), n = Math.max(1, Math.round(l / 3)), openings = Array.from({ length: n }, (_, i): Opening => ({ u: ((i + 0.5) * l) / n, y0: H.eaves + 0.95, y1: H.eaves + 2.35, w: 1.35, depth: 0.2, joinery: WHITE_SASH }))
      m.wall(0, l, H.eaves, H.back, 0, STONE, openings)
      m.box(-0.1, l + 0.1, H.back - 0.12, H.back + 0.12, 0, 0.12, STONE)
    }
  }
  const y = H.eaves + 0.5
  F.block(m, 14, 36, -23.6, -17.2, H.eaves, y, STEEL)
  for (const [d, s] of [[-17.2, 1], [-23.6, -1]] as const) F.slope(m, [[14, y, d], [36, y, d], [36, y + 1.5, d - s * 3.2], [14, y + 1.5, d - s * 3.2]], paint(0x5b7488, 'metal'), 0.5, 0.45)
  closer(m, 1, () => { for (let u = 14; u <= 36; u += 1.1) for (const [d, s] of [[-17.2, 1], [-23.6, -1]] as const) F.slope(m, [[u - 0.04, y + 0.05, d], [u + 0.04, y + 0.05, d], [u + 0.04, y + 1.56, d - s * 3.2], [u - 0.04, y + 1.56, d - s * 3.2]], STEEL, 0.5, 0.45) })
  for (const [u, d] of [[45.6, -9], [47.5, -22], [6, -7]] as const) { F.block(m, u - 1.3, u + 1.3, d - 1, d + 1, H.eaves, H.eaves + 1.5, STEEL); flat(m, F, u - 1.3, u + 1.3, d - 1, d + 1, H.eaves + 1.5, STEEL) }
}

/** The last floor, over the cornice: brick again, windows two by two and a slab of stone between each two pairs. */
function attic(m: Mason, from: number, to: number, d = 0, plain = false): void {
  const n = Math.max(1, Math.round((to - from) / 3.31)), step = (to - from) / n, y = H.order + 0.62, openings: Opening[] = []
  for (let i = 0; i < n; i += 1) for (const s of [-0.58, 0.58]) openings.push({ u: from + (i + 0.5) * step + s, y0: y + 0.75, y1: y + 2.05, w: 0.92, depth: 0.25, joinery: WHITE_SASH })
  m.wall(from, to, H.order, H.eaves - 0.2, d, RED, openings)
  if (!plain) for (let i = 0; i < n; i += 1) {
    const u = from + (i + 0.5) * step
    m.box(u - 1.22, u + 1.22, y + 0.55, y + 0.75, d, d + 0.12, STONE)
    m.box(u - 1.22, u + 1.22, y + 2.05, y + 2.25, d, d + 0.1, STONE)
    closer(m, 1, () => {
      for (const s of [-1.13, 0, 1.13]) m.box(u + s - 0.1, u + s + 0.1, y + 0.75, y + 2.05, d, d + 0.1, STONE)
      if (i + 1 < n) { m.box(u + step / 2 - 0.26, u + step / 2 + 0.26, y + 0.8, y + 2, d, d + 0.06, STONE); m.relief(u + step / 2, y + 1.4, 0.4, 0.9, d + 0.06, STONE, 6) }
    })
  }
  m.cornice(from, to, H.eaves - 0.35, 0.55, 0.62, STONE, d)
  m.box(from, to, H.eaves + 0.15, H.top, d - 0.2, d + 0.05, STONE)
}
/** Iron before the windows of the ground floor. */
function grilles(m: Mason, from: number, to: number): void {
  const n = Math.floor((to - from) / SKIN.bay + 0.5), step = (to - from) / n
  HOUSE.stand(m, 'front', 0, H.long, -1, 0)
  closer(m, 2, () => { for (let i = 0; i < n; i += 1) { const u = from + (i + 0.5) * step; m.railing(u - 0.7, u + 0.7, 1.5, 2.5, 0, 0.16); m.box(u - 0.35, u + 0.35, 3.95, 4.5, 0, 0.16, STONE); m.box(u - 0.3, u + 0.3, H.first + 3.35, H.first + 3.7, 0.05, 0.17, STONE) } })
}

/** Under a roof no snow lies: the shader asks the normal. */
const DRY = [0, 0.32, 0.95] as const
function entrance(m: Mason, F: Frame): void {
  const d = 0.5, floor = 0.45, head = 4.35, deep = -2.6, posts = [17.16, 22.98, 28.81, 34.63], half = 0.55, windows = [20.07, 25.9, 31.72]
  F.stand(m, 'front', 0, H.long, -1, 0)
  // Under it the lamps of the porch, that light it whole.
  m.flood = lamps(0.95, 0.72, 0.42, [0], 7)
  m.panel(H.in, H.out, floor, head, deep, COURSED)
  m.quad([H.in, floor, d], [H.out, floor, d], [H.out, floor, deep], [H.in, floor, deep], STONE, 0.5, 0.8, [DRY, DRY, DRY, DRY])
  m.quad([H.in, head, deep], [H.out, head, deep], [H.out, head, d], [H.in, head, d], STONE)
  m.quad([H.in, floor, d], [H.in, floor, deep], [H.in, head, deep], [H.in, head, d], COURSED)
  m.quad([H.out, floor, deep], [H.out, floor, d], [H.out, head, d], [H.out, head, deep], COURSED)
  for (const [u, w] of [[20.07, 2.4], [25.9, 2.9], [31.72, 2.4]] as const) {
    m.box(u - w / 2 - 0.2, u + w / 2 + 0.2, floor, 3.75, deep, deep + 0.12, STONE)
    m.glaze({ u, y0: floor, y1: 3.5, w }, () => m.panel(u - w / 2, u + w / 2, floor, 3.5, deep + 0.14, GLASS, 0.8))
    closer(m, 1, () => { for (let k = 0, bars = Math.round(w / 0.85); k <= bars; k += 1) { const x = u - w / 2 + (k * w) / bars; m.box(x - 0.05, x + 0.05, floor, 3.5, deep + 0.14, deep + 0.22, VOID) } m.box(u - w / 2, u + w / 2, 2.7, 2.8, deep + 0.14, deep + 0.22, VOID) })
  }
  for (let k = 0; k < 3; k += 1) m.box(H.in + 0.3, H.out - 0.3, 0, floor - k * 0.15, d + k * 0.34, d + (k + 1) * 0.34, STONE)
  m.flood = SKIN.flood
  for (const u of posts) { m.box(u - half, u + half, 0, head, d - 1.1, d + 0.12, COURSED); m.box(u - half - 0.08, u + half + 0.08, 0, 0.7, d - 1.1, d + 0.2, COURSED) }
  m.panel(H.in, H.out, head, H.first, d, COURSED)
  m.quad([H.in, 0, 0], [H.in, 0, d], [H.in, H.top, d], [H.in, H.top, 0], RED)
  m.quad([H.out, 0, d], [H.out, 0, 0], [H.out, H.top, 0], [H.out, H.top, d], RED)
  // The floor over it opens to one balcony from end to end.
  m.mould(H.in - 0.35, H.out + 0.35, H.first - 0.3, [[0.9, 0], [1.15, 0.12], [1.25, 0.2], [1.25, 0.4], [0, 0.4]], STONE, d)
  m.railing(H.in - 0.25, H.out + 0.25, H.first + 0.1, 1, d, d + 1.18)
  closer(m, 1, () => { for (const u of [H.in - 0.2, ...posts, H.out + 0.2]) m.box(u - 0.14, u + 0.14, H.first + 0.1, H.first + 1.15, d + 1.02, d + 1.22, STONE) })
  const tall = windows.map((u): Opening => ({ u, y0: H.first + 0.12, y1: H.first + 3.1, w: 1.4, joinery: WHITE_SASH })), low = windows.map((u): Opening => ({ u, y0: H.second + 0.95, y1: H.second + 2.75, w: 1.3, joinery: WHITE_SASH }))
  m.wall(H.in, H.out, H.first, H.second, d, RED, tall)
  m.wall(H.in, H.out, H.second, H.order, d, RED, low)
  for (const o of tall) {
    m.surround(o, 0.2, d, 0.1, STONE, false)
    m.cornice(o.u - 1.1, o.u + 1.1, o.y1 + 0.24, 0.22, 0.24, STONE, d)
    // Broken in the middle, to let a shell through.
    closer(m, 1, () => {
      const y = o.y1 + 0.46, out = d + 0.2
      m.quad([o.u - 1.06, y, out], [o.u - 0.3, y, out], [o.u - 0.3, y + 0.46, out], [o.u - 1.06, y + 0.12, out], STONE)
      m.quad([o.u + 0.3, y, out], [o.u + 1.06, y, out], [o.u + 1.06, y + 0.12, out], [o.u + 0.3, y + 0.46, out], STONE)
      m.palmette(o.u, o.y1 + 0.46, 0.5, d + 0.08, STONE, 5)
    })
  }
  for (const o of low) m.surround(o, 0.2, d, 0.1, STONE)
  for (const u of posts) m.box(u - 0.36, u + 0.36, H.first + 0.1, H.order, d, d + 0.14, STONE)
  m.cornice(H.in - 0.72, H.out + 0.72, H.order - 0.15, 0.75, 0.72, STONE, d)
  // Its two ends go back to the wings.
  for (const [u0, u1] of [[H.in - 0.72, H.in], [H.out, H.out + 0.72]] as const) m.box(u0, u1, H.order + 0.2, H.order + 0.64, 0, d + 0.02, STONE)
  attic(m, H.in, H.out, d)
  // The middle stands higher, with a rail over it and room for the letters it does not have here.
  m.box(20.4, 31.4, H.top, H.top + 0.9, d - 0.5, d + 0.05, STONE)
  m.railing(20.6, 31.2, H.top + 0.9, 1, d - 0.3, d - 0.1)
  for (const [i, bands] of [REGION, SPAIN, EUROPE].entries()) flag(m, 25.9 + (i - 1) * 1.3, H.first + 1, d + 1.15, bands, 3, 0.9)
}

// --- La Fama ------------------------------------------------------------------------------------------
/** In the garden before La Convalecencia: a tall pale plinth between slabs of rose stone, dark bronze wings on it, in a round bed of flowers. Its place is the map's; its height, a guess. */
function fame(m: Mason): void {
  const [x, z] = [84, 250], pale = paint(0xd9d3c8, 'plaster'), rose = paint(0xb67c6c, 'plaster'), bronze = paint(0x5e5547, 'plaster'), kerb = paint(0xb9ad98, 'plaster'), soil = paint(0x4a3c2e, 'plaster')
  const blooms = [0x8a96cc, 0xd48a9c, 0x9aa2cf, 0x3f5524].map((hex) => paint(hex, 'leaf'))
  m.flood = lamps(0.62, 0.52, 0.38, [0], 7)
  sweep(m, [x, z], 0, Math.PI * 2, 18, [[3.6, 0], [3.6, 0.2], [3.4, 0.22], [3.4, 0.12]], kerb)
  sweep(m, [x, z], 0, Math.PI * 2, 12, [[3.4, 0.16], [0, 0.18]], soil, true, 0.8, 0, 0.3)
  closer(m, 1, () => { [2.95, 2.3, 1.65].forEach((r, row) => { const n = Math.round(r * 7.4); for (let k = 0; k < n; k += 1) { const a = ((k + row / 2) / n) * Math.PI * 2; m.at([0, 0], [1, 0]); clump(m, x + Math.cos(a) * r, z + Math.sin(a) * r, 0.5, 0.42, blooms[row === 1 ? 1 : k % 5 === 4 ? 3 : row]!, 0.12) } }) })
  // It looks at the street.
  const F = new Frame([x + 0.7, z - 0.7], [x - 0.7, z - 0.7])
  F.block(m, 0, 1.4, -1.4, 0, 0, 3.1, pale)
  for (const u of [-0.24, 1.42]) F.block(m, u, u + 0.22, -1.1, -0.3, 0, 2.5, rose)
  F.block(m, 0.2, 1.2, -1.2, -0.2, 3.1, 3.6, pale)
  F.stand(m, 'front', 0, 1.4, -1.4, 0)
  m.flood = lamps(0.62, 0.54, 0.42, [3], 6)
  m.statue(0.7, 3.6, -0.7, 2, bronze)
  // Two wings, raised.
  for (const s of [-1, 1]) for (const back of [0, 1]) {
    const at = (u: number, y: number, d: number): readonly [number, number, number] => [0.7 + s * u, 3.6 + y, d - 0.9]
    const q = [at(0.08, 1.05, 0), at(0.62, 1.2, -0.22), at(1.02, 2.35, -0.42), at(0.1, 1.62, 0)] as const
    if ((s > 0) === !back) m.quad(q[0], q[1], q[2], q[3], bronze)
    else m.quad(q[3], q[2], q[1], q[0], bronze)
  }
}

// --- La Convalecencia ---------------------------------------------------------------------------------
const PALE = paint(0xe6ddca, 'ashlar'), LIME = paint(0xe9e1d0, 'plaster'), BUFF = paint(0xb79d84, 'brick'), FOOT = paint(0xa88468, 'ashlar'), BROWN = paint(0x5a3020, 'wood'), TERRACE = paint(0xa8705a, 'plaster')
const C = { long: 40.64, wing: 13.3, east: 27.2, yard: -6.2, body: [15.7, 24.7], fore: -4.2, first: 5.55, second: 10.25, eaves: 14.35, top: 15.55, high: 18.3 } as const
const PALACE = new Frame([103.9, 212.5], [142.2, 226.1])
const NIGHT = lamps(0.62, 0.5, 0.33, [0, C.first, C.second], 7)
/** The windows of a wing: one, three together and one. */
const WING = [1.85, 4.75, 6.65, 8.55, 11.45], TRIO: readonly [number, number] = [3.8, 9.5]

function convalecencia(m: Mason): void {
  const F = PALACE
  m.flood = NIGHT
  for (const u0 of [0, C.east + 0.14]) { m.at(F.at(u0, 0), F.at(u0 + C.wing, 0)); front(m, C.wing, WING, TRIO) }
  // The sides that look at each other over the garden, and the two folds beside the middle.
  m.at(F.at(C.wing, 0), F.at(C.wing, C.yard)); front(m, -C.yard, [1.75, 4.45])
  m.at(F.at(C.east + 0.14, C.yard), F.at(C.east + 0.14, 0)); front(m, -C.yard, [1.75, 4.45])
  m.at(F.at(C.wing, C.yard), F.at(C.body[0], C.yard)); front(m, C.body[0] - C.wing, [1.2])
  m.at(F.at(C.body[1], C.yard), F.at(C.east + 0.14, C.yard)); front(m, C.east + 0.14 - C.body[1], [1.3])
  middle(m, F)
  // West, north and east, that no photograph from the river shows: the same order, sober.
  const west = F.at(3.1, -23.8), north = F.at(40.1, -20.9)
  for (const [a, b] of [[west, F.at(0, 0)], [F.at(C.long, 0), north], [north, west]] as const) { const l = m.at(a, b), n = Math.round(l / 2.9); front(m, l, Array.from({ length: n }, (_, i) => ((i + 0.5) * l) / n), undefined, b === west) }
  // The flat roof, in strips round its two wells.
  m.flood = ABOVE
  const y = C.eaves + 0.1, lay = (a: Point, b: Point, c: Point, d: Point): void => F.slope(m, [[a[0], y, a[1]], [b[0], y, b[1]], [c[0], y, c[1]], [d[0], y, d[1]]], TERRACE)
  lay([0, 0], [C.wing, 0], [C.wing, -9.8], [1.28, -9.8])
  lay([C.wing, C.yard], [C.east, C.yard], [C.east, -9.8], [C.wing, -9.8])
  lay([C.east, 0], [C.long, 0], [40.4, -9.8], [C.east, -9.8])
  lay([1.28, -9.8], [9.4, -9.8], [9.4, -15.3], [2, -15.3])
  lay([13.3, -9.8], [26.8, -9.8], [26.8, -15.3], [13.3, -15.3])
  lay([26.8, -13.8], [31.9, -13.8], [31.9, -15.3], [26.8, -15.3])
  lay([31.9, -9.8], [40.4, -9.8], [40.25, -15.3], [31.9, -15.3])
  lay([2, -15.3], [40.25, -15.3], [40.1, -20.9], [3.1, -23.8])
  for (const [u0, u1, d0, d1] of [[9.4, 13.3, -15.3, -9.8], [26.8, 31.9, -13.8, -9.8]] as const) {
    // Seen from inside, each side of the well is the wall across it.
    for (const [a, b] of [[[u0, d0], [u1, d0]], [[u1, d1], [u0, d1]], [[u0, d1], [u0, d0]], [[u1, d0], [u1, d1]]] as const) {
      const l = m.at(F.at(a[0], a[1]), F.at(b[0], b[1]))
      m.panel(0, l, 0, C.eaves + 0.1, 0, BUFF)
      closer(m, 1, () => { for (const y of [6.6, 11.2]) for (const k of [0.3, 0.7]) m.box(l * k - 0.45, l * k + 0.45, y, y + 1.8, 0, 0.04, VOID) })
      m.block(0, l, C.eaves + 0.1, C.eaves + 0.75, -0.25, 0, LIME)
    }
    m.slab([F.at(u0, d1), F.at(u1, d1), F.at(u1, d0), F.at(u0, d0)], 0.1, VOID)
  }
  pinnacles(m, F)
}

/** One side from corner to corner: a floor of pale courses, two of brick and the battlements. `trio`: where three windows share one frame. */
function front(m: Mason, l: number, at: readonly number[], trio?: readonly [number, number], plain = false): void {
  const hole = (u: number, y0: number, y1: number, w: number, arch = 0): Opening => ({ u, y0, y1, w, arch, joinery: BROWN })
  const ground = at.map((u) => hole(u, 2.1, 4.65, 1.2)), first = at.map((u) => hole(u, 7.05, 9.2, 1.15, 0.32)), second = at.map((u) => hole(u, 11.25, 13.2, 1.1))
  m.box(0, l, 0, 0.95, 0, 0.14, FOOT)
  m.wall(0, l, 0.95, C.first, 0, PALE, ground)
  m.wall(0, l, C.first, C.second, 0, BUFF, first)
  if (trio) {
    // The three of the middle stand on one sheet of lime.
    const [a, b] = trio
    m.wall(0, a, C.second, C.eaves, 0, BUFF, second.slice(0, 1)); m.wall(a, b, C.second, C.eaves, 0, LIME, second.slice(1, 4)); m.wall(b, l, C.second, C.eaves, 0, BUFF, second.slice(4))
  } else m.wall(0, l, C.second, C.eaves, 0, BUFF, second)
  if (!plain) for (const o of first) {
    m.surround(o, 0.27, 0, 0.1, LIME, false)
    m.box(o.u - 0.86, o.u + 0.86, 6.15, 7.05, 0, 0.12, LIME)
    closer(m, 1, () => { m.box(o.u - 0.2, o.u + 0.2, 9.35, 9.75, 0.1, 0.2, LIME); for (const s of [-1, 1]) m.box(o.u + s * 0.72 - 0.13, o.u + s * 0.72 + 0.13, 8.75, 9.0, 0.1, 0.18, LIME) })
    closer(m, 2, () => m.panel(o.u - 0.66, o.u + 0.66, 6.3, 6.9, 0.14, { rgb: LIME.rgb, kind: 6 }))
  }
  if (!plain) for (const o of second) { m.surround(o, 0.25, 0, 0.1, LIME); closer(m, 2, () => { for (const s of [-1, 1]) m.box(o.u + s * 0.68 - 0.09, o.u + s * 0.68 + 0.09, 13.45, 13.85, 0, 0.24, LIME) }) }
  if (!plain) for (const o of ground) { m.box(o.u - 0.78, o.u + 0.78, 1.15, 2.1, 0, 0.1, LIME); closer(m, 2, () => { m.panel(o.u - 0.6, o.u + 0.6, 1.3, 1.95, 0.12, { rgb: LIME.rgb, kind: 6 }); m.railing(o.u - 0.62, o.u + 0.62, 2.1, 2.55, 0, 0.1, RAIL); m.box(o.u - 0.42, o.u + 0.42, 0.25, 0.65, 0.12, 0.16, VOID) }) }
  // Each floor ends in a string of little arches with a moulding over it.
  for (const y of [C.first - 0.1, C.second - 0.1]) m.mould(0, l, y, [[0, 0], [0.12, 0.08], [0.16, 0.24], [0.3, 0.32], [0.3, 0.46], [0, 0.52]], LIME, 0, 2)
  m.cornice(0, l, C.eaves - 0.35, 0.6, 0.6, LIME)
  if (!plain) closer(m, 2, () => { for (let u = 0.3; u < l - 0.2; u += 0.62) m.box(u, u + 0.26, C.eaves - 0.8, C.eaves - 0.3, 0, 0.26, LIME); for (let u = 0.25; u < l - 0.2; u += 0.48) m.box(u, u + 0.2, C.first - 0.42, C.first - 0.05, 0, 0.14, LIME) })
  // Corners of pale stone, the whole way up.
  if (l > 4) for (const [a, b] of [[0, 0.75], [l - 0.75, l]] as const) { m.box(a, b, 0.95, C.eaves - 0.3, 0, 0.12, PALE) }
  battlements(m, l, C.eaves + 0.25)
}
/** A parapet with a pale tooth every so often. */
function battlements(m: Mason, l: number, y: number, h = 0.75): void {
  m.box(0, l, y, y + h, -0.3, 0.08, LIME)
  m.quad([l, y - 0.3, -0.3], [0, y - 0.3, -0.3], [0, y + h, -0.3], [l, y + h, -0.3], LIME)
  const n = Math.max(1, Math.round(l / 0.82)), step = l / n
  for (let i = 0; i < n; i += 1) {
    const u = (i + 0.5) * step
    closer(m, 1, () => { m.box(u - 0.2, u + 0.2, y + h, y + h + 0.42, -0.2, 0.02, LIME); m.quad([u + 0.2, y + h, -0.2], [u - 0.2, y + h, -0.2], [u - 0.2, y + h + 0.42, -0.2], [u + 0.2, y + h + 0.42, -0.2], LIME) })
  }
}

/** The body of the door, a floor higher than the rest. */
function middle(m: Mason, F: Frame): void {
  const [u0, u1] = C.body, l = u1 - u0, c = l / 2, high = C.high
  // Its flanks: up to the folds of the front, and over the roof all round.
  for (const side of ['left', 'right'] as const) { const w = F.stand(m, side, u0, u1, -9.1, C.fore), near: [number, number] = side === 'left' ? [w - 2, w] : [0, 2]; m.panel(...near, 0, C.eaves, 0, BUFF); m.wall(0, w, C.eaves, high, 0, BUFF, [-1.2, 0, 1.2].map((o): Opening => ({ u: w / 2 + o, y0: 15.6, y1: 17.1, w: 0.75, arch: 0.37, joinery: BROWN }))); m.cornice(0, w, high - 0.35, 0.5, 0.45, LIME); battlements(m, w, high + 0.1, 0.65) }
  { const w = F.stand(m, 'back', u0, u1, -9.1, C.fore); m.panel(0, w, C.eaves, high, 0, BUFF); m.cornice(0, w, high - 0.35, 0.5, 0.45, LIME); battlements(m, w, high + 0.1, 0.65) }
  F.stand(m, 'front', u0, u1, -9.1, C.fore)
  const door: Opening = { u: c, y0: 0.6, y1: 4.7, w: 2.2, arch: 1.1, depth: 0.7, joinery: BROWN }, pair = (y0: number, y1: number, arch = 0): Opening[] => [-2.7, 0, 2.7].map((o) => ({ u: c + o, y0, y1, w: o ? 1.1 : 1.35, arch, joinery: BROWN }))
  m.box(0, l, 0, 0.95, 0, 0.14, FOOT)
  m.wall(0, l, 0.6, C.first, 0, PALE, [door, ...[-3.1, 3.1].map((o): Opening => ({ u: c + o, y0: 2.1, y1: 4.5, w: 0.95, joinery: BROWN }))])
  m.surround(door, 0.35, 0, 0.18, LIME, false)
  for (let k = 0; k < 4; k += 1) m.box(c - 1.8, c + 1.8, 0, 0.6 - k * 0.15, 0.14 + k * 0.34, 0.14 + (k + 1) * 0.34, FOOT)
  const first = pair(6.9, 9.0, 0.32), second = pair(11.0, 13.1)
  m.wall(0, l, C.first, C.second, 0, BUFF, first)
  m.wall(0, l, C.second, C.eaves + 0.3, 0, BUFF, second)
  // The gallery: five small arches in a row under the crown.
  const arches = [-2.8, -1.4, 0, 1.4, 2.8].map((o): Opening => ({ u: c + o, y0: 15.55, y1: 17.15, w: 0.86, arch: 0.43, joinery: BROWN }))
  m.wall(0, l, C.eaves + 0.3, high, 0, LIME, arches)
  for (const o of [...first, ...second]) m.surround(o, 0.25, 0, 0.1, LIME, false)
  for (const o of arches) m.surround(o, 0.16, 0, 0.08, LIME)
  m.box(c - 3.1, c + 3.1, 9.45, 10.05, 0, 0.12, LIME)
  m.balcony(c, 2.6, 11.0, 0.9, 0, LIME)
  for (const y of [C.first - 0.1, C.second - 0.1, C.eaves + 0.1]) m.mould(0, l, y, [[0, 0], [0.12, 0.08], [0.16, 0.24], [0.3, 0.32], [0.3, 0.46], [0, 0.52]], LIME, 0, 2)
  for (const [a, b] of [[0, 0.75], [l - 0.75, l]] as const) m.box(a, b, 0.95, high - 0.3, 0, 0.14, PALE)
  m.cornice(-0.45, l + 0.45, high - 0.35, 0.55, 0.55, LIME)
  closer(m, 2, () => { for (let u = 0.3; u < l - 0.2; u += 0.62) m.box(u, u + 0.26, high - 0.8, high - 0.3, 0, 0.26, LIME) })
  battlements(m, l, high + 0.15, 0.65)
  for (const [i, bands] of [REGION, SPAIN, EUROPE].entries()) flag(m, c + (i - 1) * 1.1, 6.6, 0.2, bands, 2.6, 0.8)
  const y = high + 0.1
  flat(m, F, u0, u1, -9.1, C.fore, y, TERRACE)
  // The little brick lantern on top, and its rod.
  F.block(m, 19.3, 21.1, -7.9, -6.1, y, y + 2.3, paint(0x8c5a44, 'brick'))
  for (const side of ['front', 'right', 'back', 'left'] as const) { const w = F.stand(m, side, 19.3, 21.1, -7.9, -6.1); m.box(-0.12, w + 0.12, y + 2.1, y + 2.35, 0, 0.16, LIME); closer(m, 1, () => m.box(w / 2 - 0.35, w / 2 + 0.35, y + 0.7, y + 1.8, 0, 0.03, VOID)) }
  F.hipped(m, 19.3, 21.1, -7.9, -6.1, y + 2.35, y + 3.1, paint(0x7d4a36, 'tile'), 0.16)
  F.stand(m, 'front', 19.3, 21.1, -7.9, -6.1)
  m.turned(0.9, -0.9, y + 3, [[0.05, 0], [0.04, 3.4], [0, 3.6]], RAIL, 5)
}

/** Each corner of the wings carries its own little tower with a ball on it. */
function pinnacles(m: Mason, F: Frame): void {
  m.flood = NIGHT
  const y = C.eaves + 0.25
  for (const [u, d] of [[0.42, -0.42], [C.wing - 0.42, -0.42], [C.east + 0.56, -0.42], [C.long - 0.42, -0.42], [3.4, -23.1], [39.7, -20.4]] as const) {
    F.block(m, u - 0.5, u + 0.5, d - 0.5, d + 0.5, y, y + 1.75, LIME)
    F.stand(m, 'front', u - 0.5, u + 0.5, d - 0.5, d + 0.5)
    m.turned(0.5, -0.5, y + 1.75, [[0.72, 0], [0.72, 0.16], [0.34, 0.4], [0.16, 0.62], [0.3, 0.86], [0.24, 1.1], [0.05, 1.3], [0, 1.5]], LIME, 8)
  }
}
