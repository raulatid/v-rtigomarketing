/**
 * The cathedral: Jaime Bort's front to the west, the tower to the north and the
 * body behind. Measured on its plan and on frontal photographs; in its own
 * axes, `s` to the south and `n` out of the front, both from the tower's foot.
 */
import { angel, capital, cherub, clouds, rocaille, rosette, scroll, studded } from './carving'
import { OUT, SOUTH, TOWER_CLOCK } from './dials'
import { GLASS, type Flood, type Mason, paint, type Point, sides } from './mason'

const map = (s: number, n: number): Point => [OUT[0] * n + SOUTH[0] * s, OUT[1] * n + SOUTH[1] * s]

const STONE = paint(0xe0cda6), PALE = paint(0xeadcbc), DARK = paint(0x7d8690, 'plaster'), RED = paint(0x9c7460, 'plaster'), GOLD = paint(0xdcb793), ASHLAR = paint(0xcda686), RECESS = paint(0x6a5443, 'plaster')
const BRONZE = paint(0x4b4531, 'plaster'), ROOF = paint(0x9a8768), BLUE = paint(0x3b5a86, 'tile'), VOID = paint(0x0b0a0a, 'plaster'), YOKE = paint(0x2a1a1a, 'wood')

const FRONT: Flood = { colour: [1.2, 0.93, 0.6], from: [0, 18.8], reach: 12 }
/** The tower is lit cold, as it is on winter nights. */
const TOWER: Flood = { colour: [0.72, 0.8, 0.86], from: [0, 21, 40, 55.6, 73.4], reach: 13 }
const BODY: Flood = { colour: [0.7, 0.5, 0.3], from: [0], reach: 9 }

export function cathedral(m: Mason, plan: readonly Point[]): void {
  front(m)
  tower(m)
  body(m, plan)
}

