/**
 * The chapel of the Rosary, a long house of red ochre with its windows framed
 * in yellow stone, and the arch that ties it to the Almodóvar palace over the
 * way to the theatre. Its two floors stand on courses of salmon render.
 */
import { type Mason, type Opening, paint, type Paint, RAIL } from './mason'
import { closer, Frame } from './santoDomingoKit'
import { PALE, VOID, WOOD } from './santoDomingoTowers'
import { weathered } from './weather'

const RED = paint(0x653430, 'plaster'), COURSES = paint(0xa67c60, 'ashlar'), STONE = paint(0xc9a676), GREY = paint(0x9b948a), SALMON = paint(0xb67d66, 'plaster'), JOINERY = paint(0xd8cdb8, 'lacquer'), GREEN = paint(0x2f3a2c, 'wood')
const TILE = paint(0x8a5638, 'tile'), STRAW = paint(0xa87c50, 'tile'), IRONWORK = paint(0x16181b, 'metal'), LIT = paint(0xffc890, 'glow')
/** The floor of the red walls, and their eaves. */
const FLOOR = 6.3, EAVES = 12.3
const FLOOD = { colour: [1.0, 0.74, 0.46], from: [0, FLOOR], reach: 5.5 } as const

export function chapel(m: Mason): void {
  // From the corner of the arch to the south tower.
  const f = new Frame([-97.7, -292.3], [-102.5, -311.5]), long = f.length
  m.flood = FLOOD
  front(m, f, long)
  // The south end over the street, and the west side with the lower rooms behind.
  const south = f.stand(m, 'left', 0, long, -18, 0)
  m.weather = { cell: 1.7, at: weathered({ lamps: [3, 9, 15], levels: [0, FLOOR], ledges: [FLOOR - 0.2, EAVES - 0.3], dirt: 1 }) }
  const rows = [15.6, 11.4, 7.2].map((u): Opening => ({ u, y0: 7.1, y1: 9, w: 1.1, joinery: JOINERY }))
  m.wall(0, south, 0, FLOOR, 0, COURSES, [10.4, 6].map((u): Opening => ({ u, y0: 1.6, y1: 3.4, w: 1, joinery: JOINERY })))
  m.wall(4, south, FLOOR, EAVES, 0, RED, rows)
  m.wall(0, 4, FLOOR, 8.6, 0, RED)
  closer(m, 1, () => { for (const o of rows) m.surround(o, 0.24, 0, 0.09, STONE) })
  m.box(0, south, 0, 1.1, 0, 0.12, GREY)
  belt(m, 0, south, FLOOR - 0.1)
  quoins(m, south - 0.42)
  m.cornice(4, south + 0.5, EAVES - 0.45, 0.6, 0.55, STONE)
  const west = f.stand(m, 'back', 0, long, -14, 0)
  m.weather = { cell: 2.2, at: weathered({ lamps: [4, 10, 16], levels: [0, 8.6], ledges: [EAVES - 0.3], dirt: 1 }) }
  m.wall(0, west, 8.6, EAVES, 0, SALMON, [4, 8, 12, 16].map((u): Opening => ({ u, y0: 9.9, y1: 11.3, w: 0.95, joinery: JOINERY })))
  m.cornice(0, west, EAVES - 0.4, 0.45, 0.45, STONE)
  f.stand(m, 'back', 0, long, -18, 0)
  m.wall(0, west, 0, 8.6, 0, SALMON, [3, 7, 11, 15].map((u): Opening => ({ u, y0: 1.4, y1: 3.4, w: 1.1, joinery: JOINERY })))
  m.box(0, west, 0, 1.1, 0, 0.12, GREY)
  m.weather = null
  roofs(m, f, long)
  arch(m)
}

