/**
 * The room of the bells: dressed stone on its four fronts, the spiral stair standing in the middle like a tree with the ribs of the
 * vault for branches, shells in the corners, iron from wall to wall and a bench at the foot. Its measures are those of the tower as
 * it stands in the city (`../landmarks/cathedral.ts`); its shape, that of the photographs of the real one.
 */
import type { Turns } from '../turns'
import { FRONTS, type Front, OPENINGS, ROOM } from './belfryBells'
import type { Clay, Vec3 } from './belfryClay'

const { floor, half, outer, column, top } = ROOM, { great, low, high } = OPENINGS
const { PI, sin, cos, abs, max, min, hypot, sqrt } = Math

interface Hole { u: number; half: number; y0: number; spring: number; steps: number }
/** Where the walls are cut: the great opening, two aside and two over them. `fine`: of how many pieces its arches are. */
const holes = (fine: number): Hole[] => [
  { ...great, steps: 8 * fine }, ...[-1, 1].flatMap((k) => [{ ...low, u: k * low.u, steps: 4 * fine }, { ...high, u: k * high.u, steps: 3 * fine }]),
]
const archOf = ({ u, half: h, spring }: Hole, at: number): number => spring + sqrt(max(0, h * h - (at - u) * (at - u)))
/** Where an arch is cut, so that its pieces are as long as each other. */
const cuts = (hole: Hole): number[] => Array.from({ length: hole.steps + 1 }, (_, i) => hole.u - cos((i / hole.steps) * PI) * hole.half)

/** Metres of wall before this front, and how tall a course of its strips is. */
const runOf = (front: Front): number => front * 8.9, eachOf = (fine: 1 | 2): number => (fine > 1 ? 0.55 : 1.1)

export function* buildRoom(clay: Clay, fine: 1 | 2): Turns<void> {
  // What hides the rest goes first: the card does not work out twice what the stair covers.
  stair(clay, fine)
  yield
  for (const [front, { out, right }] of FRONTS.entries()) {
    // Along to the right of whoever looks out, up, and towards them.
    for (const part of [trim, openings, wall]) {
      clay.within([0, 0, 0], [right[0], 0, right[1]], [0, 1, 0], [-out[0], 0, -out[1]], () => part(clay, front as Front, fine))
      yield
    }
  }
  vault(clay, fine)
  yield
  ground(clay, fine)
  yield
  irons(clay)
}

/** One front, seen from inside: `z` is minus the distance from the axis. First the stone between the holes, in strips as wide as the pieces of their arches. */
function wall(clay: Clay, front: Front, fine: 1 | 2): void {
  const cut = holes(fine), run = runOf(front)
  clay.matter = 'ashlar'
  const lines = new Set<number>([floor, top])
  for (const { y0, spring } of cut) lines.add(y0).add(spring)
  const each = eachOf(fine)
  for (let y = floor + each; y < top - 0.2; y += each) if (![...lines].some((one) => abs(one - y) < each * 0.3)) lines.add(y)
  const levels = [...lines].sort((a, b) => a - b), edges = new Set<number>([-half, half, -2.15, 2.15])
  for (const hole of cut) for (const u of cuts(hole)) edges.add(+u.toFixed(5))
  const strips = [...edges].sort((a, b) => a - b).filter((u, i, all) => !i || u - all[i - 1]! > 1e-4)
  const patch = (u0: number, u1: number, a0: number, a1: number, b0: number, b1: number): void => {
    const n: Vec3 = [0, 0, 1], i = clay.vertex([u0, a0, -half], n, run + u0, a0 - floor), j = clay.vertex([u1, a1, -half], n, run + u1, a1 - floor), k = clay.vertex([u1, b1, -half], n, run + u1, b1 - floor), l = clay.vertex([u0, b0, -half], n, run + u0, b0 - floor)
    if (a1 < b1) clay.face(i, j, k)
    if (a0 < b0) clay.face(i, k, l)
  }
  for (let s = 0; s + 1 < strips.length; s += 1) {
    const u0 = strips[s]!, u1 = strips[s + 1]!, mid = (u0 + u1) / 2, over = cut.filter((hole) => abs(mid - hole.u) < hole.half)
    for (let y = 0; y + 1 < levels.length; y += 1) {
      const y0 = levels[y]!, y1 = levels[y + 1]!, middle = (y0 + y1) / 2
      if (over.some((hole) => middle > hole.y0 && middle < hole.spring)) continue
      const arch = over.find((hole) => middle > hole.spring && middle < hole.spring + hole.half * 1.6)
      if (!arch) { patch(u0, u1, y0, y0, y1, y1); continue }
      // Over the arch, as much of it as shows between these two heights.
      const a0 = max(y0, min(y1, archOf(arch, u0))), a1 = max(y0, min(y1, archOf(arch, u1)))
      if (a0 < y1 || a1 < y1) patch(u0, u1, a0, a1, y1, y1)
    }
  }
}