// --- The front -----------------------------------------------------------------------------------
function front(m: Mason): void {
  const plane = 63, centre = 30.7, half = 19.4
  m.at(map(centre - half, plane), map(centre + half, plane))
  m.flood = FRONT
  const c = half, U = (o: number): number => c + o
  const dado = 4.9, spring = 15.2, first = 17.3, rail = 18.8

  /** An entablature that steps out over its columns. */
  const entablature = (o0: number, o1: number, y: number, h: number, d: number): void => {
    m.box(U(o0), U(o1), y, y + h * 0.45, 0, d, PALE)
    m.box(U(o0) + 0.1, U(o1) - 0.1, y + h * 0.45, y + h * 0.7, 0, d - 0.06, STONE)
    m.cornice(U(o0) - 0.1, U(o1) + 0.1, y + h * 0.62, h * 0.42, 0.8, PALE, d, true)
  }

  for (const k of [-1, 1]) {
    const O = (o: number): number => U(k * o), span = (a: number, b: number): [number, number] => k > 0 ? [O(a), O(b)] : [O(b), O(a)]
    // Side bay: door in dark marble, a saint in his niche over it and a window over the saint.
    const [l, r] = span(9.9, 19.4)
    m.wall(l, r, 0, first, 0, STONE, [
      { u: O(13.4), y0: 0, y1: 6.5, w: 2.9, depth: 0.8, back: BRONZE, joinery: null },
    ])
    for (const e of [-1, 1]) studded(m, O(13.4) + (e < 0 ? -1.4 : 0.03), O(13.4) + (e < 0 ? -0.03 : 1.4), 0.05, 6.5, -0.78, BRONZE, e)
    m.box(O(13.4) - 2.3, O(13.4) - 1.45, 0, 7.4, 0, 0.42, DARK)
    m.box(O(13.4) + 1.45, O(13.4) + 2.3, 0, 7.4, 0, 0.42, DARK)
    m.box(O(13.4) - 2.3, O(13.4) + 2.3, 6.5, 7.6, 0, 0.42, DARK)
    m.cornice(O(13.4) - 2.5, O(13.4) + 2.5, 7.4, 0.55, 0.5, DARK, 0.3)
    m.box(O(13.4) - 1.5, O(13.4) + 1.5, 7.95, 11.6, 0, 0.36, DARK)
    m.panel(O(13.4) - 0.75, O(13.4) + 0.75, 8.3, 11, 0.38, paint(0x54565b))
    m.statue(O(13.4), 8.3, 0.66, 2.35, PALE)
    m.cornice(O(13.4) - 1.7, O(13.4) + 1.7, 11.5, 0.4, 0.4, DARK, 0.3)
    for (const e of [-1, 1]) angel(m, O(13.4) + e * 1.15, 11.9, 1.5, 0.05, e, PALE)
    clouds(m, O(13.4), 12.3, 1.6, 0.7, 0.05, PALE, 6)
    m.disc(O(13.4), 14.7, 0.72, 0.06, GLASS, 0.3, 16)
    m.panel(O(13.4) - 0.72, O(13.4) + 0.72, 12.95, 14.7, 0.06, GLASS, 0.3)
    m.surround({ u: O(13.4), y0: 12.95, y1: 15.42, w: 1.44, arch: 0.72 }, 0.3, 0.02, 0.2, PALE)
    // End pilasters, in two depths.
    m.box(...span(15.7, 19.4), 0, dado, 0, 0.75, paint(0x8d8a86))
    for (const o of [16.4, 18.4]) m.pilaster(O(o), 1.5, dado, spring, 0.15, 0.5, PALE, 1.5)
    m.relief(O(17.4), 10.5, 0.7, 6, 0.3, STONE, 12)
    // The pair of columns, and two saints one above the other between them.
    m.box(...span(5.3, 10.3), 0, first, 0, 0.5, STONE)
    m.box(...span(5.1, 10.4), 0, dado - 0.4, 0, 2.15, DARK)
    for (const o of [6.2, 9.2]) { m.box(O(o) - 0.8, O(o) + 0.8, 0.9, 4, 2.15, 2.19, DARK, 0.86); rosette(m, O(o), 2.45, 0.42, 0.6, 2.19, DARK, false); m.palmette(O(o), 3.05, 0.6, 2.19, DARK, 5); m.relief(O(o), 1.5, 1, 0.5, 2.19, DARK) }
    m.cornice(Math.min(O(5), O(10.5)), Math.max(O(5), O(10.5)), dado - 0.5, 0.5, 0.25, paint(0x8d8a86), 2.1)
    for (const o of [6.2, 9.2]) { m.column(O(o), 1.4, dado, spring, 0.62, PALE, 24); m.pilaster(O(o), 1.1, dado, spring, 0.5, 0.2, STONE, 1.4) }
    for (const y of [5.9, 10.2]) {
      m.panel(O(7.7) - 0.7, O(7.7) + 0.7, y, y + 3.2, 0.52, paint(0x8a7a5e))
      m.arch(O(7.7), y + 3.2, 0.7, 0.7, 0.2, 0.5, 0.72, PALE)
      m.box(O(7.7) - 0.85, O(7.7) + 0.85, y - 0.4, y, 0.5, 1.15, PALE)
      m.statue(O(7.7), y, 0.95, 2.9, PALE)
    }
    entablature(...pair(k, 5.2, 10.3), spring, first - spring, 2.05)
    entablature(...pair(k, 10.3, 15.6), spring, first - spring, 0.4)
    entablature(...pair(k, 15.6, 19.5), spring, first - spring, 0.95)
    // Balustrade over the side bay, and the scroll that leans on the centre.
    m.balustrade(...span(10.5, 16), first, rail - first, 0.7, PALE, 2.7)
    m.box(...span(16, 19.3), first, rail, 0, 0.9, PALE)
    for (const o of [16.9, 18.4]) m.statue(O(o), rail, 0.45, 2.9, PALE)
    let before: Point = [15.4, rail]
    for (let i = 1; i <= 12; i += 1) {
      const t = i / 12, next: Point = [15.4 - t * 5.4, rail + 6.2 * t ** 2.1]
      const [a, b] = k > 0 ? [next, before] : [before, next]
      m.quad([O(a[0]), first, -0.2], [O(b[0]), first, -0.2], [O(b[0]), b[1], -0.2], [O(a[0]), a[1], -0.2], STONE)
      m.quad([O(a[0]), a[1] - 0.5, 0.1], [O(b[0]), b[1] - 0.5, 0.1], [O(b[0]), b[1], 0.1], [O(a[0]), a[1], 0.1], PALE)
      m.quad([O(a[0]), a[1], 0.1], [O(b[0]), b[1], 0.1], [O(b[0]), b[1], -1.4], [O(a[0]), a[1], -1.4], PALE)
      before = next
    }
    rosette(m, O(11.5), rail + 1.5, 0.95, 0.95, -0.18, PALE)
    angel(m, O(13.7), rail + 0.05, 2.9, -0.5, k, PALE)

    // Second order.
    m.box(...span(4.7, 9.9), first, 20.1, 0, 1.75, PALE)
    m.cornice(Math.min(O(4.6), O(10)), Math.max(O(4.6), O(10)), 19.8, 0.4, 0.25, PALE, 1.7)
    m.relief(O(7.3), 18.75, 3, 0.95, 1.76, PALE)
    m.box(...span(4.9, 9.6), 20.1, 28, 0, 0.45, STONE)
    for (const o of [5.7, 8.8]) { m.column(O(o), 1.1, 20.1, 26.5, 0.47, PALE, 20); m.pilaster(O(o), 0.9, 20.1, 26.5, 0.45, 0.16, STONE, 1) }
    m.panel(O(7.25) - 0.75, O(7.25) + 0.75, 20.5, 25, 0.47, paint(0x8a7a5e))
    m.arch(O(7.25), 25, 0.75, 0.75, 0.2, 0.45, 0.66, PALE)
    m.statue(O(7.25), 20.6, 0.95, 3.6, PALE)
    entablature(...pair(k, 4.8, 9.8), 26.5, 1.6, 1.6)
    // Quarter pediments that climb to the crown.
    let low: Point = [9.9, 28.1]
    for (let i = 1; i <= 10; i += 1) {
      const a = (i / 10) * Math.PI * 0.5, next: Point = [9.9 - Math.sin(a) * 5.1, 28.1 + (1 - Math.cos(a)) * 0 + Math.sin(a * 0.95) * 2.7]
      const [p, q] = k > 0 ? [next, low] : [low, next]
      m.quad([O(p[0]), 28, 0.6], [O(q[0]), 28, 0.6], [O(q[0]), q[1], 0.6], [O(p[0]), p[1], 0.6], STONE)
      m.quad([O(p[0]), p[1] - 0.45, 1.5], [O(q[0]), q[1] - 0.45, 1.5], [O(q[0]), q[1] + 0.1, 1.5], [O(p[0]), p[1] + 0.1, 1.5], PALE)
      m.quad([O(p[0]), p[1] + 0.1, 1.5], [O(q[0]), q[1] + 0.1, 1.5], [O(q[0]), q[1] + 0.1, -1.2], [O(p[0]), p[1] + 0.1, -1.2], PALE)
      m.quad([O(p[0]), p[1] - 0.45, 0.6], [O(q[0]), q[1] - 0.45, 0.6], [O(q[0]), q[1] - 0.45, 1.5], [O(p[0]), p[1] - 0.45, 1.5], PALE)
      low = next
    }
    m.relief(O(7), 29, 1.7, 1.2, 0.7, PALE, 10)
    angel(m, O(7), 29, 2.5, 0.3, k, PALE)
  }

  // The middle bay curves inwards from column to column.
  const bay = 5.3, deep = 2.2, steps = 12
  const curve = (t: number): Point => [U(-bay + 2 * bay * t), -deep * Math.sin(Math.PI * t) ** 0.8]
  const strip = (y0: number, y1: number, p = STONE, lift = 0): void => {
    for (let i = 0; i < steps; i += 1) {
      const [ua, da] = curve(i / steps), [ub, db] = curve((i + 1) / steps)
      m.quad([ua, y0, da + lift], [ub, y0, db + lift], [ub, y1, db + lift], [ua, y1, da + lift], p)
    }
  }
  const ledge = (y: number, h: number, out: number): void => {
    for (let i = 0; i < steps; i += 1) {
      const [ua, da] = curve(i / steps), [ub, db] = curve((i + 1) / steps)
      m.quad([ua, y, da], [ub, y, db], [ub, y + h * 0.4, db + out], [ua, y + h * 0.4, da + out], PALE)
      m.quad([ua, y + h * 0.4, da + out], [ub, y + h * 0.4, db + out], [ub, y + h, db + out], [ua, y + h, da + out], PALE)
      m.quad([ua, y + h, da + out], [ub, y + h, db + out], [ub, y + h, db], [ua, y + h, da], PALE)
    }
  }
  /** On the curve itself, `w` metres of it about `o`. */
  const bent = (o: number, w: number, draw: (u: number) => void): void => {
    const [a, b] = [o - w / 2, o + w / 2].map((x) => { const [u, d] = curve((x + bay) / (2 * bay)); return map(centre - half + u, plane + d) }) as [Point, Point]
    draw(m.at(a, b) / 2)
    m.at(map(centre - half, plane), map(centre + half, plane))
  }
  strip(0, 26.6)
  ledge(spring, 1, 0.5)
  ledge(first - 0.5, 0.7, 0.9)
  ledge(25.6, 0.8, 0.7)
  // The door of the Pardon.
  const back = -deep
  m.panel(U(-2.05), U(2.05), 0, 8.7, back + 0.48, VOID)
  for (const k of [-1, 1]) studded(m, U(k < 0 ? -2.05 : 0.02), U(k < 0 ? -0.02 : 2.05), 0.05, 8.7, back + 0.54, BRONZE, k)
  for (const k of [-1, 1]) {
    m.box(U(k * 2.55) - 0.5, U(k * 2.55) + 0.5, 0, 9.3, back, back + 0.95, DARK)
    m.box(U(k * 4.1) - 0.85, U(k * 4.1) + 0.85, 0, 4, back, back + 2.3, DARK)
    m.column(U(k * 4.1), back + 1.5, 4, 11.3, 0.46, RED, 14, 0)
    m.box(U(k * 4.1) - 0.8, U(k * 4.1) + 0.8, 11.3, 12.2, back, back + 2.3, DARK)
    m.cornice(U(k * 4.1) - 0.9, U(k * 4.1) + 0.9, 12, 0.5, 0.35, DARK, back + 2.2)
    m.statue(U(k * 4.1), 12.5, back + 1.4, 2.4, PALE)
    // Medallions along the curve, and garlands between the door and the columns.
    bent(k * 4.35, 1.1, (u) => { rosette(m, u, 9.6, 0.5, 0.72, 0.03, PALE); m.relief(u, 14.6, 0.9, 1.5, 0.03, PALE, 9) })
    bent(k * 2.6, 1.5, (u) => m.relief(u, 16.7, 1.5, 0.7, 0.05, PALE, 9))
  }
  m.box(U(-3), U(3), 8.7, 9.8, back, back + 1, DARK)
  m.arch(U(0), 9.8, 1.7, 1.5, 0.7, back, back + 1.15, DARK)
  // A slab of red marble under the arch, with the jar of lilies that is the chapter's sign.
  m.panel(U(-1.7), U(1.7), 9.8, 11.4, back + 0.7, DARK)
  m.box(U(-0.72), U(0.72), 9.8, 10.55, back + 0.7, back + 0.82, RED)
  m.disc(U(0), 10.55, 0.72, back + 0.82, RED, 0, 16)
  m.turned(U(0), back + 0.84, 9.9, [[0.16, 0], [0.09, 0.08], [0.24, 0.3], [0.2, 0.46], [0.12, 0.54], [0.18, 0.6]], RED, 10, 0, 0.6)
  m.palmette(U(0), 10.46, 0.62, back + 0.83, RED, 7)
  m.box(U(-1.6), U(1.6), 11.7, 16.9, back, back + 0.85, DARK)
  m.arch(U(0), 16.7, 1.2, 0.9, 0.55, back, back + 1, DARK)
  // The Holy Family on its clouds, and another cloud that closes the niche.
  clouds(m, U(0), 12.7, 3, 1.5, back + 0.82, PALE, 10)
  clouds(m, U(0), 16.2, 1.7, 1, back + 0.82, PALE, 7)
  m.statue(U(0), 13.2, back + 1.3, 2.7, PALE)
  for (const k of [-1, 1]) { m.statue(U(k * 0.8), 12.95, back + 1.15, 1.95, PALE); angel(m, U(k * 1.55), 11.8, 1.6, back + 0.95, k, PALE) }
  // The great window, and the carving that crowns it.
  m.panel(U(-1.25), U(1.25), 18.3, 22.7, back + 0.5, GLASS, 0.3)
  for (let u = -1.05; u < 1.2; u += 0.35) m.box(U(u) - 0.025, U(u) + 0.025, 18.3, 22.7, back + 0.5, back + 0.56, VOID)
  m.surround({ u: U(0), y0: 18.3, y1: 22.7, w: 2.5 }, 0.5, back + 0.3, 0.55, PALE)
  for (const k of [-1, 1]) { m.pilaster(U(k * 2.35), 0.5, 18.3, 23.2, back + 0.3, 0.4, PALE)
    // Saints in the curve at both sides, under a shell, and a garland that climbs over them.
    bent(k * 3.75, 1.5, (u) => { m.panel(u - 0.62, u + 0.62, 18.5, 21.2, 0.05, paint(0x8a7a5e)); m.arch(u, 21.2, 0.62, 0.62, 0.18, 0.02, 0.24, PALE); m.statue(u, 18.5, 0.5, 2.7, PALE); m.palmette(u, 21.85, 0.8, 0.05, PALE, 7); m.relief(u, 23.9, 0.75, 2, 0.04, PALE, 9) })
  }
  m.arch(U(0), 23.5, 2.2, 0.95, 0.3, back + 0.4, back + 1.25, PALE)
  for (const k of [-1, 1]) angel(m, U(k * 1.7), 24, 1.7, back + 0.9, k, PALE)
  clouds(m, U(0), 24.1, 1.7, 0.7, back + 0.7, PALE, 6)
  m.box(U(-0.09), U(0.09), 24.2, 25.4, back + 0.8, back + 1, PALE)
  for (const [y, w] of [[24.72, 0.42], [25.02, 0.3]] as const) m.box(U(-w), U(w), y, y + 0.16, back + 0.8, back + 1, PALE)

  // The shell over it: half a dome, with the Virgin in her cloud.
  const R = 4.7, y0 = 26.4, rays = 14, rings = 6
  const shell = (i: number, j: number): [number, number, number] => {
    const a = Math.PI * (1 - i / rays), b = (j / rings) * Math.PI * 0.5
    return [U(Math.cos(a) * R * Math.cos(b)), y0 + Math.sin(a) * R * Math.cos(b), -Math.sin(b) * 2.9 + 0.5 + (i % 2) * 0.12 * Math.cos(b)]
  }
  for (let i = 0; i < rays; i += 1) for (let j = 0; j < rings; j += 1) m.quad(shell(i, j), shell(i, j + 1), shell(i + 1, j + 1), shell(i + 1, j), STONE)
  m.arch(U(0), y0, R, R, 0.55, -0.6, 1.1, PALE, 20)
  clouds(m, U(0), 27.6, 3.4, 1.7, -1.75, PALE, 12)
  m.statue(U(0), 27.7, -1.2, 2.9, PALE)
  m.ring(U(0), 30.35, 0.36, 0.07, -1.3, -1.24, VOID)
  for (let i = 0; i < 12; i += 1) { const a = (i / 12) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), at = (r: number, w: number): readonly [number, number, number] => [U(c * r - s * w), 30.35 + s * r + c * w, -1.26]; m.quad(at(0.42, -0.03), at(i % 2 ? 0.66 : 0.8, 0), at(0.42, 0.03), at(0.42, 0.03), VOID) }
  // The crown: a wall that ends in one long curve.
  const top = (o: number): number => 34.9 - (o / 5.4) ** 2 * 1.5
  for (let i = 0; i < 16; i += 1) {
    const a = -5.4 + (i * 10.8) / 16, b = a + 10.8 / 16
    const under = (o: number): number => Math.abs(o) >= R + 0.5 ? 28 : y0 + Math.sqrt((R + 0.5) ** 2 - o * o)
    m.quad([U(a), under(a), 0.35], [U(b), under(b), 0.35], [U(b), top(b), 0.35], [U(a), top(a), 0.35], STONE)
    m.quad([U(a), top(a) - 0.8, 1.15], [U(b), top(b) - 0.8, 1.15], [U(b), top(b), 1.15], [U(a), top(a), 1.15], PALE)
    m.quad([U(a), top(a) - 0.8, 0.35], [U(b), top(b) - 0.8, 0.35], [U(b), top(b) - 0.8, 1.15], [U(a), top(a) - 0.8, 1.15], PALE)
    m.quad([U(a), top(a), 1.15], [U(b), top(b), 1.15], [U(b), top(b), -2.75], [U(a), top(a), -2.75], PALE)
    m.quad([U(b), 28, -2.75], [U(a), 28, -2.75], [U(a), top(a), -2.75], [U(b), top(b), -2.75], STONE)
  }
  for (const k of [-1, 1]) m.box(U(k * 5.05) - 0.4, U(k * 5.05) + 0.4, 28.4, 33.4, -2.75, 0.8, PALE)
  // The chapter's medallion, held up by two angels.
  rosette(m, U(0), 32.6, 0.95, 1.1, 0.38, PALE)
  for (const k of [-1, 1]) angel(m, U(k * 1.9), 31.5, 2.1, 0.38, k, PALE)
  m.box(U(-10), U(10), first, 28, -2.9, -2.65, STONE)
}
const pair = (k: number, a: number, b: number): [number, number] => k > 0 ? [a, b] : [-b, -a]

