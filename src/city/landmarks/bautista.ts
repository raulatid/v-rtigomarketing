/**
 * San Juan Bautista: two brick towers with a stone front between them, set back
 * under its pediment, and over the crossing an eight-sided dome of blue tile.
 * The plan is the cadastre's and the roofs are the aerial photograph's. Heights,
 * undone from the perspective of the cadastre's two photographs with the plan for
 * scale: a hand off on the front, half a metre on the nave, one metre on the dome.
 * The south, among houses, is plain: nobody has seen it.
 */
import { LAMPLIT, lit, pierced, spandrels } from './conventKit'
import { type Mason, paint, type Point } from './mason'
import { closer, Frame, type Local } from './santoDomingoKit'

const BRICK = paint(0xc39c84, 'brick'), STONE = paint(0xd6c9b0, 'ashlar'), TRIM = paint(0xd9cdb6, 'plaster'), MARBLE = paint(0x787a7e, 'plaster'), DOOR = paint(0x5c7d86, 'wood')
const TILE = paint(0x9d7a5a, 'tile'), BLUE = paint(0x74839a, 'tile'), RIB = paint(0xa9adb2, 'tile'), WHITE = paint(0xdcd3c2, 'plaster'), LOW = paint(0x5f4c42, 'plaster'), VOID = paint(0x0e0b0a, 'plaster'), STAINED = paint(0x1d2b45, 'plaster'), METAL = paint(0x23272c, 'metal')

/** Along the front, from its north corner; and how far back the stone between the towers stands. */
const W = 23, TOWER = 6.5, BACK = 3.3
/** The ledge that goes round towers and aisles, the towers' own, and their eaves. */
const BAND = 11.2, LEDGE = 15.75, EAVES = 22.75
const NAVE = [5.3, 17.2] as const, WEST = -6.7, ARMS = [-45, -31] as const, HIGH = 16, RIDGE = 19
const CROSSING: Point = [11.4, -38], R = 5.6, SPRING = 23.9, TOP = 29.6, INTO = 3.4
const SACRISTY = 11.8
const LEVELS = [0, LEDGE + 0.5], LEDGES = [BAND, LEDGE, EAVES]

type Side = 'front' | 'right' | 'back' | 'left'

/** The corners of worked stone: from afar one strip, nearer long and short in turns. */
function quoins(m: Mason, l: number, y0: number, y1: number, wide = 0.95): void {
  for (const s of [0, 1]) m.box(s ? l - wide : 0, s ? l : wide, y0, y1, 0, 0.05, STONE)
  closer(m, 2, () => { for (let y = y0; y + 0.55 < y1; y += 1.1) for (const s of [0, 1]) m.panel(s ? l - wide - 0.38 : wide, s ? l - wide : wide + 0.38, y, y + 0.55, 0.045, STONE) })
}
function ledge(m: Mason, l: number, y: number, h: number, out: number): void {
  m.mould(-out, l + out, y, [[0, 0], [out * 0.3, h * 0.12], [out * 0.4, h * 0.5], [out, h * 0.66], [out, h], [0, h + 0.05]], TRIM, 0, 3)
}

