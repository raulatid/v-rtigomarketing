/**
 * The houses round Santo Domingo, from photographs and from the air: the one
 * against its nave, the flats between the lane and the Romea, the school, the
 * house of the Pagán, the block next to Casa Cerdá and the row to the south.
 * Of the packed city they keep the ground floor with its shops (`remade.ts`).
 */
import { facade, type Skin, type Storey } from './facade'
import { GLASS, type Mason, type Opening, paint, type Paint, type Point, RAIL, sides } from './mason'
import { closer, Frame, glassBay, pent } from './santoDomingoKit'
import { weathered } from './weather'

const TILE = paint(0x8a5638, 'tile'), TERRACOTTA = paint(0xa8694c, 'tile'), TERRACE = paint(0x9a4f3c), PALE = paint(0xb9b1a2), WHITE = paint(0xe6e0d4, 'plaster'), RENDER = paint(0xc4ab8c, 'plaster'), CREAM = paint(0xcdb58c), SASH = paint(0xe9e5da, 'lacquer'), WOOD = paint(0x3b2414, 'wood'), DARK = paint(0x1c2023, 'metal'), CONCRETE = paint(0x9d978b), GREY = paint(0x9b948a)
/** Just over the shops' own wall, and the height of a floor. */
const FROM = 4.56, STOREY = 3.05
const floorAt = (k: number): number => 4.2 + STOREY * k
/** `n` equal floors over the shops. */
const floors = (n: number, one: Omit<Storey, 'y' | 'h'>, last: Partial<Storey> = {}): Storey[] =>
  Array.from({ length: n }, (_, k): Storey => ({ ...one, ...(k === n - 1 ? last : {}), y: k ? floorAt(k) : FROM, h: k ? STOREY : STOREY - 0.36, ...(k ? {} : { sill: Math.max(0.05, one.sill - 0.36), head: one.head - 0.36 }) }))
const FLOOD = { colour: [0.72, 0.5, 0.3], from: [0], reach: 11 } as const
const aged = (top: number): Mason['weather'] => ({ cell: 3.2, at: weathered({ lamps: [2, 9, 16, 23], levels: [0, 9], ledges: [top - 0.2], dirt: 1.15 }) })
const same = (p: Point, q: Point): boolean => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.3

/** What stands on a ring: its fronts drawn by whoever knows them, plain render to the neighbours, and a flat roof behind a parapet. */
function body(m: Mason, ring: readonly Point[], top: number, wall: Paint, roof: Paint, fronts: readonly (readonly [Point, Point])[], from = FROM): void {
  for (const [a, b] of sides(ring)) {
    if (fronts.some(([p, q]) => same(a, p) && same(b, q))) continue
    const l = m.at(a, b)
    m.panel(0, l, from, top, -0.04, wall) // two houses lean on one line
    // Behind, the windows of the yards: with nothing round them, that is how they are.
    if (l > 4.5) for (let y = from + 0.75; y < top - 2.6; y += STOREY) for (let k = 0, n = Math.floor(l / 3.4); k < n; k += 1) {
      const u = ((k + 0.5) * l) / n + (m.random() - 0.5) * 0.6, w = 0.45 + 0.25 * m.random(), o = { u, y0: y, y1: y + 1.35, w: w * 2 }
      closer(m, 1, () => { m.glaze(o, () => m.panel(u - w, u + w, o.y0, o.y1, -0.01, GLASS, m.random())); m.box(u - w - 0.06, u + w + 0.06, y - 0.1, y, -0.04, 0.08, PALE) })
    }
  }
  m.slab(ring, top - 0.45, roof, 0.8)
}
const skin = (wall: Paint, trim: Paint, storeys: Storey[], more: Partial<Skin> = {}): Skin => ({ wall, trim, joinery: SASH, bay: 3.4, frame: 0.2, bands: true, storeys, cornice: { h: 0.5, out: 0.55 }, flood: FLOOD, ...more })

export function houses(m: Mason): void {
  m.flood = FLOOD
  byTheNave(m)
  flats(m)
  school(m)
  pagan(m)
  redAndWhite(m)
  row(m)
  m.weather = null
}