/** What is seen inside each hole: its cheeks, its arch and its sill. */
function openings(clay: Clay, front: Front, fine: 1 | 2): void {
  const cut = holes(fine), run = runOf(front), each = eachOf(fine)
  for (const hole of cut) {
    const { u, half: h, y0, spring } = hole, wide = hole === cut[0], deep = fine > 1 ? [half, half + 0.4, outer + 0.02] : [half, outer + 0.02], tall = max(1, Math.round((spring - y0) / (each * 1.2)))
    clay.matter = 'ashlar'
    for (const k of [-1, 1]) clay.net(deep.length - 1, tall, (i, j) => ({ p: [u + k * h, y0 + ((spring - y0) * j) / tall, -deep[i]!], u: run + u + k * (h + half - deep[i]!), v: y0 - floor + ((spring - y0) * j) / tall }), k > 0)
    clay.net(deep.length - 1, hole.steps, (i, j) => { const a = (j / hole.steps) * PI; return { p: [u + cos(a) * h, spring + sin(a) * h, -deep[i]!], u: run + a * h * 1.2, v: deep[i]! - half + (wide ? 0 : 20) } }, true)
    clay.matter = wide ? 'floor' : 'moulding'
    if (!wide) clay.quad([u - h, y0, -half + 0.05], [u + h, y0, -half + 0.05], [u + h, y0, -outer], [u - h, y0, -outer], [run + u, 0])
    else { clay.box(u - h, u + h, floor, floor + 0.16, -outer - 0.05, -half - 0.12, 'xXy') }
    // Its arch, standing out of the wall.
    clay.matter = 'moulding'
    const band = wide ? 0.34 : 0.18, proud = wide ? 0.09 : 0.06, ring = wide || fine > 1 ? [[0, 0], [0, proud], [band * 0.45, proud], [band * 0.5, proud * 0.55], [band, proud * 0.55], [band, 0]] as const : [[0, 0], [0, proud], [band, proud], [band, 0]] as const
    clay.net(ring.length - 1, hole.steps, (i, j) => { const a = PI - (j / hole.steps) * PI, [far, z] = ring[i]!; return { p: [u + cos(a) * (h + far), spring + sin(a) * (h + far), -half + z], u: a * h, v: far + z } }, true)
    // What it springs from.
    if (wide || fine > 1) for (const k of [-1, 1]) {
      const x = u + k * h, w = wide ? 0.5 : 0.2, [a, b] = k > 0 ? [x - (wide ? 0.07 : 0.04), x + w] : [x - w, x + (wide ? 0.07 : 0.04)]
      clay.box(a, b, spring - (wide ? 0.3 : 0.14), spring - 0.09, wide ? -outer : -half - 0.02, -half + 0.12)
      clay.box(a - 0.04, b + 0.04, spring - 0.09, spring + 0.01, wide ? -outer : -half - 0.02, -half + 0.17)
    }
  }
}