function tower(m: Mason, f: Frame, u0: number): void {
  const u1 = u0 + TOWER, south = u0 > 0, c = TOWER / 2
  for (const side of ['front', 'right', 'back', 'left'] as const) {
    const outer = side === (south ? 'right' : 'left'), inner = side === (south ? 'left' : 'right')
    // Under the ledge of the aisles its back is inside the church, and the south one leans on the flats.
    if (side !== 'back' && !(outer && south)) {
      const l = f.stand(m, side, u0, u1, inner ? -BACK : WEST, 0)
      lit(m, l, LEVELS, LEDGES, 3.2, 6, 0.8)
      if (side === 'front') pierced(m, 0, l, 0, BAND, 0, BRICK, [{ u: c, w: 1.4 }], [{ y0: 7, y1: 8.7 }], 0.35, () => VOID)
      else m.panel(0, l, 0, BAND, 0, BRICK)
      quoins(m, l, 0.95, BAND)
      m.box(0, l, 0, 0.95, 0, 0.1, STONE)
      if (side === 'front') closer(m, 1, () => m.surround({ u: c, w: 1.4, y0: 7, y1: 8.7 }, 0.3, 0, 0.08, STONE))
    }
    const l = f.stand(m, side, u0, u1, WEST, 0)
    lit(m, l, LEVELS, LEDGES, 3.2, 6, 0.8)
    m.panel(0, l, BAND, LEDGE, 0, BRICK)
    quoins(m, l, BAND + 0.6, LEDGE)
    ledge(m, l, BAND, 0.6, 0.28)
    ledge(m, l, LEDGE, 0.5, 0.34)
    if (side === 'front') {
      m.disc(c, 13.65, 0.8, 0.07, STAINED, 0.3, 8)
      m.arch(c, 13.65, 0.78, 0.78, 0.5, 0, 0.14, STONE, 6)
      m.arch(c, 13.65, -0.78, -0.78, -0.5, 0, 0.14, STONE, 6)
    }
  }
  // The belfry, a step in on every side.
  const [a, b, d0, d1] = [u0 + 0.5, u1 - 0.5, WEST + 0.5, -0.5], y0 = LEDGE + 0.5
  for (const side of ['front', 'right', 'back', 'left'] as const) {
    const l = f.stand(m, side, a, b, d0, d1), u = l / 2, arch = 0.88
    lit(m, l, LEVELS, LEDGES, 2.6, 6, 0.8)
    pierced(m, 0, l, y0, EAVES, 0, BRICK, [{ u, w: arch * 2 }], [{ y0: y0 + 0.6, y1: 20.47 }], 0.8, () => (south ? VOID : LAMPLIT))
    spandrels(m, u, arch * 2, 20.47, arch, 0, 0.8, BRICK)
    quoins(m, l, y0, EAVES, 0.8)
    closer(m, 1, () => {
      m.box(u - arch - 0.32, u - arch, y0 + 0.6, 20.15, 0, 0.07, STONE)
      m.box(u + arch, u + arch + 0.32, y0 + 0.6, 20.15, 0, 0.07, STONE)
      m.arch(u, 20.45, arch, arch, 0.42, 0, 0.09, STONE, 8)
      for (const s of [-1, 1]) m.box(u + s * (arch + 0.2) - 0.36, u + s * (arch + 0.2) + 0.36, 20.12, 20.36, 0, 0.16, STONE)
    })
    closer(m, 2, () => { m.box(u - arch, u + arch, y0 + 1.5, y0 + 1.56, -0.3, -0.24, METAL); for (let k = -4; k <= 4; k += 1) m.box(u + k * 0.2 - 0.012, u + k * 0.2 + 0.012, y0 + 0.6, y0 + 1.5, -0.28, -0.255, METAL) })
    ledge(m, l, EAVES, 0.5, 0.62)
  }
  m.weather = null
  m.flood = { colour: [0.9, 0.7, 0.46], from: [EAVES], reach: 5 }
  f.hipped(m, a, b, d0, d1, EAVES + 0.6, 26.3, BLUE, 0.7)
  finial(m, f, [(a + b) / 2, (d0 + d1) / 2], 26.2, 0.8)
}

/** What ends towers and dome: a vase of lead on its foot, a ball, and the vane. */
function finial(m: Mason, f: Frame, at: Point, y: number, k: number): void {
  m.at(f.at(...at), f.at(at[0] + 1, at[1]))
  // From afar, the spindle in it.
  m.turned(0, 0, y, [[0.3 * k, 0], [0.3 * k, 3.2 * k], [0, 4 * k]], RIB, 4)
  closer(m, 1, () => m.turned(0, 0, y, ([[0.62, 0], [0.62, 0.4], [0.36, 0.7], [0.26, 1.5], [0.46, 2.1], [0.4, 2.7], [0.2, 3.1], [0.4, 3.5], [0.36, 3.95], [0, 4.2]] as Point[]).map(([r, h]): Point => [r * k, h * k]), RIB, 6))
  m.box(-0.03, 0.03, y + 4.1 * k, y + 4.1 * k + 1.3, -0.03, 0.03, METAL)
  m.box(-0.36, 0.36, y + 4.1 * k + 0.75, y + 4.1 * k + 0.82, -0.02, 0.02, METAL)
}

