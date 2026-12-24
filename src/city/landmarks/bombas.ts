/**
 * The doorway of the Huerto de las Bombas, brought to the Malecón: a wall of plain render by itself in the garden, with
 * its arch between two twisted columns and, over them, the arms of the house held by two lions and two wild men. Its
 * plan, from the aerial photograph; the rest, from photographs.
 */
import { type Mason, paint, type Paint, type Point } from './mason'
import { type Arm, closer, facing, limb, person, type Pose, ROUND, round, type Spot } from './sculpt'

const WALL = paint(0xa39a8c, 'plaster'), STONE = paint(0xbaa684), WORN = paint(0xb0a084, 'plaster')
const SPOT: Point = [-620.9, 188.2], HEADING = (75 * Math.PI) / 180
const FOOT = 2.65, TOP = 2.4, H = 7.3, DEEP = 2.2, HALF = 1.05, SPRING = 2.35

export function bombas(m: Mason): void {
  facing(m, SPOT, HEADING)
  m.flood = { colour: [0.62, 0.5, 0.34], from: [0, 4.2], reach: 6 }
  const wide = (y: number): number => FOOT + ((TOP - FOOT) * y) / H
  const n = 10, head = Array.from({ length: n + 1 }, (_, i): Point => { const a = Math.PI * (1 - i / n); return [Math.cos(a) * HALF, SPRING + Math.sin(a) * HALF] })
  // Both faces, and what is seen through between them.
  for (const f of [1, -1]) {
    const d = f > 0 ? 0 : -DEEP, face = (a: Point, b: Point, c: Point, e: Point): void => {
      const q = [a, b, c, e].map(([u, y]): Spot => [u, y, d]) as [Spot, Spot, Spot, Spot]
      if (f > 0) m.quad(q[0], q[1], q[2], q[3], WALL)
      else m.quad(q[1], q[0], q[3], q[2], WALL)
    }
    face([-wide(0), 0], [-HALF, 0], [-HALF, SPRING], [-wide(SPRING), SPRING])
    face([HALF, 0], [wide(0), 0], [wide(SPRING), SPRING], [HALF, SPRING])
    face([-wide(SPRING), SPRING], [-HALF, SPRING], [-HALF, H], [-wide(H), H])
    face([HALF, SPRING], [wide(SPRING), SPRING], [wide(H), H], [HALF, H])
    for (let i = 0; i < n; i += 1) face(head[i]!, head[i + 1]!, [head[i + 1]![0], H], [head[i]![0], H])
  }
  m.quad([-wide(0), 0, -DEEP], [-wide(0), 0, 0], [-wide(H), H, 0], [-wide(H), H, -DEEP], WALL)
  m.quad([wide(0), 0, 0], [wide(0), 0, -DEEP], [wide(H), H, -DEEP], [wide(H), H, 0], WALL)
  m.quad([-wide(H), H, 0], [wide(H), H, 0], [wide(H), H, -DEEP], [-wide(H), H, -DEEP], WALL)
  m.quad([-HALF, 0, 0], [-HALF, 0, -DEEP], [-HALF, SPRING, -DEEP], [-HALF, SPRING, 0], WALL, 0.5, 0.6)
  m.quad([HALF, 0, -DEEP], [HALF, 0, 0], [HALF, SPRING, 0], [HALF, SPRING, -DEEP], WALL, 0.5, 0.6)
  for (let i = 0; i < n; i += 1) m.quad([...head[i]!, -DEEP], [...head[i + 1]!, -DEEP], [...head[i + 1]!, 0], [...head[i]!, 0], WALL, 0.5, 0.5)
  // A step all round, and the frame of the arch.
  for (const s of [-1, 1]) {
    const [a, b] = s < 0 ? [-FOOT - 0.2, -HALF] : [HALF, FOOT + 0.2]
    m.block(a, b, 0, 0.18, -DEEP - 0.2, 0.75, STONE)
    m.box(s * HALF - (s < 0 ? 0.3 : 0), s * HALF + (s < 0 ? 0 : 0.3), 0.18, SPRING, 0, 0.12, STONE)
  }
  m.arch(0, SPRING, HALF, HALF, 0.3, 0, 0.14, STONE)
  for (const s of [-1, 1]) {
    const u = s * 1.72
    m.block(u - 0.32, u + 0.32, 0.18, 1.1, 0, 0.62, STONE)
    m.cornice(u - 0.34, u + 0.34, 1.02, 0.12, 0.06, STONE, 0.62)
    m.block(u - 0.28, u + 0.28, 3.25, 3.64, 0, 0.58, STONE)
    twisted(m, u, 0.32, 1.1, 3.27, 0.155, STONE)
  }
  m.block(-2.12, 2.12, 3.62, 4.02, -0.02, 0.5, STONE)
  m.cornice(-2.12, 2.12, 4.02, 0.24, 0.24, STONE, 0.5)
  arms(m)
}