/** Red brick between bands of cream stone; seen in part of every photograph of the church's west front. */
function byTheNave(m: Mason): void {
  const brick = paint(0xa06a56, 'brick'), ring: Point[] = [[-146.2, -298.8], [-142.8, -285.8], [-137.1, -286.5], [-115.6, -288.1], [-118.9, -300.8], [-123.8, -300.7], [-124.8, -304.4]]
  const look = skin(brick, CREAM, [
    { y: FROM, h: 3.9, sill: 0.1, head: 2.85, w: 1.25, balcony: 0.55, hood: 'flat' }, { y: FROM + 3.9, h: 3.1, sill: 0.75, head: 2.2, w: 1.25, hood: 'flat' }, { y: FROM + 7, h: 2.6, sill: 0.7, head: 1.85, w: 1.2 },
  ], { joinery: WOOD, bay: 4.1, frame: 0.3, quoins: true, cornice: { h: 0.7, out: 0.75, dentils: true } }), top = FROM + 9.6
  m.weather = aged(top)
  const fronts = [[ring[0]!, ring[1]!], [ring[1]!, ring[2]!], [ring[2]!, ring[3]!]] as const
  for (const [a, b] of fronts) facade(m, a, b, look)
  body(m, ring, top + 0.4, RENDER, TERRACE, fronts)
  // The tiles of its eaves, and the attic behind them.
  for (const [a, b] of fronts) { const l = m.at(a, b); m.quad([-0.4, top + 0.62, 0.85], [l + 0.4, top + 0.62, 0.85], [l, top + 1.1, -0.9], [0, top + 1.1, -0.9], TILE) }
  const attic: Point[] = [[-116.6, -292.2], [-118.9, -300.8], [-123.5, -299.7], [-131.4, -298.3], [-129.3, -290.8]]
  for (const [a, b] of sides(attic)) { const l = m.at(a, b), n = Math.floor(l / 3); m.wall(0, l, top, 17.2, 0, RENDER, Array.from({ length: n }, (_, i): Opening => ({ u: ((i + 0.5) * l) / n, y0: 15, y1: 16.4, w: 1, joinery: SASH }))); m.cornice(0, l, 17, 0.35, 0.3, CREAM); m.back(0, l, 17.1, 17.35, 0, CREAM) }
  m.slab(attic, 17.1, TERRACE, 0.75)
}

