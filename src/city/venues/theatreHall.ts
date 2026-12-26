/**
 * The house of the Teatro de Romea, from its photographs: the horseshoe with
 * its boxes at the level of the stalls and four storeys over them, cream and
 * gold, crimson inside; the arch of coffers over the stage with its three
 * painted panels, and the green sky of the ceiling in its border of portraits.
 */
import * as THREE from 'three'
import { along, between, Carver, finish, type Line, lineOf, lit, type Lamp, type Spot } from './theatreSolids'
import { PICTURE } from './theatreRelief'
import { FLOOR } from './theatreShader'

/** Undersides of the four storeys, the ceiling, and the plane of the curtain. */
export const TIERS = [3.3, 6, 8.6, 11.1] as const
export const CEILING = 15.2, ARCH = -33, OPENING = 5.6, PELMET = 8.2
/** Where the visitor comes in: the wall behind the stalls, and the door in it. */
export const BACK = -9.3
const FRONT = -30.35

const CREAM = finish(0xb9ae7e, { rough: 0.45, metal: 0.1 }), SHADOW = finish(0x9a8f66, { rough: 0.6 }), GOLD = finish(0xc9993f, { rough: 0.32, metal: 0.9 })
const SCROLL = finish(0xbfb383, { rough: 0.5, pattern: 'scroll' }), BEADS = finish(0xb9ab78, { rough: 0.45, pattern: 'beads' }), GARLAND = finish(0xc2b586, { rough: 0.5, pattern: 'garland' })
const RAILING = finish(0x1c0a07, { rough: 0.8, pattern: 'railing' }), VELVET = finish(0x7a0c19, { rough: 0.9, sheen: 0.8 }), RED = finish(0x930f1f, { rough: 0.9, sheen: 0.9 }), SATIN = finish(0x97752f, { rough: 0.38, metal: 0.45, pattern: 'tufted' })
const CRIMSON = finish(0x64121d, { rough: 0.9, pattern: 'cloth' }), DADO = finish(0x7c1f2b, { rough: 0.8, pattern: 'cloth' }), HANGING = finish(0x650a15, { rough: 0.95, sheen: 0.7, pattern: 'drape' })
const OAK = finish(0xa8763f, { rough: 0.42, pattern: 'planks' }), CARPET = finish(0x660a11, { rough: 0.98, sheen: 0.3, pattern: 'carpet' })
const IVORY = finish(0xcfc194, { rough: 0.4, pattern: 'frame' }), PAD = finish(0x7a0c19, { rough: 0.9, sheen: 0.8, pattern: 'pad' }), COFFER = finish(0xcdbd86, { rough: 0.45, metal: 0.5, pattern: 'coffer' }), CREST = finish(0x76785a, { rough: 0.6, pattern: 'crest' })
const CARTOUCHE = finish(0x7e2118, { rough: 0.6, pattern: 'cartouche' }), PAINTED = finish(0xffffff, { rough: 0.75, pattern: 'painting' }), FRINGE = finish(0x7a5a18, { rough: 0.5, pattern: 'fringe' })

/** The edge of the balconies, from the arch on the left round the back to the arch on the right. */
export function horseshoe(step: number): Line {
  const half: [number, number][] = [[-6.9, ARCH + 0.05], [-6.95, FRONT]]
  for (let i = 1; i <= 24; i += 1) {
    const t = i / 24, a = (1 - t) ** 3, b = 3 * (1 - t) ** 2 * t, c = 3 * (1 - t) * t * t, d = t ** 3
    half.push([-(a * 6.95 + b * 8.7 + c * 8.5), a * FRONT + b * -22.5 + (c + d) * -11.9])
  }
  return lineOf([...half, ...half.slice(0, -1).reverse().map(([x, z]) => [-x, z] as [number, number])], step)
}

const BAY = 1.9
export interface Hall { group: THREE.Group; dispose(): void }