/** Between the towers: a door of blue wood in grey marble, a window over it, and the pediment with its cross. */
function portal(m: Mason, f: Frame): void {
  const l = f.stand(m, 'front', TOWER, W - TOWER, WEST, -BACK), c = l / 2, y = 15.9
  lit(m, l, [0], [y], 2.4, 3.4, 0.8)
  pierced(m, 0, l, 0, y, 0, STONE, [{ u: c, w: 1.8 }], [{ y0: 9.45, y1: 12.9 }], 0.45, () => STAINED)
  m.box(0, l, 0, 0.95, 0, 0.1, STONE)
  m.surround({ u: c, y0: 9.45, y1: 12.9, w: 1.8 }, 0.42, 0, 0.12, TRIM)
  closer(m, 1, () => { for (const s of [-1, 1]) for (const h of [9.1, 12.6]) m.box(c + s * 1.55 - 0.28, c + s * 1.55 + 0.28, h, h + 0.68, 0, 0.14, TRIM) })
  closer(m, 2, () => { for (const u of [-0.3, 0.3]) m.box(c + u - 0.03, c + u + 0.03, 9.45, 12.9, -0.42, -0.36, METAL); for (let h = 10; h < 12.8; h += 0.55) m.box(c - 0.9, c + 0.9, h - 0.025, h + 0.025, -0.42, -0.37, METAL) })
  for (const s of [-1, 1]) m.box(c + s * 1.98 - 0.42, c + s * 1.98 + 0.42, 0.2, 5.95, 0, 0.32, MARBLE)
  m.box(c - 2.4, c + 2.4, 5.95, 6.75, 0, 0.32, MARBLE)
  m.mould(c - 2.75, c + 2.75, 6.75, [[0.32, 0], [0.42, 0.12], [0.75, 0.24], [0.75, 0.42], [0, 0.5]], MARBLE, 0, 2)
  m.panel(c - 1.56, c + 1.56, 0.2, 5.95, 0.04, DOOR)
  closer(m, 1, () => { m.box(c - 0.04, c + 0.04, 0.2, 5.95, 0.04, 0.1, DOOR); m.panel(c + 0.35, c + 1.35, 0.2, 2.5, 0.06, VOID) })
  closer(m, 2, () => { for (const s of [-1, 1]) for (const [h0, h1] of [[2.75, 4.2], [4.35, 5.75]] as const) m.box(c + s * 0.8 - 0.55, c + s * 0.8 + 0.55, h0, h1, 0.04, 0.09, DOOR) })
  for (let i = 0; i < 2; i += 1) m.box(c - 3.2 + i * 0.35, c + 3.2 - i * 0.35, i * 0.1, (i + 1) * 0.1, 0, 1.3 - i * 0.4, STONE)
  ledge(m, l, y, 0.5, 0.3)
  m.pediment(0, l, y + 0.5, 3, 0, 0.3, TRIM, STONE)
  closer(m, 1, () => { m.box(c - 0.05, c + 0.05, 19.6, 21.9, -0.1, 0, METAL); m.box(c - 0.55, c + 0.55, 21.05, 21.15, -0.1, 0, METAL) })
}