/** Two pairs of volutes and a palmette on a frame, or hanging under it. */
function crest(m: Mason, u: number, y: number, up: number): void {
  for (const e of [-1, 1]) { scroll(m, u + e * 0.52, y, 0.2, e > 0 ? Math.PI : 0, e * up, 0.06, GOLD); scroll(m, u + e * 0.2, y + 0.1 * up, 0.17, e > 0 ? 0 : Math.PI, -e * up, 0.06, GOLD) }
  m.palmette(u, up > 0 ? y + 0.14 : y - 0.5, 0.42, 0.06, GOLD, 5)
}
/** One scale of a plinth: a tile with a round foot. */
function carvedScale(m: Mason, u: number, y: number, r: number, d: number): void {
  m.quad([u, y - r, d + 0.05], [u + r, y, d + 0.02], [u, y + r, d], [u - r, y, d + 0.02], GOLD, 0, [1, 0.8, 0.5, 0.8])
}
// --- The tower ------------------------------------------------------------------------------------
function tower(m: Mason): void {
  m.flood = TOWER
  const cs = TOWER_CLOCK.south, cn = TOWER_CLOCK.out
  const faces = (h: number, draw: (length: number) => void): void => {
    const corners: Point[] = [map(cs - h, cn + h), map(cs + h, cn + h), map(cs + h, cn - h), map(cs - h, cn - h)]
    corners.forEach((a, i) => { draw(m.at(a, corners[(i + 1) % 4]!)) })
  }
  const crown = (l: number, y: number, h: number, out: number): void => {
    m.box(0, l, y - h * 1.1, y, 0, 0.16, GOLD)
    m.cornice(-out, l + out, y, h, out, GOLD, 0, true)
  }
  const twin = (c: number, y: number, h: number, w: number, d: number): void => {
    // Two lights, a shaft between them, columns at the sides and an entablature on top.
    m.panel(c - w / 2, c + w / 2, y, y + h * 0.72, d + 0.02, VOID)
    for (const k of [-1, 1]) {
      m.arch(c + (k * w) / 4, y + h * 0.72, w / 4 - 0.08, w / 4 - 0.08, 0.12, d, d + 0.2, GOLD)
      m.disc(c + (k * w) / 4, y + h * 0.72, w / 4 - 0.08, d + 0.02, VOID, 0.5, 14)
      m.column(c + k * (w / 2 + 0.5), d + 0.45, y - 0.3, y + h, 0.24, GOLD, 10, 0)
      m.box(c + k * (w / 2 + 0.5) - 0.4, c + k * (w / 2 + 0.5) + 0.4, y - 1.4, y - 0.3, d, d + 0.85, GOLD)
    }
    m.column(c, d + 0.2, y, y + h * 0.74, 0.13, PALE, 8, 0)
    m.box(c - w / 2 - 1, c + w / 2 + 1, y - 0.7, y - 0.3, d, d + 0.9, GOLD)
    m.cornice(c - w / 2 - 1, c + w / 2 + 1, y + h, 0.7, 0.6, GOLD, d + 0.45)
    m.relief(c, y + h + 1.2, w * 1.1, 1.1, d + 0.3, GOLD, 12)
    m.relief(c, y - 1.45, w * 0.9, 1, d + 0.05, GOLD)
  }

  // First body: carved pilasters in pairs, saints between them.
  faces(9.6, (l) => {
    const c = l / 2
    m.wall(0, l, 0, 21, 0, ASHLAR, [], 0.2)
    m.box(-0.25, l + 0.25, 0, 2.6, 0, 0.5, GOLD)
    m.cornice(-0.3, l + 0.3, 2.4, 0.5, 0.35, GOLD, 0.45)
    for (const k of [-1, 1]) {
      for (const o of [8.7, 5.4]) {
        m.pilaster(c + k * o, 1.15, 2.9, 19, 0, 0.42, GOLD, 0.16)
        capital(m, c + k * o, 1.15, 17.75, 1.05, 0.42, GOLD)
        for (let y = 4.6; y < 17.5; y += 1.5) m.relief(c + k * o, y, 0.62, 1.2, 0.42, GOLD, 6)
      }
      m.panel(c + k * 7.05 - 0.6, c + k * 7.05 + 0.6, 8.2, 11.4, 0.02, paint(0x6d5638))
      m.arch(c + k * 7.05, 11.4, 0.6, 0.6, 0.18, 0, 0.3, GOLD)
      m.statue(c + k * 7.05, 8.3, 0.4, 2.8, GOLD)
      crest(m, c + k * 7.05, 7.1, -1)
      crest(m, c + k * 7.05, 13.2, 1)
      rosette(m, c + k * 7.05, 15.6, 0.6, 0.78, 0, GOLD)
    }
    twin(c, 9.2, 5.2, 2.7, 0)
    for (let u = 0.6; u < l; u += 1.2) m.palmette(u, 19.78, 0.66, 0.1, GOLD, 5)
    crown(l, 21, 1.3, 1.1)
  })
  // Second.
  faces(9.2, (l) => {
    const c = l / 2
    m.wall(0, l, 22, 40, 0, ASHLAR, [], 0.2)
    for (const k of [-1, 1]) {
      for (const o of [8.5, 5.4]) { m.pilaster(c + k * o, 0.95, 22.4, 38.4, 0, 0.32, GOLD, 0.16); capital(m, c + k * o, 0.95, 37.3, 0.92, 0.32, GOLD) }
      m.panel(c + k * 6.95 - 0.55, c + k * 6.95 + 0.55, 28.4, 31.4, 0.02, paint(0x6d5638))
      m.arch(c + k * 6.95, 31.4, 0.55, 0.55, 0.16, 0, 0.26, GOLD)
      m.statue(c + k * 6.95, 28.5, 0.36, 2.5, GOLD)
      crest(m, c + k * 6.95, 33, 1)
      rosette(m, c + k * 6.95, 35.2, 0.5, 0.66, 0, GOLD)
    }
    twin(c, 28.2, 4.6, 2.5, 0)
    m.pediment(c - 2.3, c + 2.3, 33.6, 1.5, 0, 0.55, GOLD, GOLD)
    crown(l, 39.4, 1.2, 1.0)
  })
  // Third: the clock, in its rocaille over the double window.
  faces(TOWER_CLOCK.half, (l) => {
    const c = l / 2, { y, radius } = TOWER_CLOCK
    m.wall(0, l, 40.4, 54.2, 0, ASHLAR, [], 0.2)
    for (const k of [-1, 1]) {
      for (const o of [7.9, 5.1]) {
        m.pilaster(c + k * o, 1, 40.8, 52.8, 0, 0.36, GOLD, 0.16)
        capital(m, c + k * o, 1, 51.7, 0.94, 0.36, GOLD)
        // The shaft has a panel sunk in it.
        for (const e of [-0.3, 0.3]) m.box(c + k * o + e - 0.035, c + k * o + e + 0.035, 41.9, 51.2, 0.36, 0.41, GOLD)
      }
      // Between them a frame with its little window, and a crest on it.
      const u = c + k * 6.5
      m.surround({ u, y0: 45.7, y1: 48.2, w: 1.1 }, 0.17, 0, 0.14, GOLD)
      m.panel(u - 0.36, u + 0.36, 45.95, 46.7, 0.02, VOID)
      m.box(u - 0.85, u + 0.85, 45.45, 45.64, 0, 0.26, GOLD)
      crest(m, u, 48.6, 1)
    }
    // What the scaffolds left.
    for (const [o, h] of [[-3.4, 43.1], [-3.2, 45.6], [-3, 49.8], [3.3, 44.4]] as const) m.panel(c + o - 0.15, c + o + 0.15, h, h + 0.32, 0.02, VOID)
    // Two lights walled up but for their lower half, and a shaft of white marble before them.
    m.panel(c - 1.15, c + 1.15, 41.9, 45.3, 0.02, RECESS)
    m.panel(c - 1, c + 1, 41.9, 43.5, 0.04, VOID)
    m.disc(c, 43.5, 1, 0.03, VOID, 0.5, 16)
    for (const k of [-1, 1]) {
      m.disc(c + k * 0.575, 45.3, 0.5, 0.02, RECESS, 0.5, 12)
      m.arch(c + k * 0.575, 45.3, 0.46, 0.46, 0.16, 0, 0.26, GOLD)
      m.box(c + k * 1.28 - 0.13, c + k * 1.28 + 0.13, 41.2, 45.3, 0, 0.24, GOLD)
      m.pilaster(c + k * 1.9, 0.66, 41.2, 46.95, 0, 0.42, GOLD, 0.14)
      m.palmette(c + k * 1.9, 46.05, 0.5, 0.42, GOLD, 5)
      m.box(c + k * 1.9 - 0.45, c + k * 1.9 + 0.45, 46.9, 47.5, 0, 0.62, GOLD)
    }
    m.column(c, 0.3, 42, 45.35, 0.14, paint(0xf3eee4), 9, 0)
    m.balustrade(c - 1.45, c + 1.45, 41.05, 0.95, 0.5, GOLD, 2.9)
    m.box(c - 2.35, c + 2.35, 46.95, 47.45, 0, 0.4, GOLD)
    m.cornice(c - 2.4, c + 2.4, 47.35, 0.42, 0.5, GOLD, 0.36, true)
    // A jar of flowers under it.
    m.turned(c, 0.42, 45.85, [[0.03, 0], [0.1, 0.12], [0.24, 0.34], [0.2, 0.46], [0.27, 0.54]], GOLD, 8)
    m.palmette(c, 46.4, 0.55, 0.5, GOLD, 7)
    // The pediment is broken for an oval eye on a plinth of scales, and a child sits on each half.
    for (const k of [-1, 1]) {
      const O = (o: number): number => c + k * o
      let low: Point = [2.55, 47.75]
      for (let i = 1; i <= 5; i += 1) {
        const a = (i / 5) * 1.15, next: Point = [2.55 - (i / 5) * 1.4, 47.75 + Math.sin(a * 1.2) * 0.95], [p, q] = k > 0 ? [next, low] : [low, next]
        m.quad([O(p[0]), 47.7, 0.4], [O(q[0]), 47.7, 0.4], [O(q[0]), q[1], 0.4], [O(p[0]), p[1], 0.4], GOLD, 0, 0.7)
        m.quad([O(p[0]), p[1] - 0.05, 0.85], [O(q[0]), q[1] - 0.05, 0.85], [O(q[0]), q[1] + 0.2, 0.85], [O(p[0]), p[1] + 0.2, 0.85], GOLD, 0)
        m.quad([O(p[0]), p[1] + 0.2, 0.85], [O(q[0]), q[1] + 0.2, 0.85], [O(q[0]), q[1] + 0.2, 0], [O(p[0]), p[1] + 0.2, 0], GOLD, 0)
        m.quad([O(p[0]), p[1] - 0.05, 0.4], [O(q[0]), q[1] - 0.05, 0.4], [O(q[0]), q[1] - 0.05, 0.85], [O(p[0]), p[1] - 0.05, 0.85], GOLD, 0, 0.6)
        low = next
      }
      cherub(m, O(1.75), 48.45, 1.55, 0.35, k, GOLD)
      scroll(m, O(0.86), 47.98, 0.24, k > 0 ? 0 : Math.PI, k, 0.3, GOLD)
      m.quad(k > 0 ? [c, 47.75, 0.3] : [O(1), 47.75, 0.3], k > 0 ? [O(1), 47.75, 0.3] : [c, 47.75, 0.3], k > 0 ? [O(0.42), 48.7, 0.3] : [c, 48.7, 0.3], k > 0 ? [c, 48.7, 0.3] : [O(0.42), 48.7, 0.3], GOLD, 0, 0.85)
    }
    for (let j = 0; j < 4; j += 1) for (let i = 0; i < 4 - (j >> 1); i += 1) carvedScale(m, c + (i - (3 - (j >> 1)) / 2) * 0.27 + (j % 2) * 0.05, 48.5 - j * 0.19, 0.13, 0.3)
    rosette(m, c, 49.12, 0.72, 0.5, 0.24, GOLD, VOID)
    for (const k of [-1, 1]) scroll(m, c + k * 0.66, 48.68, 0.17, k > 0 ? Math.PI / 2 : Math.PI / 2, -k, 0.28, GOLD)
    // Its dial and what tells the time on it are in `../clocks.ts`.
    rocaille(m, c, y, radius, 0, GOLD)
    crown(l, 53.6, 1.0, 1.1)
    for (const k of [-1, 1]) for (const o of [7.9, 5.1]) m.box(c + k * o - 0.55, c + k * o + 0.55, 52.8, 53.6, 0, 0.42, GOLD)
    m.balustrade(-0.4, l + 0.4, 54.7, 1.35, 0.6, GOLD, 3)
  })
  const deck = 54.7
  m.slab([map(cs - 9.4, cn + 9.4), map(cs + 9.4, cn + 9.4), map(cs + 9.4, cn - 9.4), map(cs - 9.4, cn - 9.4)], deck, ROOF)

  // The four conjuring chapels at the corners, against storms.
  for (const ks of [-1, 1]) for (const kn of [-1, 1]) {
    const s0 = cs + ks * 6.7, n0 = cn + kn * 6.7, h = 1.95
    const corners: Point[] = [map(s0 - h, n0 + h), map(s0 + h, n0 + h), map(s0 + h, n0 - h), map(s0 - h, n0 - h)]
    corners.forEach((a, i) => {
      const l = m.at(a, corners[(i + 1) % 4]!)
      m.wall(0, l, deck, 61.6, 0, GOLD, [{ u: l / 2, y0: deck + 1.6, y1: 60.1, w: 1.9, arch: 0.95, depth: 0.6, back: VOID, joinery: null }], 0.2)
      m.arch(l / 2, 59.15, 0.95, 0.95, 0.2, 0, 0.16, GOLD)
      m.palmette(l / 2, 60.2, 0.42, 0.16, GOLD, 5)
      m.balustrade(l / 2 - 1.2, l / 2 + 1.2, deck + 0.6, 1, 0.14, GOLD, 2.4)
      for (const u of [0.35, l - 0.35]) m.pilaster(u, 0.5, deck, 61.4, 0, 0.16, GOLD, 0.5)
      m.cornice(-0.4, l + 0.4, 61.4, 0.7, 0.45, GOLD)
      // A concave spire in courses that step back, where the snow holds.
      const top = 67.6, courses = 9
      let w0 = 0.25, y0 = 62.1
      for (let j = 1; j <= courses; j += 1) {
        const t = j / courses, w1 = 0.25 + (l / 2 - 0.55) * (1 - (1 - t) ** 1.7), y1 = 62.1 + (top - 62.1) * t
        m.quad([w0, y0, -w0], [l - w0, y0, -w0], [l - w0, y1, -w0], [w0, y1, -w0], GOLD, 0)
        m.quad([w0, y1, -w0], [l - w0, y1, -w0], [l - w1, y1, -w1], [w1, y1, -w1], GOLD, 0)
        w0 = w1
        y0 = y1
      }
      m.turned(0.05, -0.05, 62.1, [[0.2, 0], [0.12, 0.12], [0.3, 0.42], [0.26, 0.62], [0.12, 0.7], [0.2, 0.86], [0, 1.1]], GOLD, 7)
    })
    // The four saints of Cartagena, one on each.
    m.at(map(s0, n0), map(s0 + 1, n0))
    m.turned(0, 0, 67.4, [[0.3, 0], [0.46, 0.2], [0.4, 0.5]], GOLD, 8)
    m.statue(0, 67.9, 0, 1.9, GOLD)
  }
  // The bells.
  faces(5.3, (l) => {
    const c = l / 2
    m.wall(0, l, deck, 72.4, 0, ASHLAR, [
      { u: c - 3.55, y0: 60, y1: 64.6, w: 1.5, arch: 0.75, depth: 0.7, back: VOID, joinery: null },
      { u: c, y0: 58.8, y1: 67, w: 3, arch: 1.5, depth: 1, back: VOID, joinery: null },
      { u: c + 3.55, y0: 60, y1: 64.6, w: 1.5, arch: 0.75, depth: 0.7, back: VOID, joinery: null },
    ])
    m.arch(c, 65.5, 1.5, 1.5, 0.4, 0, 0.3, GOLD)
    m.cornice(-0.2, l + 0.2, 57.8, 0.5, 0.35, GOLD)
    // Each bell under its yoke of dark wood.
    m.turned(c, -0.55, 60.2, [[1.05, 0], [0.98, 0.3], [0.72, 1.1], [0.6, 1.9], [0.3, 2.3], [0, 2.35]], paint(0x5b4a2c, 'plaster'), 12)
    m.box(c - 0.95, c + 0.95, 62.6, 63.9, -0.8, -0.3, YOKE)
    m.box(c - 0.45, c + 0.45, 63.9, 64.7, -0.8, -0.3, YOKE)
    m.railing(c - 1.7, c + 1.7, 58.8, 1.05, 0, 0.35, paint(0x15181b, 'rail'))
    m.box(c - 1.8, c + 1.8, 58.3, 58.8, 0, 0.45, GOLD)
    for (const o of [-4.85, -2.3, 2.3, 4.85]) { m.pilaster(c + o, 0.75, 58.4, 70.8, 0, 0.3, GOLD, 0.14); capital(m, c + o, 0.75, 69.85, 0.8, 0.3, GOLD) }
    for (const k of [-1, 1]) {
      const u = c + k * 3.55
      m.arch(u, 63.85, 0.75, 0.75, 0.2, 0, 0.16, GOLD)
      m.turned(u, -0.4, 60.9, [[0.5, 0], [0.45, 0.2], [0.33, 0.65], [0.26, 0.95], [0, 1.1]], paint(0x5b4a2c, 'plaster'), 9)
      m.box(u - 0.5, u + 0.5, 62, 62.8, -0.6, -0.2, YOKE)
      m.balustrade(u - 0.95, u + 0.95, 59.2, 0.9, 0.12, GOLD, 1.9)
      // A smaller light over it, with its iron balcony.
      m.panel(u - 0.42, u + 0.42, 66, 67.5, 0.02, VOID)
      m.disc(u, 67.5, 0.42, 0.02, VOID, 0.5, 12)
      m.arch(u, 67.5, 0.42, 0.42, 0.14, 0, 0.12, GOLD)
      m.railing(u - 0.65, u + 0.65, 66, 0.8, 0, 0.3, paint(0x15181b, 'rail'))
      m.relief(u, 68.5, 1.3, 0.5, 0.05, GOLD)
      m.relief(u, 65.6, 1.3, 0.4, 0.05, GOLD)
    }
    // Our Lady of Succour in her medallion.
    rosette(m, c, 69, 0.78, 0.92, 0.06, GOLD, false)
    m.statue(c, 68.45, 0.16, 1.05, GOLD)
    for (const e of [-1, 1]) { scroll(m, c + e * 1.05, 68.4, 0.3, e > 0 ? Math.PI : 0, e, 0.06, GOLD); scroll(m, c + e * 0.95, 69.75, 0.24, e > 0 ? Math.PI : 0, -e, 0.06, GOLD) }
    crown(l, 71.8, 0.9, 0.9)
    m.balustrade(-0.3, l + 0.3, 72.7, 1.1, 0.5, GOLD, 2.6)
  })
  // Drum, dome, lantern and the cross at ninety-three metres.
  const corners = 8, r = 4.75
  for (let i = 0; i < corners; i += 1) {
    const at = (k: number): Point => { const a = ((k + 0.5) / corners) * Math.PI * 2; return map(cs + Math.sin(a) * r, cn + Math.cos(a) * r) }
    const l = m.at(at(i), at(i + 1))
    m.wall(0, l, 72.6, 79, 0, ASHLAR, [{ u: l / 2, y0: 74.2, y1: 77.4, w: 1.3, arch: 0.65, depth: 0.5, back: VOID, joinery: null }])
    m.pilaster(0, 0.6, 72.6, 78.6, -0.08, 0.3, GOLD, 0.6)
    m.cornice(-0.3, l + 0.3, 78.6, 0.7, 0.55, GOLD)
  }
  m.at(map(cs, cn), map(cs + 1, cn))
  m.turned(0, 0, 79.2, [[4.7, 0], [4.65, 0.8], [4.3, 2.2], [3.6, 3.7], [2.6, 4.9], [1.5, 5.6], [1.3, 5.7]], GOLD, 24, 0.05)
  for (let k = 0; k < 8; k += 1) {
    const a = (k / 8) * Math.PI * 2
    m.turned(Math.cos(a) * 3.95, Math.sin(a) * 3.95, 81.4, [[0, 0], [0.5, 0.3], [0.5, 0.9], [0, 1.2]], VOID, 6)
  }
  m.turned(0, 0, 84.8, [[1.5, 0], [1.5, 0.3], [1.05, 0.4], [1.0, 3], [1.35, 3.1], [1.35, 3.4], [1.0, 3.7], [0.75, 4.4], [0.3, 5], [0.16, 5.3], [0.36, 5.6], [0.36, 5.9], [0.07, 6.2], [0.05, 8.2], [0, 8.2]], GOLD, 10)
  m.box(-0.5, 0.5, 92.1, 92.25, -0.05, 0.05, paint(0x2c2c2e, 'iron'))
}