export async function buildHall(material: THREE.Material, small: boolean, breathe: () => Promise<void>): Promise<Hall> {
  const line = horseshoe(small ? 0.62 : 0.4), long = line[line.length - 1]!.s, middle = long / 2
  const group = new THREE.Group()
  const put = (mesh: THREE.Mesh): void => { mesh.matrixAutoUpdate = false; group.add(mesh) }

  // --- Its lamps: bunches of globes along every storey, and the great one -----------------------
  const lamps: Lamp[] = [], globes: [number, number, number, number][] = [], arms: { at: Spot; nx: number; nz: number; big: boolean }[] = []
  const EVERY = 2.95
  TIERS.forEach((base, k) => {
    const n = Math.floor((middle - 1.2) / EVERY)
    for (let i = 0; i <= n; i += 1) for (const side of [-1, 1]) {
      const p = along(line, middle + side * (1.45 + i * EVERY)), out = k === 3 ? 0.45 : -0.34, y = base + (k === 0 ? 0.3 : 0.42)
      const at: Spot = [p.x + p.nx * out, y, p.z + p.nz * out]
      lamps.push({ at: [at[0], y + 0.1, at[2]], power: k === 0 ? 0.62 : k === 3 ? 0.3 : 0.48, tier: k })
      arms.push({ at, nx: p.nx, nz: p.nz, big: k === 0 })
      const r = k === 0 ? 0.088 : 0.074, spread = k === 0 ? 0.3 : 0.22, count = k === 0 ? 4 : k === 3 ? 2 : 3
      for (let j = 0; j < count; j += 1) {
        const a = ((j + 0.5) / count - 0.5) * 2.7, along_ = Math.sin(a) * spread, into = -Math.cos(a) * spread * 0.62
        globes.push([at[0] + p.nx * into - p.nz * along_, y + 0.02, at[2] + p.nz * into + p.nx * along_, r])
      }
      if (k < 3) globes.push([at[0] - p.nx * 0.06, y + (k === 0 ? 0.34 : 0.26), at[2] - p.nz * 0.06, r])
    }
  })
  const GREAT: Spot = [0, 11.1, -21.6]
  lamps.push({ at: GREAT, power: 15, tier: -1 })
  // Small ones at the back of the boxes, and under the first storey.
  for (const s of [6, 11, 16, long - 16, long - 11, long - 6, middle - 4, middle + 4]) for (const [k, y] of [[0, 2.9], [1, 5.5], [2, 8.2], [4, 13.6]] as const) {
    const p = along(line, s)
    lamps.push({ at: [p.x + p.nx * 1.3, y, p.z + p.nz * 1.3], power: k === 4 ? 0.7 : 0.22, tier: k === 0 ? 9 : k - 1 })
  }

  // --- The storeys ---------------------------------------------------------------------------------
  const solid = new Carver()
  solid.lamps = lamps
  const DEEP = 2.6
  for (const [k, base] of TIERS.entries()) {
    const back = k === 3 ? 0.75 : 0, rail = base + 0.5
    solid.tier = k - 1
    solid.open = 0.35
    solid.shade = 0.9
    // The buttoned underside, lit by the lamps of the storey below.
    solid.tier = k === 0 ? 9 : k - 1
    solid.sweep(line, base, [[DEEP, 0.05], [1.4 + back, 0.05], [0.22 + back, 0]], [SATIN, SATIN], 1)
    solid.tier = k
    solid.open = 1
    solid.shade = 1
    solid.sweep(line, base, [
      [0.22 + back, 0], [0.12 + back, -0.05], [0.03 + back, 0.02], [-0.02 + back, 0.05], [-0.06 + back, 0.3], [-0.12 + back, 0.33], [-0.12 + back, 0.42], [-0.05 + back, 0.46], [back, 0.5],
      [back, 1.16], [-0.05 + back, 1.18], [-0.09 + back, 1.25], [-0.05 + back, 1.33], [0.06 + back, 1.35], [0.12 + back, 1.27],
    ], [CREAM, GOLD, CREAM, k === 0 ? SCROLL : CREAM, CREAM, BEADS, GOLD, CREAM, RAILING, GOLD, RED, RED, RED, RED], 5.76)
    if (k === 3) solid.sweep(line, base, [[-0.12, 0.05], [0.75, 0.04]], [SHADOW], 1)
    // Inside: the floor is never seen; the crimson behind is.
    solid.open = 0.18
    solid.shade = 0.85
    const top = k === 3 ? CEILING : TIERS[k + 1]!
    solid.sweep(line, 0, [[DEEP, rail - 0.05], [DEEP, top]], [k === 0 ? HANGING : CRIMSON], 1)
    await breathe()
  }

  // --- At the level of the stalls ---------------------------------------------------------------------
  const GAP = 1.25
  for (const half of [between(line, 0, middle - GAP), between(line, middle + GAP, long)]) {
    solid.tier = -1
    solid.open = 1
    solid.shade = 1
    solid.sweep(half, 0, [[-0.02, 0], [-0.02, 0.86], [-0.08, 0.88], [-0.08, 0.97], [0, 1], [0, 1.62], [-0.06, 1.64]], [DADO, CREAM, CREAM, GOLD, RAILING, GOLD], 5.76)
    solid.shade = 0.55
    solid.sweep(half, 0, [[-0.06, 1.64], [-0.1, 1.72], [-0.05, 1.8], [0.02, 1.82], [0.09, 1.8], [0.14, 1.72], [0.08, 1.64]], [VELVET, VELVET, VELVET, VELVET, VELVET, VELVET])
    solid.tier = 9
    solid.open = 0.2
    solid.shade = 0.85
    solid.sweep(half, 0, [[DEEP, 0.95], [DEEP, TIERS[0] + 0.05]], [HANGING], 1)
    // The two cheeks of the way in.
    const end = half[half.length - 1]!.s < middle + 1 ? half[half.length - 1]! : half[0]!
    solid.tier = -1
    solid.open = 0.5
    solid.sheet([end.x, 0, end.z], [end.x + end.nx * DEEP, 0, end.z + end.nz * DEEP], [end.x + end.nx * DEEP, 1.7, end.z + end.nz * DEEP], [end.x, 1.7, end.z], DADO, 4, 2)
    solid.sheet([end.x - 0.07, 1.72, end.z], [end.x + 0.07, 1.72, end.z], [end.x + 0.07, 1.72, end.z + DEEP], [end.x - 0.07, 1.72, end.z + DEEP], VELVET)
  }
  // The wall with the door, over the way in.
  solid.tier = 9
  solid.sheet([1.25, 2.75, BACK], [-1.25, 2.75, BACK], [-1.25, 3.4, BACK], [1.25, 3.4, BACK], CRIMSON, 3, 1)
  await breathe()
  for (const s of [-1, 1]) solid.box(s * 1.02 - 0.09, s * 1.02 + 0.09, 0, 2.86, BACK - 0.1, BACK + 0.1, CREAM)
  solid.box(-1.2, 1.2, 2.68, 2.86, BACK - 0.1, BACK + 0.12, CREAM)

  // --- Columns: in pairs with their arch where the boxes are, single and slender above -----------
  const pillar = (x: number, z: number, y0: number, y1: number, r: number, sides = 6): void => {
    solid.turned(x, y0, z, [[r * 1.6, 0], [r * 1.6, 0.05], [r, 0.09], [r * 0.9, y1 - y0 - 0.24], [r * 1.25, y1 - y0 - 0.22], [r * 1.05, y1 - y0 - 0.17], [r * 1.75, y1 - y0 - 0.04], [r * 1.75, y1 - y0]], CREAM, sides)
  }
  for (const [y0, y1, tier] of [[0.95, TIERS[0], 9], [TIERS[0] + 0.45, TIERS[1], 0], [TIERS[1] + 0.45, TIERS[2], 1], [TIERS[2] + 0.45, TIERS[3], 2]] as const) {
    const n = Math.floor((middle - 2.6) / BAY)
    solid.tier = tier
    solid.open = 0.3
    solid.shade = 0.95
    for (let i = 0; i < n; i += 1) for (const side of [-1, 1]) {
      if (side < 0) await breathe()
      const s = middle + side * (i + 0.5 + (tier === 9 ? 0.4 : 0)) * BAY, p = along(line, s), q = along(line, s + side * BAY)
      const boxed = tier === 0 || (tier === 9 && i > 3), out = boxed ? 1.45 : 1.15, x = p.x + p.nx * out, z = p.z + p.nz * out
      if (!boxed) { pillar(x, z, y0, y1, i % 2 ? 0.045 : 0.085); continue }
      for (const o of [-0.17, 0.17]) pillar(x - p.nz * o, z + p.nx * o, y0, y1 - 0.42, 0.045)
      pillar(x + p.nx * 0.12, z + p.nz * 0.12, y0, y1 - 0.42, 0.11)
      // The flat arch to the next pair.
      const ax = q.x + q.nx * out, az = q.z + q.nz * out, from = solid.corners, m = 8
      for (let j = 0; j <= m; j += 1) for (const v of [0, 1]) {
        const t = j / m, bow = Math.min(1, Math.sin(Math.PI * t) * 1.5)
        solid.vertex(x + (ax - x) * t, v ? y1 : y1 - 0.44 + bow * 0.2, z + (az - z) * t, -p.nx, 0, -p.nz, CREAM, t, v)
      }
      for (let j = 0; j < m; j += 1) { const k = from + j * 2; solid.face(k, k + 2, k + 3); solid.face(k, k + 3, k + 1) }
    }
  }
  await breathe()

  // --- Under the ceiling: tall columns, the pale arches between them, the border and its portraits
  solid.tier = 3
  solid.open = 0.75
  solid.shade = 0.9
  const TALL = 3.75, crown = CEILING - 0.95, spans = Math.floor(middle / TALL)
  const posts: number[] = []
  for (let i = -spans; i <= spans; i += 1) posts.push(middle + (i + (i < 0 ? 0.5 : -0.5)) * TALL)
  const tops = [...new Set(posts.filter((s) => s > 2.6 && s < long - 2.6).map((s) => Math.round(s * 100) / 100))].sort((a, b) => a - b)
  for (const s of tops) {
    await breathe()
    const p = along(line, s), x = p.x + p.nx * 0.95, z = p.z + p.nz * 0.95
    pillar(x, z, TIERS[3] + 0.5, crown - 0.75, 0.075, 8)
    solid.turned(x, crown - 0.78, z, [[0.1, 0], [0.16, 0.1], [0.13, 0.3], [0.2, 0.5], [0.3, 0.68], [0.46, 0.82]], GOLD, 9)
  }
  const arcs = [2.7, ...tops, long - 2.7]
  for (let i = 0; i + 1 < arcs.length; i += 1) {
    const a = arcs[i]!, b = arcs[i + 1]!, m = small ? 8 : 14, from = solid.corners
    for (let j = 0; j <= m; j += 1) {
      const t = j / m, p = along(line, a + (b - a) * t), y = crown + 0.52 * Math.min(1, Math.sin(Math.PI * t) ** 0.55), x = p.x + p.nx * 0.95, z = p.z + p.nz * 0.95
      solid.vertex(x, y, z, -p.nx, -0.3, -p.nz, CREAM, p.s, 0)
      solid.vertex(p.x + p.nx * 0.62, CEILING - 0.16, p.z + p.nz * 0.62, -p.nx * 0.7, -0.7, -p.nz * 0.7, CREAM, p.s, 1)
    }
    for (let j = 0; j < m; j += 1) { const k = from + j * 2; solid.face(k, k + 2, k + 3); solid.face(k, k + 3, k + 1) }
  }
  await breathe()
  // The ceiling of the gallery, low and in its own dim light.
  solid.open = 0.25
  solid.shade = 0.8
  solid.sweep(line, CEILING, [[DEEP, -0.5], [0.96, -0.44]], [CREAM], 1)
  solid.tier = 3
  solid.open = 1
  solid.shade = 1
  const EDGE = -1.55
  solid.sweep(line, CEILING, [[0.62, -0.16], [0.42, -0.13], [-1.14, -0.02], [-1.28, -0.16], [-1.48, -0.14], [EDGE, 0]], [BEADS, CARTOUCHE, GOLD, BEADS, GOLD], 9.6)
  // The same border over the stage.
  const across = lineOf([[7.4, FRONT - 0.1], [-7.4, FRONT - 0.1]], small ? 1.2 : 0.7)
  solid.sweep(across, CEILING, [[0, -0.16], [-0.18, -0.13], [-1.7, -0.02], [-1.84, -0.16], [-2.04, -0.14], [-2.1, 0]], [BEADS, CARTOUCHE, GOLD, BEADS, GOLD], 9.6)
  await breathe()
  /** A picture off the painted sheet inside a gilded oval, lying on the ceiling or standing on a wall. */
  const oval = (centre: Spot, right: Spot, up: Spot, w: number, h: number, [u, v, du, dv]: readonly [number, number, number, number], square = 2): void => {
    const n: Spot = [right[1] * up[2] - right[2] * up[1], right[2] * up[0] - right[0] * up[2], right[0] * up[1] - right[1] * up[0]], steps = small ? 18 : 28
    const put_ = (a: number, k: number, lift: number, f: ReturnType<typeof finish>, tone: Spot = n): number => {
      const c = Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** (2 / square), s = Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** (2 / square), x = c * w * k, y = s * h * k
      return solid.vertex(centre[0] + right[0] * x + up[0] * y + n[0] * lift, centre[1] + right[1] * x + up[1] * y + n[1] * lift, centre[2] + right[2] * x + up[2] * y + n[2] * lift, tone[0], tone[1], tone[2], f, u + (0.5 + c * k * 0.5) * du, v + (0.5 + s * k * 0.5) * dv)
    }
    const from = solid.corners
    for (let i = 0; i <= steps; i += 1) { const a = (i / steps) * Math.PI * 2; put_(a, 0, 0.02, PAINTED); put_(a, 1, 0.02, PAINTED) }
    for (let i = 0; i < steps; i += 1) solid.face(from + i * 2, from + i * 2 + 1, from + i * 2 + 3)
    const rim = solid.corners, r = 0.1 / Math.min(w, h)
    for (let i = 0; i <= steps; i += 1) {
      const a = (i / steps) * Math.PI * 2, o: Spot = [right[0] * Math.cos(a) + up[0] * Math.sin(a), right[1] * Math.cos(a) + up[1] * Math.sin(a), right[2] * Math.cos(a) + up[2] * Math.sin(a)]
      for (const [k, lift, tilt] of [[1, 0.02, -0.8], [1 + r * 0.35, 0.09, -0.2], [1 + r * 1.1, 0.09, 0.4], [1 + r * 1.7, 0.02, 0.9]] as const) put_(a, k, lift, GOLD, [n[0] * (1 - Math.abs(tilt)) + o[0] * tilt, n[1] * (1 - Math.abs(tilt)) + o[1] * tilt, n[2] * (1 - Math.abs(tilt)) + o[2] * tilt])
    }
    for (let i = 0; i < steps; i += 1) for (let j = 0; j < 3; j += 1) { const k = rim + i * 4 + j; solid.face(k, k + 4, k + 5); solid.face(k, k + 5, k + 1) }
  }
  tops.forEach((s, i) => {
    const p = along(line, s), [u, v, du, dv] = PICTURE.portraits
    oval([p.x - p.nx * 0.36, CEILING - 0.2, p.z - p.nz * 0.36], [-p.nz, 0, p.nx], [-p.nx, 0, -p.nz], 0.56, 0.68, [u + ((i % 4) * du) / 4, v + (Math.floor((i / 4) % 4) * dv) / 4, du / 4, dv / 4])
  })
  await breathe()
  // The painted sky: rings from its middle to the edge. The top of the sheet is over the stage.
  {
    const cz = -21.4, rings = 6, from = solid.corners, edge = line.filter(({ s }) => s > 2.6 && s < long - 2.6).map((p) => [p.x + p.nx * EDGE, p.z + p.nz * EDGE] as const)
    const first = edge[0]!, last = edge[edge.length - 1]!
    for (let i = 1; i < 10; i += 1) edge.push([last[0] + ((first[0] - last[0]) * i) / 10, Math.min(last[1], FRONT + 2.02)])
    edge.push(first)
    for (const [x, z] of edge) for (let j = 0; j <= rings; j += 1) {
      const t = j / rings, px = x * t, pz = cz + (z - cz) * t
      solid.vertex(px, CEILING + 0.02 + 0.5 * (1 - t * t), pz, 0, -1, 0, PAINTED, ((px / 14.4 + 0.5) * 2) / 3, Math.max(0.004, Math.min(0.996, (-11.4 - pz) / 18.6)))
    }
    for (let i = 0; i + 1 < edge.length; i += 1) for (let j = 0; j < rings; j += 1) { const k = from + i * (rings + 1) + j; solid.face(k, k + 1, k + rings + 2); solid.face(k, k + rings + 2, k + rings + 1) }
  }
  await breathe()

  // --- The arch over the stage ------------------------------------------------------------------------
  solid.tier = -1
  const bow = (half: number, spring: number, rise: number) => (t: number): readonly [number, number] => {
    const r = (half * half + rise * rise) / (2 * rise), a = Math.asin(half / r) * (t * 2 - 1)
    return [Math.sin(a) * r, spring + rise - r + Math.cos(a) * r]
  }
  const outer = bow(6.95, 10.05, 2.35), inner = bow(OPENING + 0.35, 9.75, 1.75), steps = small ? 26 : 44
  const strip = (a: (t: number) => Spot, b: (t: number) => Spot, n: (t: number) => Spot, f: ReturnType<typeof finish>, u: number, v: number): void => {
    const from = solid.corners
    for (let i = 0; i <= steps; i += 1) { const t = i / steps; for (const [p, w] of [[a(t), 0], [b(t), v]] as const) solid.vertex(p[0], p[1], p[2], ...n(t), f, t * u, w) }
    for (let i = 0; i < steps; i += 1) { const k = from + i * 2; solid.face(k, k + 2, k + 3); solid.face(k, k + 3, k + 1) }
  }
  const down = (t: number): Spot => { const a = (t * 2 - 1) * 0.55; return [-Math.sin(a), -Math.cos(a), 0.12] }
  const rowsDeep = 5
  for (let j = 0; j < rowsDeep; j += 1) {
    const at = (k: number) => (t: number): Spot => { const [x0, y0] = outer(t), [x1, y1] = inner(t); return [x0 + (x1 - x0) * k, y0 + (y1 - y0) * k, FRONT + 0.05 + (ARCH - FRONT) * k] }
    const a = 0.09 + (0.82 * j) / rowsDeep, b = 0.09 + (0.82 * (j + 1)) / rowsDeep
    strip(at(a), at(b), down, COFFER, 29, 1)
    if (j === 0) strip(at(0), at(0.09), down, SCROLL, 7, 1)
    if (j === rowsDeep - 1) strip(at(0.91), at(1), down, GARLAND, 9, 1)
    await breathe()
  }
  strip((t) => [...inner(t), ARCH + 0.05], (t) => { const [x, y] = inner(t); return [x * 0.985, y - 0.2, ARCH + 0.02] }, () => [0, 0, 1], BEADS, 6, 1)
  // Its crest of palmettes, and the crimson over it with the three paintings.
  strip((t) => [...outer(t), FRONT + 0.1], (t) => { const [x, y] = outer(t); return [x * 1.02, y + 0.14, FRONT + 0.13] }, () => [0, 0, 1], BEADS, 7, 1)
  strip((t) => { const [x, y] = outer(t); return [x * 1.02, y + 0.14, FRONT + 0.05] }, (t) => { const [x, y] = outer(t); return [x * 1.06, y + 0.66, FRONT + 0.05] }, () => [0, 0, 1], CREST, 3.2, 1)
  strip((t) => { const [x, y] = outer(t); return [x * 1.06, y, FRONT] }, (t) => [outer(t)[0] * 1.06, CEILING, FRONT], () => [0, 0, 1], CRIMSON, 14, 2)
  oval([0, 13.92, FRONT + 0.04], [1, 0, 0], [0, 1, 0], 2.15, 0.74, PICTURE.panel, 5)
  oval([-4.75, 13.55, FRONT + 0.04], [1, 0, 0], [0, 1, 0], 0.62, 0.62, PICTURE.left)
  oval([4.75, 13.55, FRONT + 0.04], [1, 0, 0], [0, 1, 0], 0.62, 0.62, PICTURE.right)
  // Under it, a crimson hanging with three shields woven in, and the gilded pelmet.
  strip((t) => [(t * 2 - 1) * (OPENING + 0.35), PELMET + 0.75, ARCH - 0.1], (t) => { const y = inner(t)[1]; return [(t * 2 - 1) * (OPENING + 0.35), y, ARCH - 0.1] }, () => [0, 0, 1], HANGING, 2.6, 1)
  for (const [x, w, h] of [[-3.2, 0.42, 0.62], [0, 0.62, 0.86], [3.2, 0.42, 0.62]] as const) {
    const from = solid.corners, y = PELMET + (x ? 1.55 : 1.85), weave = finish(0x6f0e19, { rough: 0.6, sheen: 0.9, pattern: 'cloth' })
    const shield: readonly (readonly [number, number])[] = [[0, 0], [-1, 1], [1, 1], [1, -0.1], [0.75, -0.6], [0, -1], [-0.75, -0.6], [-1, -0.1], [-1, 1]]
    for (const [a, b] of shield) solid.vertex(x + a * w, y + b * h * 0.62, ARCH - 0.07, 0, 0, 1, weave, a, b)
    for (let i = 1; i + 1 < shield.length; i += 1) solid.face(from, from + i, from + i + 1)
  }
  strip((t) => [(t * 2 - 1) * OPENING, PELMET, ARCH + 0.06 + 0.05 * Math.sin(t * 66)], (t) => [(t * 2 - 1) * OPENING, PELMET + 0.85, ARCH - 0.02], () => [0, 0, 1], FRINGE, 11, 1)
  await breathe()

  // --- Both sides of the stage: a column of gilded roses, and the piers of the boxes over it ------
  const petal = (x: number, y: number, z: number, side: number, r: number): void => {
    const place = new THREE.Matrix4()
    for (let k = 0; k < 5; k += 1) {
      const a = (k / 5) * Math.PI * 2 + y
      place.compose(new THREE.Vector3(x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, z + 0.03), new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.sin(a) * 0.5, -Math.cos(a) * 0.5 + side * 0.1, a)), new THREE.Vector3(r * 0.62, r * 0.42, r * 0.26))
      solid.add(new THREE.SphereGeometry(1, 7, 5), place, GOLD)
    }
    solid.add(new THREE.SphereGeometry(r * 0.3, 7, 5), new THREE.Matrix4().makeTranslation(x, y, z + r * 0.24), GOLD)
  }
  for (const side of [-1, 1]) {
    const x = side * (OPENING + 0.42), z = ARCH + 0.16
    solid.sheet([x - 0.42, 0, ARCH + 0.02], [x + 0.42, 0, ARCH + 0.02], [x + 0.42, 10.2, ARCH + 0.02], [x - 0.42, 10.2, ARCH + 0.02], CREAM, 2, 16)
    // Half a column, its garland running up it.
    const from = solid.corners, up = 18, round = 6
    for (let j = 0; j <= up; j += 1) for (let i = 0; i <= round; i += 1) {
      const a = (i / round) * Math.PI, y = FLOOR + 0.45 + (j / up) * (9.7 - FLOOR - 0.45)
      solid.vertex(x + Math.cos(a) * 0.3, y, z - 0.12 + Math.sin(a) * 0.3, Math.cos(a), 0, Math.sin(a), GARLAND, (y * 1.05) / 1.6 / 4, 0.02 + (i / round) * 0.96)
    }
    solid.net(from, round, up)
    for (let y = FLOOR + 1; y < 9.4; y += 1.18) { petal(x + 0.04 * Math.sin(y * 3), y, z + 0.17, side, 0.24); await breathe() }
    for (const [y, h, r] of [[FLOOR, 0.5, 0.4], [9.6, 0.42, 0.42]] as const) solid.box(x - r, x + r, y, y + h, ARCH, ARCH + 0.4, CREAM, SCROLL)
    // The piers either side of the boxes over the stage, with their own garland between two shafts.
    for (const pz of [ARCH + 0.42, FRONT - 0.32]) {
      await breathe()
      const wall = side * 6.92, face = side * 6.68
      solid.sheet([face, 0, pz + side * 0.33], [face, 0, pz - side * 0.33], [face, CEILING - 2.7, pz - side * 0.33], [face, CEILING - 2.7, pz + side * 0.33], CREAM, 2, 28)
      for (const e of [-0.33, 0.33]) {
        solid.sheet([wall, 0, pz + e], [face, 0, pz + e], [face, CEILING - 2.7, pz + e], [wall, CEILING - 2.7, pz + e], CREAM, 1, 22)
        solid.shade = 0.3
        solid.sheet([wall + side * 0.45, 0, pz + e], [wall, 0, pz + e], [wall, CEILING - 2.7, pz + e], [wall + side * 0.45, CEILING - 2.7, pz + e], SHADOW, 1, 22)
        solid.shade = 1
      }
      ;[0.95, ...TIERS].forEach((base, k) => {
        const y0 = k ? base + 0.62 : base, y1 = (k < 4 ? TIERS[k]! : CEILING - 2.7) - 0.12
        if (y1 - y0 < 0.8) return
        for (const e of [-0.22, 0.22]) pillar(face - side * 0.05, pz + e, y0, y1, 0.055)
        const at = solid.corners, m = 6
        for (let j = 0; j <= m; j += 1) for (const e of [-0.12, 0.12]) solid.vertex(face - side * 0.02, y0 + 0.2 + ((y1 - y0 - 0.5) * j) / m, pz + e, -side, 0, 0, GARLAND, (j / m) * ((y1 - y0) / 4.2), e < 0 ? 0 : 1)
        for (let j = 0; j < m; j += 1) { const q = at + j * 2; solid.face(q, q + 1, q + 3); solid.face(q, q + 3, q + 2) }
        // Each storey's entablature breaks forward over the pier.
        if (k) for (const [out, y0_, y1_, f] of [[0.1, base - 0.1, base + 0.02, CREAM], [0.17, base + 0.02, base + 0.09, GOLD], [0.12, base + 0.09, base + 0.36, CREAM], [0.17, base + 0.36, base + 0.41, GOLD], [0.23, base + 0.41, base + 0.5, CREAM]] as const) solid.box(Math.min(face, face - side * out), Math.max(face, face - side * out), y0_, y1_, pz - 0.29 - out, pz + 0.29 + out, f)
      })
    }
    // The lintel of each of those boxes.
    ;[...TIERS].forEach((base) => { const a = side < 0 ? FRONT - 0.65 : ARCH + 0.75, b = side < 0 ? ARCH + 0.75 : FRONT - 0.65; solid.sheet([side * 6.82, base - 0.36, a], [side * 6.82, base - 0.36, b], [side * 6.82, base, b], [side * 6.82, base, a], SCROLL, 3, 1, 0.35, 1) })
    solid.shade = 0.5
    solid.sheet([side * 7.3, 0.9, FRONT - 0.1], [side * 9.5, 0.9, FRONT - 0.1], [side * 9.5, 12, FRONT - 0.1], [side * 7.3, 12, FRONT - 0.1], CRIMSON, 3, 8, 3, 10)
    solid.shade = 0.6
    solid.sheet([side * (OPENING + 0.82), 0, ARCH + 0.02], [side * 9.5, 0, ARCH + 0.02], [side * 9.5, 12, ARCH + 0.02], [side * (OPENING + 0.82), 12, ARCH + 0.02], CRIMSON, 4, 8, 3, 10)
    solid.shade = 1
  }

  // --- The floor, the apron of the stage and its steps ----------------------------------------------
  solid.shade = 0.9
  solid.sheet([-9.6, 0, BACK], [9.6, 0, BACK], [9.6, 0, ARCH], [-9.6, 0, ARCH], OAK, small ? 16 : 28, small ? 20 : 34, 19.2, 23.7)
  solid.shade = 1
  solid.sheet([-0.78, 0.012, BACK - 0.2], [0.78, 0.012, BACK - 0.2], [0.78, 0.012, -29.4], [-0.78, 0.012, -29.4], CARPET, 2, 40, 1.56, 20)
  solid.sheet([-6.7, 0.014, -29.3], [6.7, 0.014, -29.3], [6.7, 0.014, ARCH], [-6.7, 0.014, ARCH], CARPET, 14, 4, 13.4, 3.7)
  const lip = lineOf(Array.from({ length: 25 }, (_, i) => { const t = i / 12 - 1; return [-t * 6.62, -31.25 - 1.3 * t * t] as const }), 0.4)
  solid.sweep(lip, 0, [[-0.03, 0], [-0.03, FLOOR - 0.16], [-0.1, FLOOR - 0.14], [-0.1, FLOOR - 0.02], [-0.02, FLOOR]], [HANGING, GOLD, CREAM, CREAM], 1)
  for (let i = 0; i < 5; i += 1) solid.box(-1.15, 1.15, 0, FLOOR - 0.02 - i * 0.22, -31.3 + i * 0.3, -31 + i * 0.3, CARPET)
  await breathe()
  put(solid.build(material))
  await breathe()

  // --- What is repeated -----------------------------------------------------------------------------------
  const place = new THREE.Matrix4(), turn = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), scale = new THREE.Vector3(1, 1, 1), at = new THREE.Vector3()
  /** What is before the visitor's place and what is behind it, apart: only one of them is ever drawn whole. */
  const repeat = async (carver: Carver, all: readonly { x: number; y: number; z: number; yaw: number; k?: number; tier: number }[], open: number): Promise<void> => {
    const geometry = new THREE.BufferGeometry()
    carver.fill(geometry)
    await breathe()
    for (const spots of [all.filter(({ z }) => z < -20), all.filter(({ z }) => z >= -20)]) {
      if (!spots.length) continue
      const mesh = new THREE.InstancedMesh(geometry, material, spots.length), light = new Float32Array(spots.length * 3)
      for (const [i, { x, y, z, yaw, k = 1, tier }] of spots.entries()) {
        if (i % 32 === 31) await breathe()
        mesh.setMatrixAt(i, place.compose(at.set(x, y, z), turn.setFromAxisAngle(up, yaw), scale.setScalar(k)))
        const [house] = lit(lamps, tier, open, x, y + 0.7, z, 0, 1, 0), [, stage] = lit([], tier, open, x, y + 0.8, z, 0, 0, -1)
        light.set([house, stage * 0.6, 1], i * 3)
      }
      mesh.instanceColor = new THREE.InstancedBufferAttribute(light, 3)
      mesh.computeBoundingSphere()
      put(mesh)
    }
  }

  /**
   * The back of a seat: a panel with a bowed head, velvet both sides in an ivory frame. The padded one swells from the
   * frame and is flat only in the middle; `v` runs along the frame, for the nails.
   */
  const back = (c: Carver, w: number, y0: number, y1: number, z: number, lean: number, n: number, padded: boolean): void => {
    const rim: [number, number][] = [[-w, y0]]
    // More of the steps go to the shoulders, where it bends most.
    for (let i = 0; i <= n; i += 1) { const t = i / n, a = Math.PI * (1 - t + (n < 8 ? 0.04 : 0.1) * Math.sin(2 * Math.PI * t)); rim.push([Math.cos(a) * w * (0.93 + 0.07 * Math.abs(Math.cos(a))), y1 - 0.13 + Math.sin(a) * 0.13]) }
    rim.push([w, y0])
    const deep = (y: number): number => z + (y - y0) * lean, mid = (y0 + y1) / 2, many = rim.length
    let far = 0
    const edge = rim.map(([x, y], i) => {
      if (i) far += Math.hypot(x - rim[i - 1]![0], y - rim[i - 1]![1])
      const [ax, ay] = rim[Math.max(0, i - 1)]!, [bx, by] = rim[Math.min(many - 1, i + 1)]!, l = Math.hypot(bx - ax, by - ay)
      return { x, y, nx: -(by - ay) / l, ny: (bx - ax) / l, far }
    })
    for (const n_ of [1, -1]) {
      const from = c.corners, rings = padded ? [[0.006, 0.021, 0.8, 1], [0.034, 0.044, 0.34, 0.8]] as const : [[0.016, 0.03, 0.5, 1]] as const
      c.vertex(0, mid, deep(mid) + n_ * (padded ? 0.06 : 0.048), 0, 0.1, n_, PAD, 0, 0)
      for (const [inset, out, turned, u] of rings) for (const { x, y, nx, ny, far: v } of edge) c.vertex(x - nx * inset, y - ny * inset, deep(y - ny * inset) + n_ * out, nx * turned, ny * turned + 0.1, n_ * Math.sqrt(1 - turned * turned), PAD, u, v)
      const last = from + 1 + (rings.length - 1) * many
      for (let i = 0; i < many; i += 1) {
        const k = (i + 1) % many
        c.face(from, last + i, last + k)
        if (padded) { c.face(from + 1 + i, last + i, last + k); c.face(from + 1 + i, last + k, from + 1 + k) }
      }
    }
    const from = c.corners
    for (const { x, y, nx, ny, far: v } of edge) for (const [j, [o, d, nz]] of ([[-0.012, 0.03, 0.8], [0.01, 0.02, 0.3], [0.01, -0.02, -0.3], [-0.012, -0.03, -0.8]] as const).entries()) c.vertex(x + nx * o, y + ny * o, deep(y) + d, nx, ny, nz, IVORY, 10 + v, j / 3)
    for (let i = 0; i + 1 < many; i += 1) for (let j = 0; j < 3; j += 1) { const k = from + i * 4 + j; c.face(k, k + 4, k + 5); c.face(k, k + 5, k + 1) }
  }
  const seatOf = (steps: number, padded: boolean): Carver => {
    const seat = new Carver(true)
    back(seat, 0.265, 0.34, 1.0, 0.22, 0.14, steps, padded)
    seat.shade = 0.8
    seat.box(-0.23, 0.23, 0.355, 0.485, -0.23, 0.19, VELVET, VELVET, true)
    seat.shade = 0.9
    for (const x of [-0.275, 0.275]) { seat.box(x - 0.022, x + 0.022, 0.02, 0.6, -0.12, 0.2, IVORY, IVORY, true); seat.box(x - 0.03, x + 0.03, 0.6, 0.64, -0.2, 0.24, IVORY, IVORY, true) }
    return seat
  }
  const seats: { x: number; y: number; z: number; yaw: number; tier: number }[] = []
  const wide = (z: number): number => { let w = 0; for (const p of line) if (Math.abs(p.z - z) < 0.5) w = Math.max(w, Math.abs(p.x)); return w }
  for (let row = 0; row < 16; row += 1) {
    const z = -28.35 + row * 0.95, room = wide(z) - 1.15
    for (let i = 0; 1.06 + i * 0.565 < room; i += 1) for (const side of [-1, 1]) {
      const x = side * (1.06 + i * 0.565)
      seats.push({ x, y: 0, z: z - x * x * 0.011, yaw: -x * 0.02, tier: -1 })
    }
  }
  // The visitor goes by those of the aisle and stops behind the front rows: those are the ones upholstered in full.
  const near = ({ x, z }: { x: number; z: number }): boolean => Math.abs(x) < 1.7 || (z < -24.4 && (!small || Math.abs(x) < 3.4))
  await repeat(seatOf(small ? 10 : 14, true), seats.filter(near), 1)
  await repeat(seatOf(small ? 6 : 10, false), seats.filter((spot) => !near(spot)), 1)
  await breathe()

  const chair = new Carver(true)
  back(chair, 0.21, 0.42, 0.98, 0, 0.1, small ? 3 : 6, false)
  const chairs: { x: number; y: number; z: number; yaw: number; tier: number }[] = []
  for (const [y, tier, rows] of [[0.98, 9, [0.5, 1.12]], [TIERS[0] + 0.5, 0, [0.42, 1]], [TIERS[1] + 0.5, 1, [0.42]], [TIERS[2] + 0.52, 2, [0.42]]] as const) {
    // A telephone does not get to see the second row of a box.
    for (const out of small ? rows.slice(0, 1) : rows) for (let s = 0.95; s < long - 0.9; s += 0.62) {
      if (y < 1.2 && Math.abs(s - middle) < GAP + 0.5) continue
      // None where a pier stands.
      if ((s > 1.9 && s < 3.1) || (s < long - 1.9 && s > long - 3.1)) continue
      const p = along(line, s + 0.2 * Math.sin(s * 9 + out * 5))
      chairs.push({ x: p.x + p.nx * out, y, z: p.z + p.nz * out, yaw: Math.atan2(p.nx, p.nz) + 0.16 * Math.sin(s * 13), tier })
    }
  }
  await repeat(chair, chairs, 0.4)

  // Globes of ground glass, and the gilded arms that hold them.
  const GLASS = finish(0xffe2b0, { rough: 0.3, glow: 1 })
  const brass = GOLD
  // The visitor comes out right under a few of them: those are round, the rest only from where they are seen.
  const passed = (y: number, z: number): boolean => !small && y < 4.6 && z > -17
  const globe = (round: boolean): Carver => { const c = new Carver(true); c.add(round ? new THREE.SphereGeometry(1, 18, 12) : new THREE.SphereGeometry(1, 7, 4), null, GLASS); return c }
  const bend = (points: readonly Spot[], r: number, steps = 4, sides = 3): THREE.BufferGeometry => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))), steps, r, sides)
  const bracket = (round: boolean): Carver => {
    const c = new Carver(true), steps = round ? 12 : 4, sides = round ? 7 : 3
    for (const a of [-1, -0.36, 0.36, 1]) c.add(bend([[0, -0.02, 0.3], [a * 0.1, -0.24, 0.16], [a * 0.24, -0.22, 0.02 - Math.cos(a) * 0.12], [a * 0.28, -0.07, 0.02 - Math.cos(a) * 0.16]], 0.013, steps, sides), null, brass)
    c.add(bend([[0, -0.05, 0.3], [0, -0.3, 0.16], [0, -0.1, 0.04], [0, 0.2, -0.06]], 0.016, steps, sides), null, brass)
    c.turned(0, -0.2, 0.3, [[0, 0], [0.1, 0.05], [0.14, 0.16], [0.08, 0.28], [0, 0.32]], brass, round ? 12 : 5)
    return c
  }

  // --- The great lamp: gilt bronze, three crowns of globes and its rain of crystal -----------------
  const [gx, gy, gz] = GREAT, bronze = new Carver()
  bronze.lamps = [{ at: [gx, gy - 0.6, gz], power: 1.6, tier: -1 }]
  bronze.turned(gx, gy - 1.5, gz, [[0, 0], [0.1, 0.06], [0.05, 0.16], [0.22, 0.34], [0.3, 0.52], [0.12, 0.74], [0.1, 1.2], [0.24, 1.42], [0.16, 1.66], [0.07, 1.9], [0.07, 2.6], [0.2, 2.78], [0.07, 2.95], [0.03, 3.1], [0.03, CEILING - gy + 1.5]], brass, 12)
  const drops: THREE.Vector3[] = []
  for (const [r, y, n, size] of [[1.42, -0.75, 18, 0.1], [0.92, 0.1, 12, 0.09], [0.46, 0.85, 6, 0.08]] as const) {
    bronze.add(new THREE.TorusGeometry(r, 0.035, 5, 40), new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(gx, gy + y, gz), brass)
    bronze.add(new THREE.TorusGeometry(r * 0.94, 0.02, 4, 40), new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(gx, gy + y - 0.13, gz), brass)
    for (let i = 0; i < n; i += 1) {
      const a = (i / n) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a)
      globes.push([gx + c * r, gy + y + 0.2, gz + s * r, size])
      if (i % 2 === 0) bronze.add(bend([[gx + c * 0.08, gy + y + 0.35, gz + s * 0.08], [gx + c * r * 0.5, gy + y - 0.22, gz + s * r * 0.5], [gx + c * r, gy + y, gz + s * r]], 0.02), null, brass)
      // Strings of drops from crown to crown.
      const inner_ = r === 0.46 ? 0.1 : r - 0.48, top = y + (r === 0.46 ? 0.75 : 0.85)
      for (let k = 1; k < (small ? 5 : 8); k += 1) { const t = k / (small ? 5 : 8), rr = r * 0.94 + (inner_ - r * 0.94) * t; drops.push(new THREE.Vector3(gx + Math.cos(a + 0.12) * rr, gy + y - 0.1 + (top - y) * t - Math.sin(Math.PI * t) * 0.24, gz + Math.sin(a + 0.12) * rr)) }
      drops.push(new THREE.Vector3(gx + c * r * 0.94, gy + y - 0.24, gz + s * r * 0.94))
    }
    await breathe()
  }
  await breathe()
  put(bronze.build(material))
  await breathe()
  const crystal = new Carver(true)
  crystal.add(new THREE.OctahedronGeometry(0.036), new THREE.Matrix4().makeScale(1, 2, 1), finish(0xfff0d0, { rough: 0.06, metal: 1, glow: 0.07 }))
  await repeat(crystal, drops.map(({ x, y, z }, i) => ({ x, y, z, yaw: i * 0.7, tier: -1 })), 1)

  for (const round of small ? [false] : [false, true]) {
    await repeat(globe(round), globes.filter(([, y, z]) => passed(y, z) === round).map(([x, y, z, k]) => ({ x, y, z, yaw: 0, k, tier: -1 })), 1)
    await repeat(bracket(round), arms.filter(({ at: [, y, z] }) => passed(y, z) === round).map(({ at: [x, y, z], nx, nz, big }) => ({ x, y, z, yaw: Math.atan2(nx, nz), k: big ? 1 : 0.76, tier: -1 })), 1)
  }

  return {
    group,
    dispose(): void { for (const child of group.children) { const mesh = child as THREE.InstancedMesh; mesh.geometry.dispose(); if (mesh.isInstancedMesh) mesh.dispose() } },
  }
}