/** Nave, chapels and the walls that brace them, each with its cap of tiles. */
function nave(m: Mason, f: Frame): void {
  const [n, s] = NAVE, end = ARMS[1], walls = [-11.8, -16.6, -21.9, -26.9], bays = [WEST, ...walls, end]
  const l = f.stand(m, 'left', -0.2, 5, end, WEST)
  lit(m, l, [0], [BAND], 4.6, 5, 1.1)
  pierced(m, 0, l, 0, BAND, 0, BRICK, bays.slice(1).map((d, i) => ({ u: (d + bays[i]!) / 2 - end, w: 0.8 })).reverse(), [{ y0: 8.8, y1: 10.3 }], 0.4, () => VOID)
  m.box(0, l, 0, 1.5, 0, 0.08, STONE)
  ledge(m, l, BAND, 0.6, 0.35)
  f.stand(m, 'right', 5, W + 0.4, -35.6, WEST)
  m.panel(0, 28.9, 4, BAND + 0.6, 0, BRICK)
  for (const [side, u0, u1] of [['left', n, n + 1], ['right', s - 1, s]] as const) { const along = f.stand(m, side, u0, u1, end, WEST); lit(m, along, [BAND], [HIGH], 5, 6); m.panel(0, along, 11, HIGH, 0, BRICK) }
  m.weather = null
  for (const [u0, u1] of [[-0.1, n], [s, W + 0.3]] as const) f.slope(m, [[u0, 11.7, WEST], [u1, 11.7, WEST], [u1, 11.7, end], [u0, 11.7, end]], LOW)
  for (const d of walls) for (const [u0, u1, y0, y1] of [[0.1, n, 14.7, 14.7], [s, W + 0.1, 14.7, 14.7]] as const) {
    for (const [side, a, b] of [['front', y0, y1], ['back', y1, y0]] as const) { const w = f.stand(m, side, u0, u1, d - 0.4, d + 0.4); m.quad([0, 11.4, 0], [w, 11.4, 0], [w, b, 0], [0, a, 0], BRICK) }
    for (const o of [-1, 1]) f.slope(m, [[u0 - 0.1, y0 - 0.02, d + o * 0.62], [u1 + 0.1, y1 - 0.02, d + o * 0.62], [u1 + 0.1, y1 + 0.75, d], [u0 - 0.1, y0 + 0.75, d]], TILE)
    closer(m, 1, () => { const side: Side = u0 < 1 ? 'left' : 'right'; f.stand(m, side, u0, u1, d - 0.4, d + 0.4); m.panel(0, 0.8, 11.4, 14.7, 0, BRICK) })
  }
  // As far in under the dome as its corners need, that are nobody else's; the arms too.
  f.gabledAcross(m, n, s, end - INTO, -BACK - 0.6, HIGH, RIDGE, TILE, 0.55)
  closer(m, 1, () => f.comb(m, [(n + s) / 2, RIDGE, end], [(n + s) / 2, RIDGE, -BACK - 0.6], TILE))
}