// --- The body --------------------------------------------------------------------------------------
function body(m: Mason, plan: readonly Point[]): void {
  m.flood = BODY
  const low = 11.8, ring = plan.filter((p, i) => { const q = plan[(i + 1) % plan.length]!; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 1.1 })
  for (const [a, b] of sides(ring)) {
    // The tower and the front stand on their own.
    const mid: Point = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], n = mid[0] * OUT[0] + mid[1] * OUT[1], s = mid[0] * SOUTH[0] + mid[1] * SOUTH[1]
    if (n > 58 && s > 10 && s < 51) continue
    const l = m.at(a, b)
    const bays = Math.max(1, Math.round(l / 6.4))
    m.wall(0, l, 0, low, 0, STONE, l > 4 ? Array.from({ length: bays }, (_, i) => ({ u: ((i + 0.5) * l) / bays, y0: 6.4, y1: 8.9, w: 1.1, arch: 0.55, depth: 0.5 })) : [])
    m.box(0, l, 0, 1.6, 0, 0.22, STONE)
    m.cornice(-0.3, l + 0.3, low - 0.6, 0.9, 0.7, STONE, 0, l > 6)
    m.back(0, l, low, low + 0.3, -0.03, STONE)
    if (l > 5) {
      for (let i = 0; i <= bays; i += 1) {
        const u = Math.min(l - 0.45, Math.max(0.45, (i * l) / bays))
        m.box(u - 0.45, u + 0.45, 0, low - 0.6, 0, 0.55, STONE)
        m.turned(u, -0.1, low + 0.3, [[0.42, 0], [0.42, 1.3], [0.55, 1.4], [0.3, 1.9], [0, 3.6]], STONE, 8, 0.12)
      }
      m.balustrade(0.5, l - 0.5, low + 0.3, 1.1, 0.1, STONE, l / bays)
    }
  }
  m.slab(ring, low, ROOF)
  const hall = (s0: number, s1: number, n0: number, n1: number, top: number, bay: number): void => {
    const corners: Point[] = [map(s0, n1), map(s1, n1), map(s1, n0), map(s0, n0)]
    corners.forEach((a, i) => {
      const l = m.at(a, corners[(i + 1) % 4]!), count = Math.max(1, Math.round(l / bay))
      m.wall(0, l, low - 0.5, top, 0, STONE, Array.from({ length: count }, (_, k) => ({ u: ((k + 0.5) * l) / count, y0: top - 6, y1: top - 2, w: 1.5, arch: 0.8, depth: 0.5 })))
      for (let k = 0; k <= count; k += 1) { const u = (k * l) / count; m.box(u - 0.5, u + 0.5, low, top - 0.5, 0, 0.8, STONE); m.turned(u, 0.2, top + 0.3, [[0.45, 0], [0.45, 1.1], [0.6, 1.2], [0, 3.3]], STONE, 8, 0.12) }
      m.cornice(-0.3, l + 0.3, top - 0.6, 0.9, 0.7, STONE)
      m.back(0, l, top, top + 0.3, -0.03, STONE)
      const slope = Math.min(l, 16) * 0.5
      if (i % 2) m.quad([0, top + 0.2, 0], [l, top + 0.2, 0], [l, top + 3, -slope], [0, top + 3, -slope], paint(0x9b6a48, 'tile'))
      else m.quad([0, top + 0.2, 0], [l, top + 0.2, 0], [l / 2, top + 3, 0], [l / 2, top + 3, 0], STONE)
    })
  }
  hall(23, 38.6, -16, 60, 21.5, 7)
  hall(11.5, 50, 2, 17, 21.5, 7)
  // The apse, eight-sided, and the lantern over the crossing.
  const drum = (s: number, n: number, r: number, y0: number, y1: number, dome: number, tiles = BLUE): void => {
    const at = (k: number): Point => { const a = ((k + 0.5) / 8) * Math.PI * 2; return map(s + Math.sin(a) * r, n + Math.cos(a) * r) }
    for (let i = 0; i < 8; i += 1) {
      const l = m.at(at(i), at(i + 1))
      m.wall(0, l, y0, y1, 0, STONE, [{ u: l / 2, y0: y1 - Math.min(4.4, (y1 - y0) * 0.7), y1: y1 - 1, w: Math.min(1.4, l * 0.4), arch: Math.min(0.7, l * 0.2), depth: 0.4 }])
      m.cornice(-0.2, l + 0.2, y1 - 0.3, 0.6, 0.5, STONE)
    }
    m.at(map(s, n), map(s + 1, n))
    m.turned(0, 0, y1 + 0.2, [[r * 0.98, 0], [r * 0.9, dome * 0.4], [r * 0.66, dome * 0.72], [r * 0.3, dome * 0.94], [r * 0.16, dome], [r * 0.16, dome + 1.4], [r * 0.22, dome + 1.5], [0.04, dome + 2.4], [0, dome + 3.4]], tiles, 24, 0.03)
  }
  drum(30.7, -17, 9, low - 0.5, 19.6, 3.2, paint(0x9b6a48, 'tile'))
  drum(30.7, 9.5, 6.2, 21, 28.4, 5)
  // The two blue domes that flank the front.
  drum(7.4, 53, 4.6, low - 0.5, 14.6, 3.8)
  drum(54, 53, 4.6, low - 0.5, 14.6, 3.8)
}