/** A string of stone between the two materials. */
const belt = (m: Mason, u0: number, u1: number, y: number): void => m.mould(u0, u1, y, [[0, 0], [0.1, 0.06], [0.13, 0.2], [0.24, 0.3], [0.24, 0.4], [0, 0.44]], STONE)
/** Blocks of the corner, long and short in turns. */
function quoins(m: Mason, u: number, high = FLOOR - 0.15): void {
  for (let y = 1.1, i = 0; y < high; y += 0.62, i += 1) { const half = i % 2 ? 0.44 : 0.3; m.box(u - half, u + half, y + 0.02, Math.min(high, y + 0.6), 0, 0.09, STONE) }
}

function front(m: Mason, f: Frame, long: number): void {
  f.stand(m, 'front', 0, long, -18, 0)
  const axes = [2.2, 5.2, 8.2, 11.2, 14.2], portal = 17.35
  m.weather = { cell: 1.25, at: weathered({ lamps: [0.6, 3.7, 6.7, 9.7, 12.7, 15.3, 19.4], levels: [0, FLOOR], ledges: [FLOOR - 0.15, EAVES - 0.3], dirt: 1 }) }
  const door: Opening = { u: 3.1, y0: 0, y1: 2.6, w: 1.25, arch: 0.62, depth: 0.4, back: GREEN, joinery: null }, low: Opening = { u: 10.6, y0: 1.7, y1: 3.5, w: 1.1, depth: 0.35, joinery: JOINERY }
  m.wall(0, long, 0, FLOOR, 0, COURSES, [door, low, { u: portal, y0: 0, y1: 4.1, w: 1.95, arch: 0.97, depth: 0.7, back: WOOD, joinery: null }])
  m.box(0, portal - 2, 0, 1.1, 0, 0.12, GREY)
  m.surround(door, 0.24, 0, 0.1, STONE, false)
  m.surround(low, 0.24, 0, 0.1, STONE)
  m.panel(low.u - 0.55, low.u + 0.55, low.y0, low.y1, 0.05, RAIL, 0.2)
  // The eye, in a wide ring of stone.
  m.disc(5.9, 4.6, 0.74, 0.02, VOID)
  m.ring(5.9, 4.6, 0.72, 0.52, 0, 0.16, STONE)
  quoins(m, 0.42)
  belt(m, 0, long, FLOOR - 0.1)
  // --- The red floors ---
  const high = axes.map((u): Opening => ({ u, y0: 9.75, y1: 11.45, w: 1.1, arch: 0.55, joinery: JOINERY })), doors = [axes[0]!, axes[2]!, axes[4]!].map((u): Opening => ({ u, y0: 6.75, y1: 8.75, w: 1.15, joinery: JOINERY }))
  const small: Opening = { u: axes[3]!, y0: 7.5, y1: 8.5, w: 0.8, joinery: JOINERY }, square: Opening = { u: portal, y0: 10, y1: 11.1, w: 1, joinery: JOINERY }
  m.wall(0, long, FLOOR, 9.3, 0, RED, [...doors, small])
  m.wall(0, long, 9.3, EAVES, 0, RED, [...high, square])
  closer(m, 1, () => { for (const o of [...high, ...doors, small, square]) {
    m.surround(o, 0.26, 0, 0.1, STONE)
    if (o.arch) m.arch(o.u, o.y1 - o.arch, o.w / 2, o.arch, 0.26, 0, 0.1, STONE)
    // The ears of the frame.
    for (const e of [-1, 1]) { const y = o.y1 - (o.arch ?? 0.2), u = o.u + e * (o.w / 2 + 0.3); m.box(u - 0.14, u + 0.14, y - 0.1, y + 0.22, 0, 0.12, STONE) }
  } })
  for (const o of doors) { m.balcony(o.u, 2, 6.72, 0.55, 0, STONE); m.mould(o.u - 0.95, o.u + 0.95, o.y1 + 0.28, [[0, 0], [0.16, 0.06], [0.24, 0.16], [0, 0.22]], STONE) }
  m.cornice(-0.5, long, EAVES - 0.45, 0.6, 0.55, STONE)
  closer(m, 1, () => portico(m, portal))
}