/** What is laid against it: flat pillars between the holes, with a sunk panel; its cornice, its bench and its railing. */
function trim(clay: Clay, front: Front, fine: 1 | 2): void {
  const run = runOf(front)
  for (const k of [-1, 1]) {
    const c = k * 2.17, w = 0.42
    clay.matter = 'ashlar'
    clay.box(c - w, c + w, floor + 0.62, 68.05, -half, -half + 0.07, 'zyY')
    clay.matter = 'moulding'
    for (const e of [-1, 1]) clay.box(c + e * (w - 0.055) - 0.055, c + e * (w - 0.055) + 0.055, floor + 0.75, 67.9, -half + 0.07, -half + 0.105, 'z')
    clay.box(c - w + 0.11, c + w - 0.11, floor + 0.75, floor + 0.87, -half + 0.07, -half + 0.105, 'zxX')
    clay.box(c - w + 0.11, c + w - 0.11, 67.78, 67.9, -half + 0.07, -half + 0.105, 'zxX')
    clay.box(c - w - 0.05, c + w + 0.05, floor + 0.45, floor + 0.62, -half, -half + 0.12, 'z')
  }
  // --- The cornice, all the way round ---
  clay.matter = 'moulding'
  const edge = [[0, 68.02], [0.09, 68.04], [0.09, 68.14], [0.16, 68.24], [0.2, 68.3], [0.29, 68.33], [0.29, 68.42], [0, 68.47]] as const
  const pieces = 4 * fine
  clay.net(pieces, edge.length - 1, (i, j) => { const [z, y] = edge[j]!, u = -(half - z) + ((half - z) * 2 * i) / pieces; return { p: [u, y, -half + z], u: run + u, v: y - 68 + z } })
  // --- The bench at its foot, on both sides of the great opening ---
  for (const k of [-1, 1]) {
    const [a, b] = k > 0 ? [1.62, half] : [-half, -1.62], shape = [[0.36, 0], [0.36, 0.36], [0.4, 0.38], [0.4, 0.46], [0.37, 0.48], [0, 0.48]] as const
    clay.net(4, shape.length - 1, (i, j) => { const [z, y] = shape[j]!, u = a + ((b - a) * i) / 4; return { p: [u, floor + y, -half + z], u: run + u, v: y - z } })
    const end = k * 1.62
    clay.quad(...(k > 0 ? [[end, floor, -half], [end, floor, -half + 0.38], [end, floor + 0.47, -half + 0.38], [end, floor + 0.47, -half]] : [[end, floor, -half + 0.38], [end, floor, -half], [end, floor + 0.47, -half], [end, floor + 0.47, -half + 0.38]]) as [Vec3, Vec3, Vec3, Vec3], [0, 0])
  }
  // --- The railing one leans on, over the square: pickets with a knob, and a rail worn by hands ---
  clay.matter = 'iron'
  const z = -outer + 0.12, rail = floor + 1.08, pickets = fine > 1 ? 23 : 17
  for (let i = 0; i <= pickets; i += 1) clay.rod([-1.46 + (2.92 * i) / pickets, floor + 0.16, z], [-1.46 + (2.92 * i) / pickets, rail, z], 0.0085, 3)
  clay.box(-1.5, 1.5, rail, rail + 0.022, z - 0.024, z + 0.024)
  clay.box(-1.5, 1.5, floor + 0.24, floor + 0.256, z - 0.014, z + 0.014)
  for (const x of [-1.47, 0, 1.47]) clay.rod([x, floor + 0.16, z], [x, rail + 0.09, z], 0.016, 6)
}