/** The arms of the crossing, each with a gable of brick, and the dome over them. */
function crossing(m: Mason, f: Frame): void {
  const [a, b] = ARMS, mid = (a + b) / 2
  m.flood = { colour: [0.95, 0.7, 0.44], from: [0, 12], reach: 6 }
  for (const [side, u0, u1, foot] of [['left', -0.4, 5, 0], ['right', 17, 23.4, 9]] as const) {
    const l = f.stand(m, side, u0, u1, a, b), c = l / 2
    lit(m, l, [0, BAND], [HIGH], 4.5, 5)
    if (foot) m.panel(0, l, foot, HIGH, 0, BRICK)
    else {
      pierced(m, 0, l, 0, HIGH, 0, BRICK, [{ u: c, w: 1.4 }], [{ y0: 11.6, y1: 13.8 }], 0.35, () => VOID)
      m.box(0, l, 0, 1.5, 0, 0.08, STONE)
      // The buttress by the sacristy's corner.
      m.box(2.4, 5.1, 0, 11.4, 0, 1, BRICK)
      closer(m, 1, () => m.surround({ u: c, y0: 11.6, y1: 13.8, w: 1.4 }, 0.2, 0, 0.07, STONE))
    }
    ledge(m, l, HIGH - 0.5, 0.5, 0.4)
    m.pediment(0, l, HIGH, RIDGE - HIGH - 0.45, 0, 0.35, TRIM, BRICK)
    for (const face of ['front', 'back'] as const) { const w = f.stand(m, face, u0, u1, a, b); m.panel(0, w, 11, HIGH, 0, BRICK) }
    m.weather = null
    f.gabled(m, foot ? u0 - INTO : u0 - 0.1, foot ? u1 : u1 + INTO, a, b, HIGH, RIDGE, TILE, 0.5)
    closer(m, 1, () => f.comb(m, [u0, RIDGE, mid], [u1, RIDGE, mid], TILE))
  }
  const corner = (r: number, k: number): Point => { const t = ((k + 0.5) * Math.PI) / 4, q = r / Math.cos(Math.PI / 8); return [CROSSING[0] + Math.sin(t) * q, CROSSING[1] + Math.cos(t) * q] }
  m.flood = { colour: [0.95, 0.72, 0.48], from: [HIGH], reach: 6 }
  for (let k = 0; k < 8; k += 1) {
    const l = m.at(f.at(...corner(R, k - 1)), f.at(...corner(R, k))), c = l / 2
    lit(m, l, [HIGH], [SPRING], 2.6, 6, 0.8)
    // Where the arms and the nave meet it, only what stands over their ridges.
    pierced(m, 0, l, HIGH, SPRING, 0, BRICK, [{ u: c, w: 1.3 }], [{ y0: 20.9, y1: 22.5 }], 0.4, () => (k % 3 ? VOID : LAMPLIT))
    spandrels(m, c, 1.3, 22.5, 0.6, 0, 0.4, BRICK, 6)
    for (const s of [0, 1]) m.box(s ? l - 0.45 : 0, s ? l : 0.45, HIGH, SPRING, 0, 0.08, WHITE)
    closer(m, 1, () => m.arch(c, 21.9, 0.65, 0.6, 0.2, 0, 0.06, WHITE, 6))
    m.mould(-0.2, l + 0.2, SPRING - 0.1, [[0, 0], [0.25, 0.12], [0.6, 0.3], [0.6, 0.48], [0, 0.5]], WHITE, 0, 2)
  }
  m.weather = null
  m.flood = { colour: [0.9, 0.74, 0.5], from: [SPRING - 1], reach: 7 }
  const rings = 4, reach = (t: number): number => (t < 1 ? (R + 0.6) * (0.12 + 0.88 * Math.cos(t * 1.45)) : 0.35), height = (t: number): number => (t < 1 ? SPRING + 0.4 + (TOP - SPRING - 0.4) * Math.sin(t * 1.5) : TOP + 0.2)
  for (let k = 0; k < 8; k += 1) for (let j = 0; j < rings; j += 1) {
    const t0 = j / rings, t1 = (j + 1) / rings, on = (r: number, t: number): Local => { const p = corner(reach(t), r); return [p[0], height(t), p[1]] }
    f.slope(m, [on(k - 1, t0), on(k, t0), on(k, t1), on(k - 1, t1)], BLUE, 0.5, 0.56)
    const e = on(k, t0), h = on(k, t1), n = ((k + 0.5) * Math.PI) / 4, x = Math.cos(n) * 0.17, z = -Math.sin(n) * 0.17
    closer(m, 1, () => f.slope(m, [[e[0] - x, e[1] + 0.12, e[2] - z], [e[0] + x, e[1] + 0.12, e[2] + z], [h[0] + x, h[1] + 0.12, h[2] + z], [h[0] - x, h[1] + 0.12, h[2] - z]], RIB, 0.5, 0.56))
  }
  finial(m, f, CROSSING, TOP - 0.15, 0.95)
}