/** Two columns, a broken pediment and the saint's niche, set against the tower. */
function portico(m: Mason, u: number): void {
  m.arch(u, 4.1 - 0.97, 0.98, 0.97, 0.3, 0, 0.16, STONE)
  for (const s of [-1, 1]) {
    const at = u + s * 1.55
    m.box(at - 0.42, at + 0.42, 0, 1.25, 0, 0.62, STONE)
    m.pilaster(at, 0.6, 1.25, 4.75, 0, 0.12, STONE)
    m.column(at, 0.34, 1.25, 4.75, 0.24, STONE)
    m.box(at - 0.4, at + 0.4, 4.75, 5.35, 0, 0.6, STONE)
    m.mould(at - 0.46, at + 0.46, 5.35, [[0.6, 0], [0.7, 0.08], [0.78, 0.22], [0, 0.26]], STONE)
    // Half a pediment, bent up towards the niche.
    for (let i = 0; i < 5; i += 1) { const t = i / 5, a = at - s * (0.1 + t * 0.55), b = a - s * 0.12; m.box(Math.min(a, b) - 0.04, Math.max(a, b) + 0.04, 5.6, 5.8 + t * 0.55 + t * t * 0.35, 0, 0.5, STONE) }
    m.turned(at, 0.34, 5.6, [[0.16, 0], [0.1, 0.14], [0.2, 0.32], [0.05, 0.62], [0, 0.95]], STONE, 7)
    m.box(u + s * 0.71 - 0.21, u + s * 0.71 + 0.21, 5.6, 8.1, 0, 0.3, STONE)
  }
  m.box(u - 1.2, u + 1.2, 4.75, 5.35, 0, 0.34, STONE)
  m.mould(u - 1.2, u + 1.2, 5.35, [[0.34, 0], [0.42, 0.08], [0.5, 0.22], [0, 0.26]], STONE)
  m.panel(u - 0.5, u + 0.5, 5.6, 8.1, 0.02, paint(0x7a5a38, 'plaster'))
  m.arch(u, 7.55, 0.5, 0.5, 0.16, 0, 0.32, STONE)
  m.statue(u, 5.75, 0.18, 1.62, PALE)
  m.mould(u - 1.1, u + 1.1, 8.1, [[0.3, 0], [0.38, 0.08], [0.46, 0.22], [0, 0.28]], STONE)
  m.pediment(u - 1.05, u + 1.05, 8.36, 0.5, 0.04, 0.42, STONE, STONE)
}

function roofs(m: Mason, f: Frame, long: number): void {
  // New tile towards the square, the old one behind.
  f.slope(m, [[-0.55, EAVES + 0.05, 0.6], [long, EAVES + 0.05, 0.6], [long, 14.7, -8], [-0.55, 14.7, -8]], STRAW)
  f.slope(m, [[-0.55, EAVES + 0.05, -14.5], [long, EAVES + 0.05, -14.5], [long, 14.7, -8], [-0.55, 14.7, -8]], TILE)
  const south = f.stand(m, 'left', 0, long, -18, 0)
  m.quad([4, EAVES, 0], [south, EAVES, 0], [south - 8, 14.65, 0], [south - 8, 14.65, 0], RED)
  f.slope(m, [[-0.3, 8.6, -18.4], [long, 8.6, -18.4], [long, 10, -14], [-0.3, 10, -14]], TILE)
  closer(m, 1, () => f.comb(m, [-0.55, 14.7, -8], [long, 14.7, -8], TILE))
  for (const u of [4.5, 13.5]) f.chimney(m, u, -6.3, 13.6, 15.4, SALMON, GREY)
}