/** The spiral stair, closed in its drum, with the slits that light it and the door one comes out of. */
function stair(clay: Clay, fine: 1 | 2): void {
  const sides = 20 * fine, door = { a: -PI * 0.75, half: 0.33, top: floor + 2.05 }, foot = 66.75
  const facing = (i: number): number => (i / sides) * PI * 2, off = (a: number, b: number): number => abs(Math.atan2(sin(a - b), cos(a - b)))
  clay.matter = 'round'
  const on = (a: number, y: number, r: number): Vec3 => [sin(a) * r, y, cos(a) * r]
  const doorway = (i: number): boolean => off((facing(i) + facing(i + 1)) / 2, door.a) < door.half
  const rows = [floor, door.top, ...Array.from({ length: fine > 1 ? 9 : 4 }, (_, k) => door.top + ((foot - door.top) * (k + 1)) / (fine > 1 ? 9 : 4))]
  for (let i = 0; i < sides; i += 1) for (let j = 0; j + 1 < rows.length; j += 1) {
    if (!j && doorway(i)) continue
    const a = facing(i), b = facing(i + 1), y0 = rows[j]!, y1 = rows[j + 1]!, n0 = on(a, 0, 1), n1 = on(b, 0, 1)
    const p = clay.vertex(on(a, y0, column), n0, a * column, y0 - floor), q = clay.vertex(on(b, y0, column), n1, b * column, y0 - floor), r = clay.vertex(on(b, y1, column), n1, b * column, y1 - floor), s = clay.vertex(on(a, y1, column), n0, a * column, y1 - floor)
    clay.face(p, q, r)
    clay.face(p, r, s)
  }
  // Behind the door it goes down, and it is dark.
  const from = door.a - door.half - 0.04, to = door.a + door.half + 0.04
  clay.matter = 'dark'
  clay.net(6, 3, (i, j) => { const a = from + ((to - from) * i) / 6; return { p: on(a, floor - 1.1 + 3.2 * (j / 3), 0.62), u: a, v: j, open: 0.06 + 0.1 * (j / 3) } })
  for (const [k, a] of [[1, from], [-1, to]] as const) clay.net(1, 2, (i, j) => ({ p: on(a, floor - 1.1 + 1.6 * j, i ? 0.62 : column - 0.01), u: i, v: j, open: i ? 0.07 : 0.55 }), k < 0)
  clay.matter = 'moulding'
  for (let i = 0; i < 5; i += 1) { const a = door.a + (i - 2) * 0.13; clay.open = 0.62 - i * 0.12; clay.quad(on(a + 0.08, floor - i * 0.2, 0.6), on(a - 0.08, floor - i * 0.2, 0.6), on(a - 0.08, floor - i * 0.2, column), on(a + 0.08, floor - i * 0.2, column), [i, 0]) }
  clay.open = 1
  // Its lintel and its cheeks.
  for (const k of [-1, 1]) clay.within([0, 0, 0], [cos(door.a + k * (door.half + 0.06)), 0, -sin(door.a + k * (door.half + 0.06))], [0, 1, 0], [sin(door.a + k * (door.half + 0.06)), 0, cos(door.a + k * (door.half + 0.06))], () => clay.box(-0.09, 0.09, floor, door.top + 0.02, column - 0.12, column + 0.045, 'zy'))
  clay.within([0, 0, 0], [cos(door.a), 0, -sin(door.a)], [0, 1, 0], [sin(door.a), 0, cos(door.a)], () => clay.box(-0.56, 0.56, door.top, door.top + 0.2, column - 0.35, column + 0.03, 'z'))
  // The slits.
  clay.matter = 'dark'
  for (const [a, y] of [[0.5, 62.4], [2.1, 63.9], [-0.9, 64.6], [3.6, 61.9], [1.35, 65.6], [-2.2, 65.3]] as const) clay.within([0, 0, 0], [cos(a), 0, -sin(a)], [0, 1, 0], [sin(a), 0, cos(a)], () => {
    clay.open = 0.05
    clay.box(-0.07, 0.07, y, y + 0.55, column - 0.1, column + 0.004, 'z')
    clay.matter = 'moulding'
    clay.open = 0.8
    for (const [x0, x1, y0, y1] of [[-0.13, -0.07, y - 0.05, y + 0.6], [0.07, 0.13, y - 0.05, y + 0.6], [-0.13, 0.13, y + 0.55, y + 0.62], [-0.13, 0.13, y - 0.08, y]] as const) clay.box(x0, x1, y0, y1, column - 0.05, column + 0.02, 'z')
    clay.matter = 'dark'
  })
  clay.open = 1
  // The ring its branches come out of.
  clay.matter = 'moulding'
  clay.lathe([[column, foot - 0.02], [column + 0.05, foot], [column + 0.05, foot + 0.07], [column + 0.12, foot + 0.14], [column + 0.17, foot + 0.24], [column + 0.17, foot + 0.31], [column + 0.02, foot + 0.36], [column + 0.02, foot + 0.6]], sides, 2 * PI * column)
  clay.lathe([[column + 0.1, floor], [column + 0.1, floor + 0.2], [column + 0.05, floor + 0.26], [column, floor + 0.28]], sides, 2 * PI * column)
}