/** Flats of the eighties: brown brick, bays of dark glass, terraces cut into the corner, and a wide roof full of chimneys. */
function flats(m: Mason): void {
  const brick = paint(0x8f5d46, 'brick'), ring: Point[] = [[-151.6, -254.8], [-132.7, -253.2], [-132.7, -282.1], [-151.2, -280.1]], top = 17.3
  m.weather = aged(top)
  // --- To the square ---
  const l = m.at([-151.2, -280.1], [-151.6, -254.8]), small = [12.6, 15.9, 19.2, 22.5]
  const terrace = (k: number): Opening => ({ u: 8.6, y0: floorAt(k) + 0.45, y1: floorAt(k) + 2.7, w: 3.4, depth: 1.3, joinery: null })
  for (let k = 0; k < 4; k += 1) {
    const y0 = k ? floorAt(k) : FROM, y1 = k === 3 ? top : floorAt(k + 1)
    m.wall(0, l, y0, y1, 0, brick, k === 3 ? [terrace(k), { u: 18, y0: floorAt(k) + 0.1, y1: floorAt(k) + 2.7, w: 13.4, depth: 1.5, joinery: null }] : [terrace(k)])
    m.railing(6.85, 10.35, y0 + 0.2, 1.05, -0.3, 0.05)
    m.box(6.7, 10.5, y0, y0 + 0.24, 0, 0.18, CONCRETE)
    if (k < 3) for (const u of small) {
      glassBay(m, u, 1.7, floorAt(k) + 1.15, floorAt(k) + 2.75, 0.45, 1.6, DARK, DARK)
      m.box(u - 0.45, u + 0.45, floorAt(k) + 0.35, floorAt(k) + 1.2, 0, 0.4, DARK)
    } else {
      m.railing(11.2, l - 0.4, y0, 1.05, -0.2, 0.12)
      m.box(11.1, l - 0.3, y0 - 0.2, y0 + 0.05, 0, 0.2, CONCRETE)
      for (const [a, b] of [[11.5, 17.4], [18, 24.4]] as const) m.quad([a, y0 + 2, 0.75], [b, y0 + 2, 0.75], [b, y0 + 2.7, -0.2], [a, y0 + 2.7, -0.2], WHITE)
    }
  }
  for (const u of [1.75, 4.9]) glassBay(m, u, 2.7, FROM + 0.3, top - 0.5, 0.75, STOREY, DARK, DARK)
  // --- To the lane and to the street behind ---
  const look = skin(brick, CONCRETE, floors(4, { sill: 0.95, head: 2.35, w: 1.5 }), { bay: 3.6, frame: 0, joinery: DARK, cornice: { h: 0.2, out: 0.2 } })
  facade(m, [-126, -282.8], [-151.2, -280.1], { ...look, storeys: look.storeys.map((s, i) => (i % 2 ? { ...s, sill: 0.1, balcony: 0.8, w: 1.8 } : s)) })
  facade(m, [-151.6, -254.8], [-124.3, -253.1], look)
  const inner = m.at([-132.7, -253.2], [-132.7, -282.1])
  m.wall(0, inner, FROM, top, 0, RENDER, [3, 8, 21, 26].flatMap((u) => [1, 2, 3].map((k): Opening => ({ u, y0: floorAt(k) + 1, y1: floorAt(k) + 2.4, w: 1.3, joinery: SASH }))).filter((o) => o.y0 > 11))
  const eaves = sides(ring).map(([a]) => a)
  for (const [a, b] of sides(ring)) { const w = m.at(a, b); m.box(-0.9, w + 0.9, top - 0.15, top + 0.18, 0, 0.92, DARK) }
  pent(m, eaves, [[-0.95, top + 0.16], [3.4, 20.6], [8.6, 22.3]], TERRACOTTA)
  const f = new Frame([-151.2, -280.1], [-151.6, -254.8])
  for (const [u, d, y] of [[2.4, -4, 20.4], [4.6, -7, 21.2], [6.4, -4.6, 20.8], [8.2, -8.4, 21.8], [15.4, -5, 20.8], [18.2, -6.4, 21], [20.4, -4.4, 20.4], [22.6, -9, 21.4]] as const) { f.chimney(m, u, d, y - 1.2, y + 1.3, brick, DARK, 0.45); f.block(m, u - 0.36, u + 0.36, d - 0.3, d + 0.3, y + 1.45, y + 2, DARK) }
  // The lower half, behind: terraces red and white over the yards.
  const low: Point[] = [[-132.7, -253.2], [-124.3, -253.1], [-124.2, -261.9], [-124.3, -266], [-124.5, -273.3], [-126, -282.8], [-132.7, -282.1]]
  body(m, low, 15.2, WHITE, TERRACE, [[[-126, -282.8], [-132.7, -282.1]], [[-132.7, -253.2], [-124.3, -253.1]], [[-132.7, -282.1], [-132.7, -253.2]]])
  for (const [x0, x1, z0, z1, y] of [[-131.6, -126.6, -262, -257, 17.6], [-131.8, -127.2, -275.6, -271.4, 18.2]] as const) {
    for (const [a, b] of [[[x0, z1], [x1, z1]], [[x1, z1], [x1, z0]], [[x1, z0], [x0, z0]], [[x0, z0], [x0, z1]]] as const) { const w = m.at(a, b); m.wall(0, w, 14.6, y, 0, WHITE, [{ u: w / 2, y0: 15.3, y1: 16.9, w: 1.2, joinery: SASH }]) }
    m.slab([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], y, PALE)
  }
}

/** Three lights between mullions of stone under one lintel. */
function triple(m: Mason, u: number, y0: number, y1: number, w = 3.1): Opening {
  closer(m, 1, () => {
    for (const s of [-1, 1]) m.box(u + s * (w / 6) - 0.11, u + s * (w / 6) + 0.11, y0, y1, -0.3, 0.04, CREAM)
    m.box(u - w / 2, u + w / 2, y0 + (y1 - y0) * 0.68, y0 + (y1 - y0) * 0.68 + 0.16, -0.3, 0.02, CREAM)
    m.surround({ u, y0, y1, w }, 0.26, 0, 0.1, CREAM)
  })
  return { u, y0, y1, w, depth: 0.32, joinery: null }
}