/** A column that turns on itself as it climbs. From afar, its round heart. */
function twisted(m: Mason, u: number, d: number, y0: number, y1: number, r: number, p: Paint): void {
  m.turned(u, d, y0, [[r * 1.5, 0], [r * 1.5, 0.1], [r, 0.16], [r, y1 - y0 - 0.2], [r * 1.4, y1 - y0]], p, 8)
  limb(m, [u, y0, d], [u, y1, d], 0.13, 0.13, p, 4)
  const rows = 26, n = 7, low = y0 + 0.14, high = y1 - 0.16
  const at = (i: number, k: number): Spot => { const t = (i / rows) * ROUND * 4.5, a = (k / n) * ROUND; return [u + Math.cos(t) * 0.05 + Math.cos(a) * r, low + ((high - low) * i) / rows, d + Math.sin(t) * 0.05 + Math.sin(a) * r] }
  closer(m, 2, () => { for (let i = 0; i < rows; i += 1) for (let k = 0; k < n; k += 1) m.quad(at(i, k + 1), at(i, k), at(i + 1, k), at(i + 1, k + 1), p) })
}

/** The quarterings are only told by their frames. */
function arms(m: Mason): void {
  const y = 4.32, h = 1.62, w = 0.62
  m.box(-w, w, y, y + h, 0, 0.2, WORN)
  closer(m, 1, () => {
    // Scrolls that leave its corners.
    for (const k of [-1, 1]) { limb(m, [k * w, y + h - 0.12, 0.12], [k * 0.86, y + h + 0.16, 0.12], 0.1, 0.06, WORN, 5); limb(m, [k * w * 0.9, y + 0.1, 0.12], [0, y - 0.04, 0.14], 0.07, 0.1, WORN, 5) }
    for (const a of [-0.29, 0.29]) for (const b of [0.42, 1.15]) m.box(a - 0.2, a + 0.2, y + b - 0.28, y + b + 0.28, 0.2, 0.26, STONE)
    // The crown: a band that opens, and its points.
    m.quad([-0.5, y + h + 0.02, 0.3], [0.5, y + h + 0.02, 0.3], [0.62, y + h + 0.32, 0.36], [-0.62, y + h + 0.32, 0.36], WORN)
    for (const k of [-1, -0.5, 0, 0.5, 1]) limb(m, [k * 0.54, y + h + 0.26, 0.3], [k * 0.7, y + h + 0.56, 0.3], 0.13, 0.05, WORN, 5)
  })
  for (const s of [-1, 1]) {
    // The lion, up on its hind legs with its paws on the shield.
    limb(m, [s * 1.1, y + 0.42, 0.12], [s * 0.95, y + 1.05, 0.14], 0.16, 0.2, WORN)
    closer(m, 1, () => {
      for (const k of [0, 0.24]) {
        limb(m, [s * (1.16 - k), y + 0.46, 0.14 + k * 0.3], [s * (1.02 - k), y + 0.2, 0.2 + k * 0.3], 0.14, 0.07, WORN, 5)
        limb(m, [s * (1.02 - k), y + 0.22, 0.2 + k * 0.3], [s * (1.14 - k), y - 0.04, 0.16 + k * 0.3], 0.07, 0.055, WORN, 5)
      }
      limb(m, [s * 1.2, y + 0.4, 0.06], [s * 1.38, y + 0.9, 0.06], 0.045, 0.06, WORN, 5)
      limb(m, [s * 0.95, y + 0.95, 0.18], [s * 0.6, y + 0.85, 0.26], 0.08, 0.06, WORN, 5)
      m.turned(s * 0.98, 0.16, y + 1.02, [[0.1, 0], [0.24, 0.14], [0.24, 0.32], [0.1, 0.48], [0, 0.5]], WORN, 8, 0.15)
    })
    // The wild man, with his hands crossed before him.
    const pose: Pose = { h: 2.1, y: 4.28, u: s * 1.74, d: 0.22 }, hand: Arm = [[0.125, 0.8, 0], [0.18, 0.64, 0.03], [0.02, 0.58, 0.12]]
    person(m, WORN, { ...pose, arms: [[[-0.125, 0.8, 0], [-0.18, 0.64, 0.03], [-0.02, 0.61, 0.13]], hand] })
    round(m, pose, [[0.015, 0.76], [0.045, 0.84], [0.05, 0.9]], WORN, 7, 0.1, 1, -0.035)
    round(m, pose, [[0.075, 0.95], [0.08, 0.98], [0.04, 1.01], [0, 1.01]], WORN, 9)
  }
}