/** How high the vault is over a point of the plan: up from the stair, over, and down to the walls, more in the corners; between rib and rib it swells. */
export function vaultOver(angle: number, share: number): { p: Vec3; r: number } {
  const c = max(abs(cos(angle)), abs(sin(angle))), far = half / c, r = column + 0.02 + (far - column - 0.02) * share, corner = abs(sin(angle * 2)) ** 3
  const rise = min(1, share / 0.62), fall = max(0, (share - 0.62) / 0.38)
  const y = 67.05 + 4.1 * sqrt(1 - (1 - rise) ** 2) - (0.55 + 1.5 * corner) * fall * fall + 0.34 * abs(sin(angle * 4)) * sin(PI * min(1, share * 1.02)) ** 0.7
  return { p: [sin(angle) * r, y, cos(angle) * r], r }
}
function vault(clay: Clay, fine: 1 | 2): void {
  const round = 24 * fine, along = 6 * fine
  clay.matter = 'vault'
  clay.net(round, along, (i, j) => { const a = (i / round) * PI * 2, { p, r } = vaultOver(a, j / along); return { p, u: a * max(1.8, r), v: r + p[1] - 67, open: 0.9 } })
  // The eight ribs, a moulding under the web.
  clay.matter = 'moulding'
  const bead = [[-0.12, 0.02], [-0.12, -0.09], [-0.05, -0.12], [-0.045, -0.2], [0.045, -0.2], [0.05, -0.12], [0.12, -0.09], [0.12, 0.02]] as const
  for (let k = 0; k < 8; k += 1) {
    const a = (k / 8) * PI * 2, side = [cos(a), -sin(a)] as const, steps = 9 * fine
    clay.net(bead.length - 1, steps, (i, j) => { const { p, r } = vaultOver(a, j / steps), [x, y] = bead[i]!; return { p: [p[0] + side[0] * x, p[1] + y, p[2] + side[1] * x], u: r, v: i * 0.07 } })
  }
  // A shell in each corner, where the square turns into the round.
  for (const [x, z] of [[1, 1], [1, -1], [-1, -1], [-1, 1]] as const) {
    // Told with half the pieces, its scallops would be the teeth of a saw.
    const flutes = 9, across = flutes * 2 * fine, deep = fine - 1
    clay.net(across, 4, (i, j) => {
      const t = i / across, a = t * PI * 0.5, r = 1.5 * (j / 4), wave = (1 - abs(cos(t * flutes * PI))) * 0.1 * (j / 4) * deep, up = sin(t * PI)
      const way = unitOf([-cos(a), 0.22 + up * 0.62, -sin(a)]), out = r * (1 + 0.05 * deep * abs(cos(t * flutes * PI)))
      return { p: [x * (half + way[0] * out + wave * 0.6), 68.45 + way[1] * out + wave, z * (half + way[2] * out + wave * 0.6)], u: t * 2, v: r, open: 0.45 + 0.13 * j }
    }, x * z > 0)
  }
}
const unitOf = (a: Vec3): Vec3 => { const l = hypot(...a); return [a[0] / l, a[1] / l, a[2] / l] }

function ground(clay: Clay, fine: 1 | 2): void {
  clay.matter = 'floor'
  const cells = 8 * fine, side = half + 0.12
  clay.net(cells, cells, (i, j) => { const x = -side + (2 * side * i) / cells, z = side - (2 * side * j) / cells; return { p: [x, floor, z], u: x, v: z } })
}

/** The bars that hold the tower together, from wall to wall, and the little balconies in front of the high bells. */
function irons(clay: Clay): void {
  clay.matter = 'iron'
  for (const k of [-1, 1]) {
    clay.rod([-half, 66.95, k * TIES], [half, 66.95, k * TIES], 0.021, 6)
    clay.rod([k * TIES, 67.12, -half], [k * TIES, 67.12, half], 0.021, 6)
    clay.rod([-half, 64.98, k * 1.72], [half, 64.98, k * 1.72], 0.019, 5)
    clay.rod([k * 1.72, 65.12, -half], [k * 1.72, 65.12, half], 0.019, 5)
  }
  for (const [x, z] of [[1, 1], [1, -1], [-1, -1], [-1, 1]] as const) {
    // Across the corner, from beside one light to beside the other.
    const y = 65.92, a: Vec3 = [x * half, y, z * 2.75], b: Vec3 = [x * 2.75, y, z * half], at = (t: number, up = 0): Vec3 => [a[0] + (b[0] - a[0]) * t, y + up, a[2] + (b[2] - a[2]) * t]
    clay.rod(at(0), at(1), 0.018, 5)
    clay.rod(at(0, 0.85), at(1, 0.85), 0.014, 5)
    for (let i = 1; i < 14; i += 1) clay.rod(at(i / 14), at(i / 14, 0.85), 0.0075, 3)
    clay.matter = 'wood'
    clay.tone = [0.5, 0.5, 0.5]
    for (const t of [0.2, 0.5, 0.8]) { const p = at(t), q: Vec3 = [x * half, y, z * half]; clay.rod([p[0], y - 0.03, p[2]], [p[0] + (q[0] - p[0]) * 0.8, y - 0.03, p[2] + (q[2] - p[2]) * 0.8], 0.05, 4) }
    clay.tone = [1, 1, 1]
    clay.matter = 'iron'
  }
}
/** How far from the axis the bars the lanterns hang from. */
export const TIES = 2.9