/** The school of 1914: ochre brick, wide windows in threes, a middle body one floor higher, and tile over all of it. */
function school(m: Mason): void {
  const brick = paint(0xbd9b74, 'brick'), low = 8.4, high = 12
  m.flood = { colour: [0.9, 0.64, 0.38], from: [0], reach: 9 }
  const lights = (l: number): Mason['weather'] => ({ cell: 2.4, at: weathered({ lamps: [0.6, l / 3, (2 * l) / 3, l - 0.6], levels: [0], ledges: [4.2, low - 0.3, high - 0.3], dirt: 1 }) })
  const belts = (l: number, top: number): void => { m.box(0, l, 0, 0.9, 0, 0.1, CREAM); m.mould(0, l, 4.25, [[0, 0], [0.12, 0.06], [0.16, 0.22], [0, 0.3]], CREAM); m.cornice(-0.5, l + 0.5, top - 0.35, 0.45, 0.55, WOOD) }
  // --- The two ends, with their windows in threes ---
  for (const [a, b] of [[[-104.9, -343.1], [-106.5, -349.8]], [[-111.8, -368], [-113.2, -374.5]], [[-116, -340.2], [-104.9, -343.1]], [[-113.2, -374.5], [-124.7, -372]], [[-117.6, -346.4], [-116, -340.2]], [[-124.7, -372], [-122.9, -365.9]]] as const) {
    const l = m.at(a, b), n = l > 9 ? 2 : 1
    m.weather = lights(l)
    for (const [y0, y1, top] of [[1.2, 3.9, 4.3], [5, 7.5, low]] as const) m.wall(0, l, top === low ? 4.3 : 0, top, 0, brick, Array.from({ length: n }, (_, i) => triple(m, ((i + 0.5) * l) / n, y0, y1)))
    belts(l, low)
  }
  // --- The middle: the door under its balcony, windows in pairs and a row of small ones under the eaves ---
  const l = m.at([-106.5, -349.8], [-111.1, -368.2]), c = l / 2, pairs = [2.6, 5.6, l - 5.6, l - 2.6].flatMap((u) => [u - 0.62, u + 0.62])
  m.weather = lights(l)
  const door: Opening = { u: c, y0: 0.3, y1: 3.4, w: 1.9, arch: 0.4, depth: 0.5, back: WOOD, joinery: null }
  m.wall(0, l, 0, 4.3, 0, brick, [door, ...pairs.map((u): Opening => ({ u, y0: 1.3, y1: 3.8, w: 0.95, joinery: DARK }))])
  m.wall(0, l, 4.3, 8.6, 0, brick, [{ u: c, y0: 4.9, y1: 7.6, w: 1.4, joinery: DARK }, ...pairs.map((u): Opening => ({ u, y0: 5.3, y1: 7.7, w: 0.95, joinery: DARK }))])
  m.wall(0, l, 8.6, high, 0, brick, [...pairs, c - 0.62, c + 0.62].map((u): Opening => ({ u, y0: 9.4, y1: 10.7, w: 0.6, arch: 0.3, joinery: DARK })))
  belts(l, high)
  m.mould(0, l, 8.5, [[0, 0], [0.12, 0.06], [0.16, 0.2], [0, 0.26]], CREAM)
  m.balcony(c, 2.6, 4.75, 0.9, 0, CREAM)
  closer(m, 1, () => { m.surround(door, 0.35, 0, 0.16, CREAM, false); for (const u of [2.6, 5.6, l - 5.6, l - 2.6]) for (const y of [3.95, 7.85]) m.box(u - 1.25, u + 1.25, y, y + 0.22, 0, 0.12, CREAM) })
  for (const [a, b] of [[[-111.1, -368.2], [-122.9, -365.9]], [[-122.9, -365.9], [-117.6, -346.4]], [[-117.6, -346.4], [-106.5, -349.8]]] as const) {
    const w = m.at(a, b), n = Math.round(w / 3.3)
    m.weather = lights(w)
    m.wall(0, w, w > 15 ? 0 : 7.8, high, 0, brick, Array.from({ length: n }, (_, i): Opening => ({ u: ((i + 0.5) * w) / n, y0: 9.4, y1: 10.8, w: 0.9, joinery: DARK })))
    m.cornice(-0.5, w + 0.5, high - 0.35, 0.45, 0.55, WOOD)
  }
  m.weather = null
  const roof = (a: Point, b: Point, deep: number, eaves: number, rise: number): void => { const f = new Frame(a, b); f.hipped(m, 0, f.length, -deep, 0, eaves + 0.1, eaves + rise, TILE, 0.75) }
  roof([-104.9, -343.1], [-106.5, -349.8], 11.5, low, 2.1)
  roof([-106.5, -349.8], [-111.1, -368.2], 11.7, high, 2.8)
  roof([-111.8, -368], [-113.2, -374.5], 11.9, low, 2.1)
  // The classrooms at the back, one floor.
  const back: Point[] = [[-117.8, -346.9], [-116, -340.2], [-131.2, -336.2], [-133.9, -346.8], [-118.9, -350.9]]
  for (const [a, b] of sides(back)) { const w = m.at(a, b), n = Math.floor(w / 3.6); m.wall(0, w, 0, 4.5, 0, brick, Array.from({ length: n }, (_, i): Opening => ({ u: ((i + 0.5) * w) / n, y0: 1.3, y1: 3.3, w: 1.9, joinery: SASH }))); m.cornice(0, w, 4.35, 0.3, 0.3, CREAM); m.back(0, w, 4.5, 4.65, 0, CREAM) }
  m.slab(back, 4.5, PALE)
}