/** A way of some metres through a wall: jambs, vault and what is left of the wall round it. */
function way(m: Mason, l: number, half: number, spring: number, top: number, deep: number, p: Paint): void {
  const c = l / 2, steps = 12
  m.panel(0, c - half, 0, top, 0, p)
  m.panel(c + half, l, 0, top, 0, p)
  const line = Array.from({ length: steps + 1 }, (_, i): readonly [number, number] => { const a = Math.PI * (1 - i / steps); return [c + Math.cos(a) * half, spring + Math.sin(a) * half] })
  for (let i = 0; i < steps; i += 1) {
    const [ua, ya] = line[i]!, [ub, yb] = line[i + 1]!
    m.quad([ua, ya, 0], [ub, yb, 0], [ub, top, 0], [ua, top, 0], p)
    m.quad([ua, ya, -deep], [ub, yb, -deep], [ub, yb, 0], [ua, ya, 0], SALMON, 0.5, 0.8)
  }
  for (const s of [-1, 1]) m.quad([c + s * half, 0, s < 0 ? 0 : -deep], [c + s * half, 0, s < 0 ? -deep : 0], [c + s * half, spring, s < 0 ? -deep : 0], [c + s * half, spring, s < 0 ? 0 : -deep], p, 0.5, 0.75)
}

function arch(m: Mason): void {
  const f = new Frame([-98.28, -288.44], [-99.11, -291.96]), l = f.length, deep = 4.6
  m.flood = { colour: [1.0, 0.74, 0.46], from: [0, 5.6], reach: 5.5 }
  for (const west of [false, true]) {
    f.stand(m, west ? 'back' : 'front', 0, l, -deep, 0)
    m.weather = { cell: 1.25, at: weathered({ lamps: [0.4, l - 0.4], levels: [0, 5.6], ledges: [5.4, 8.5, 11.2], dirt: 1 }) }
    const wall = west ? SALMON : RED, half = 1.42, spring = 3.2
    way(m, l, half, spring, 5.5, deep / 2, west ? GREY : COURSES)
    m.arch(l / 2, spring, half, half, 0.34, 0, 0.12, STONE)
    for (const s of [-1, 1]) m.box(l / 2 + s * (half + 0.17) - 0.17, l / 2 + s * (half + 0.17) + 0.17, 0, spring, 0, 0.12, STONE)
    belt(m, 0, l, 5.4)
    const lower: Opening = { u: l / 2, y0: 6.5, y1: 8, w: 1.15, joinery: JOINERY }, upper: Opening = { ...lower, y0: 9.35, y1: 10.75 }
    m.wall(0, l, 5.6, 8.7, 0, wall, [lower])
    m.wall(0, l, 8.7, 11.5, 0, wall, [upper])
    m.mould(0, l, 8.62, [[0, 0], [0.12, 0.06], [0.18, 0.2], [0, 0.26]], STONE)
    closer(m, 1, () => { for (const o of [lower, upper]) {
      m.surround(o, 0.24, 0, 0.1, STONE)
      for (const e of [-1, 1]) m.box(o.u + e * 0.82 - 0.16, o.u + e * 0.82 + 0.16, o.y1 - 0.12, o.y1 + 0.24, 0, 0.11, STONE)
      m.panel(o.u - 0.56, o.u + 0.56, o.y0, o.y1, 0.05, RAIL, 0.2)
    } })
    m.cornice(0, l, 11.15, 0.5, 0.5, STONE)
    for (const s of [-1, 1]) lantern(m, l / 2 + s * 1.6, 4.5)
  }
  m.weather = null
  for (const eave of [0.5, -deep - 0.5]) f.slope(m, [[-0.1, 11.55, eave], [l + 0.1, 11.55, eave], [l + 0.1, 12.4, -deep / 2], [-0.1, 12.4, -deep / 2]], TILE)
}

/** An iron lantern of the old streets, on an arm out of the wall. */
export function lantern(m: Mason, u: number, y: number, out = 0.7): void {
  m.box(u - 0.025, u + 0.025, y + 0.62, y + 0.68, 0, out, IRONWORK)
  m.box(u - 0.02, u + 0.02, y + 0.2, y + 0.64, 0, 0.05, IRONWORK)
  m.turned(u, out, y, [[0.05, -0.06], [0.1, 0], [0.17, 0.42]], LIT, 6)
  m.turned(u, out, y + 0.42, [[0.2, 0], [0.12, 0.12], [0.05, 0.2], [0, 0.28]], IRONWORK, 6)
}