/** Behind: the chancel, the sacristy along the lane and the parish's rooms to the south. */
function behind(m: Mason, f: Frame): void {
  m.flood = { colour: [0.85, 0.63, 0.4], from: [0], reach: 5 }
  const [a, b] = [-53.9, -43.3]
  let l = f.stand(m, 'left', -2, 5, a, b)
  lit(m, l, [0], [SACRISTY], 4.6, 5, 1.1)
  pierced(m, 0, l, 6.6, SACRISTY - 0.2, 0, BRICK, [1.8, 5, 8.1].map((u) => ({ u, w: 1 })), [{ y0: 8.6, y1: 10 }], 0.4, () => VOID)
  pierced(m, 0, l, 0, 6.6, 0, BRICK, [1.6, 7.7].map((u) => ({ u, w: 0.95 })), [{ y0: 3, y1: 4.6 }], 0.4, () => VOID)
  m.box(0, l, 0, 1.9, 0, 0.09, STONE)
  ledge(m, l, SACRISTY - 0.45, 0.6, 0.5)
  for (const [side, up] of [['back', 1], ['front', 0]] as const) { l = f.stand(m, side, -2, 5, a, b); m.quad([0, 0, 0], [l, 0, 0], [l, up ? SACRISTY : 14.8, 0], [0, up ? 14.8 : SACRISTY, 0], up ? WHITE : BRICK) }
  m.weather = null
  f.slope(m, [[-2.6, SACRISTY + 0.12, a - 0.25], [-2.6, SACRISTY + 0.12, b], [5, 15, b], [5, 15, a - 0.25]], TILE)
  for (const side of ['back', 'left', 'right'] as const) { l = f.stand(m, side, 5, 17.9, a, -44); m.panel(0, l, side === 'left' ? 11 : 0, 14.2, 0, BRICK) }
  f.hipped(m, 5, 17.9, a, -40, 14.3, 17.4, TILE, 0.4)
  // South of it nothing was seen but roofs: walls without a window.
  f.block(m, 17.9, 33.3, -52.8, -35.7, 0, 9.6, BRICK, ['right', 'back', 'front'])
  l = f.stand(m, 'right', 17.9, 33.3, -52.8, -35.7)
  m.box(0, l, 0, 1.2, 0, 0.08, STONE)
  ledge(m, l, 9.2, 0.4, 0.4)
  f.slope(m, [[23, 13.6, -35.6], [23, 13.6, -45], [33.9, 9.5, -45], [33.9, 9.5, -35.6]], TILE)
  f.slope(m, [[17.9, 11.6, -35.6], [17.9, 11.6, -45], [23, 13.6, -45], [23, 13.6, -35.6]], TILE)
  for (const [side, d] of [['front', -35.7], ['back', -45]] as const) { f.stand(m, side, 0, W, d, d); const g = (u: number): number => (side === 'front' ? u : W - u); for (const [p, q, y0, y1] of [[17.9, 23, 11.6, 13.6], [23, 33.3, 13.6, 9.7]] as const) { const [s, e] = side === 'front' ? [p, q] : [q, p], [h0, h1] = side === 'front' ? [y0, y1] : [y1, y0]; m.quad([g(s), 9.6, 0], [g(e), 9.6, 0], [g(e), h1, 0], [g(s), h0, 0], BRICK) } }
  f.gabledAcross(m, 21.5, 33.3, -52.9, -45, 9.6, 12.4, TILE, 0.5)
  f.stand(m, 'back', 21.5, 33.3, -52.8, -45)
  m.quad([0, 9.6, 0], [11.8, 9.6, 0], [5.9, 12.35, 0], [5.9, 12.35, 0], BRICK)
  f.slope(m, [[17.9, 9.7, -52.8], [21.5, 9.7, -52.8], [21.5, 9.7, -45], [17.9, 9.7, -45]], LOW)
}

export function bautista(m: Mason): void {
  const f = new Frame([224, 132.3], [237, 151.3])
  m.flood = { colour: [1, 0.76, 0.5], from: LEVELS, reach: 6.5 }
  tower(m, f, 0)
  m.flood = { colour: [1, 0.76, 0.5], from: LEVELS, reach: 6.5 }
  tower(m, f, W - TOWER)
  m.flood = { colour: [1, 0.78, 0.54], from: [0], reach: 7 }
  portal(m, f)
  m.flood = { colour: [0.95, 0.7, 0.44], from: [0, BAND], reach: 5.5 }
  nave(m, f)
  crossing(m, f)
  behind(m, f)
  m.weather = null
}