/** The house of the Pagán: tawny brick, windows framed in carved stone and, under wide eaves, a gallery of little arches. */
function pagan(m: Mason): void {
  const brick = paint(0xae7f62, 'brick'), stone = paint(0xcbb894), top = 16.9
  const look = skin(brick, stone, [
    { y: FROM, h: 4.5, sill: 0.1, head: 3.1, w: 1.35, balcony: 0.65, hood: 'carved' }, { y: FROM + 4.5, h: 4.2, sill: 0.1, head: 2.85, w: 1.3, balcony: 0.55, hood: 'flat' },
  ], { joinery: WOOD, bay: 3.9, frame: 0.32, quoins: true, cornice: { h: 0.3, out: 0.25 } })
  const gallery = skin(brick, stone, [{ y: FROM + 8.7, h: top - FROM - 8.7, sill: 1, head: 2.6, w: 0.95, arch: 0.47 }], { joinery: WOOD, bay: 1.75, frame: 0, bands: false, cornice: { h: 0.5, out: 0.9 } })
  const north: Point = [-78.6, -281.3], ring: Point[] = [north, [-59.3, -288.9], [-57.5, -282.1], [-55.5, -270.1], [-55, -258], [-77.5, -255.9]]
  const fronts = [[ring[1]!, north], [north, ring[5]!]] as const
  m.weather = aged(top)
  for (const [a, b] of fronts) { facade(m, a, b, look); facade(m, a, b, gallery) }
  facade(m, ring[5]!, ring[4]!, { ...look, storeys: look.storeys.map((s) => ({ ...s, hood: undefined, balcony: undefined, sill: 0.9 })) })
  m.wall(0, m.at(ring[5]!, ring[4]!), FROM + 8.7, top, 0, brick)
  body(m, ring, top, RENDER, TERRACE, [...fronts, [ring[5]!, ring[4]!]])
  m.weather = null
  const round = sides(ring).map(([a]) => a)
  pent(m, round, [[-1, top + 0.15], [4.6, 19.1], [8.4, 17.4]], TILE)
  // What is left of the block to the east.
  body(m, [[-55, -258], [-55.5, -270.1], [-51.4, -266.5], [-48.6, -263.9], [-47.7, -259.2]], 17.2, RENDER, TERRACE, [])
}

/** Next to Casa Cerdá: red brick, white lines at every floor, balconies that turn the corner, and a last floor in cream. */
function redAndWhite(m: Mason): void {
  const brick = paint(0x9d4a3a, 'brick'), top = 25.6, corner: Point = [-58.1, -345.3], turn: Point = [-56.8, -346.8], back: Point = [-57.4, -371.6], south: Point = [-65.6, -344.9], west: Point = [-72.5, -370.7]
  const look = skin(brick, WHITE, floors(6, { sill: 0.1, head: 2.3, w: 1.7, balcony: 0.8 }), { bay: 3.65, frame: 0.22, cornice: { h: 0.3, out: 0.4 } })
  const last = skin(paint(0xd8c6a0, 'plaster'), WHITE, [{ y: floorAt(6), h: STOREY, sill: 0.1, head: 2.4, w: 1.7, arch: 0.4 }], { bay: 3.65, cornice: { h: 0.6, out: 0.7 } })
  m.weather = { cell: 3.2, at: weathered({ lamps: [1, 8, 15, 22], levels: [0, 13], ledges: [top], dirt: 1 }) }
  const fronts = [[south, corner], [turn, back]] as const
  for (const [a, b] of fronts) { facade(m, a, b, look); facade(m, a, b, last) }
  const l = m.at(corner, turn)
  for (let k = 0; k < 7; k += 1) {
    const y = k ? floorAt(k) : FROM
    m.wall(0, l, y, floorAt(k + 1), 0, k === 6 ? last.wall : brick, [{ u: l / 2, y0: y + 0.1, y1: floorAt(k) + 2.4, w: 1.2, joinery: SASH }])
    // The balcony, bent in three round the corner.
    for (const [a, b, d0, d1] of [[-0.9, 0.25, 0.75, 0.95], [0.25, l - 0.25, 0.95, 0.95], [l - 0.25, l + 0.9, 0.95, 0.75]] as const) { m.quad([a, y - 0.05, d0], [b, y - 0.05, d1], [b, y + 0.95, d1], [a, y + 0.95, d0], k % 2 ? WHITE : RAIL); m.quad([a, y - 0.05, d0], [b, y - 0.05, d1], [b, y - 0.05, 0], [a, y - 0.05, 0], WHITE) }
  }
  m.cornice(-0.5, l + 0.5, top - 0.12, 0.6, 0.7, WHITE)
  body(m, [south, corner, turn, back, west], top + 0.6, WHITE, PALE, [[south, corner], [corner, turn], [turn, back]])
  const attic: Point[] = [[-69.5, -365.5], [-60, -365.8], [-60, -354], [-67.2, -353.6]]
  for (const [a, b] of sides(attic)) { const w = m.at(a, b), n = Math.floor(w / 3); m.wall(0, w, top, 29.2, 0, WHITE, Array.from({ length: n }, (_, i): Opening => ({ u: ((i + 0.5) * w) / n, y0: 26.4, y1: 28.2, w: 1.2, joinery: SASH }))) }
  m.slab(attic, 29.1, PALE)
}

/** Five narrow fronts, one of each colour. */
function row(m: Mason): void {
  const one = (ring: Point[], a: Point, b: Point, top: number, look: Skin, dress?: (l: number) => void): void => {
    m.weather = aged(top)
    const l = facade(m, a, b, look)
    dress?.(l)
    body(m, ring, top, look.wall, PALE, [[a, b]])
  }
  // Ochre, with two towers of white glass.
  one([[-52.6, -287.5], [-50.8, -288.1], [-52.2, -291.5], [-59.3, -288.9], [-57.5, -282.1], [-51.6, -284.4]], [-52.2, -291.5], [-59.3, -288.9], 17.3,
    skin(paint(0xc18a4c, 'plaster'), WHITE, floors(4, { sill: 0.1, head: 2.35, w: 1.15 }), { bay: 3.7, frame: 0.22 }), (l) => { for (const u of [l / 4, (3 * l) / 4]) glassBay(m, u, 1.95, FROM + 0.1, floorAt(3) + 0.1, 0.65, STOREY, SASH, SASH) })
  // Orange, a long balcony on every floor.
  one([[-43.8, -290.5], [-44.8, -294.2], [-52.2, -291.5], [-50.8, -288.1]], [-44.8, -294.2], [-52.2, -291.5], 23.4,
    skin(paint(0xb9764c, 'plaster'), WHITE, floors(6, { sill: 0.1, head: 2.3, w: 1.6 }), { bay: 2.6, frame: 0 }), (l) => { for (let k = 0; k < 6; k += 1) { const y = k ? floorAt(k) : FROM; m.box(0.3, l - 0.3, y - 0.12, y + 0.08, 0, 0.95, WHITE); m.railing(0.35, l - 0.35, y + 0.08, 1, 0, 0.9) } })
  // Grey, windows in a band.
  one([[-38.2, -293.6], [-39.3, -296.3], [-44.8, -294.2], [-43.9, -290.9]], [-39.3, -296.3], [-44.8, -294.2], 23.4, skin(paint(0xa49d92, 'plaster'), GREY, floors(6, { sill: 0.85, head: 2.35, w: 2.1 }), { bay: 2.9, frame: 0 }))
  // Maroon between white arches.
  one([[-36.5, -289.7], [-32.8, -280.2], [-30.2, -269.6], [-26.8, -270.3], [-21.4, -271.9], [-31.5, -296.7], [-33.1, -296], [-34, -298.2], [-39.3, -296.3], [-38.2, -293.6], [-36.9, -294.1], [-35.1, -290.3]], [-34, -298.2], [-39.3, -296.3], 20.4,
    skin(paint(0x74292c, 'plaster'), WHITE, floors(5, { sill: 0.1, head: 2.45, w: 1.25, arch: 0.62, balcony: 0.5 }), { bay: 2.6, frame: 0.26 }))
  // And a pale one that closes it.
  one([[-28.2, -288.5], [-24.9, -289.9], [-29.3, -300], [-34, -298.2], [-33.1, -296], [-31.5, -296.7]], [-29.3, -300], [-34, -298.2], 23.4, skin(paint(0xbdb19c, 'plaster'), WHITE, floors(6, { sill: 0.1, head: 2.3, w: 1.3, balcony: 0.6 }), { bay: 2.5, frame: 0.16 }))
}
