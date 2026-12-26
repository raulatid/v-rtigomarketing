/**
 * The square before the doors, as whoever stands on it sees it: the slabs with their joints, and the snow lying on them with an
 * edge and a thickness of its own. In the landmark it is the shader that snows, and from a few steps its snow is a cloud: here
 * it is carved, and the shader only gives it its lumps. It covers the landmark's (`theatreDoors.ts`) and goes a little further:
 * its rim comes down to the pavement of the city and is under the snow, so there is neither a step nor a line.
 */
import { LAYER } from '../landmarks/layers'
import { type Mason, paint, type Stone } from '../landmarks/mason'
import { sheltered } from './theatreDoors'

const SLATE = paint(0x8a8076, 'slate'), SNOW = paint(0xe2edfe, 'plaster')
/** Half the front of the house, how far under the city's own pavement it ends, and how high it lies: over the slabs of the landmark and under the step of the porch, and further out over their rim too. */
const HALF = 18.49, TOP = 0.04, RIM = 0.052, FOOT = -0.012
/** How far out they go, a little more than the landmark's, whose rim stands out by a hand here and there, and how much further theirs takes to come down. */
export const reach = (u: number): number => 3.45 + 5.6 * Math.sqrt(Math.max(0, 1 - (u / (HALF + 0.4)) ** 2))
export const LIP = 0.5
/** As far as the snow goes past them. */
const OUT = 2.2
/** The squares the snow is laid by, in metres, and into how many its edge is cut: before the doors, round about and along the wings. */
const SQUARE = 0.64
const finest = (u: number, d: number): 8 | 4 | 2 => (Math.abs(u) < 3.6 && d < 7 ? 8 : Math.abs(u) < 9 ? 4 : 2)

const clamp = (x: number): number => Math.max(0, Math.min(1, x))
const soft = (a: number, b: number, x: number): number => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) }
const chance = (i: number, j: number): number => { const h = Math.imul(Math.imul(i, 374761393) + Math.imul(j, 668265263) ^ 0x5bf03635, 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296 }
/** From 0 to 1, a lump to a metre or so. */
function lumps(x: number, y: number): number {
  const i = Math.floor(x), j = Math.floor(y), p = x - i, q = y - j, s = p * p * (3 - 2 * p), t = q * q * (3 - 2 * q), a = chance(i, j), b = chance(i + 1, j), c = chance(i, j + 1)
  return a + (b - a) * s + (c - a) * t + (a - b - c + chance(i + 1, j + 1)) * s * t
}

/** Metres to where the rim begins to come down, from inside. */
const edge = (u: number, d: number): number => Math.min(reach(u) - d, HALF - Math.abs(u))
/** The height of the slabs. */
export function level(u: number, d: number): number {
  const e = edge(u, d)
  return e >= 0 ? TOP + (RIM - TOP) * clamp(d - 1.7) : RIM + (FOOT - RIM) * clamp(-e / LIP)
}
/** Metres from the way that everybody has trodden to the doors: under zero, on it. */
const way = (u: number, d: number): number => Math.abs(u - 0.3 * Math.sin(d * 0.6 + 0.4)) - 0.95 - 0.07 * d

/** Over zero there is snow, and the more the deeper: none under the canopy, little where people walk, and along the rim what was pushed there. */
export function snow(u: number, d: number): number {
  // The wind takes it a little way in under the canopy, here more than there, and out there it ends as it likes.
  const out = Math.max(d - 3.95, Math.abs(u) - 7.55) + 1.1 * (lumps(u * 0.8 + 20, d * 0.3) - 0.5), e = edge(u, d), far = -0.35 - 1.5 * lumps(u * 0.5 + 60, 2.5)
  if (out < -0.7 || e < far - 0.4) return -1
  return 0.36 + 0.85 * (lumps(u * 0.42 + 3, d * 0.42 + 40) - 0.5) + 0.5 * (lumps(u * 1.3, d * 1.3 + 9) - 0.5) + 0.3 * (lumps(u * 4.1, d * 4.1) - 0.5) + 0.13 * (lumps(u * 11, d * 11) - 0.5)
    + 0.6 * soft(1.5, 0.2, e) - 1.5 * soft(0.6, -0.3, out) - 0.95 * soft(0.35, -0.3, way(u, d)) - 1.6 * soft(far + 0.4, far - 0.4, e)
}
/** How thick it lies: a lip, the drift behind it, and the bank that was left at each side of the way. Away from both it is level to the last hair, and one piece does for many. */
const thick = (f: number, u: number, d: number): number => { const bank = way(u, d); return 0.007 + soft(0, 0.16, f) * (0.02 + 0.028 * soft(0, 0.35, bank) * soft(0.85, 0.4, bank)) }

/** What the lamps of the porch leave out here. Their light and what comes back from the walls do not get to the rim: there it is the street's, as on the pavement of the city next to it. */
const lit = sheltered(0, 0)
const UP = [0, 1, 0] as const
function lamps(u: number, d: number): { shade: number; lamp: number } {
  const { shade, lamp = 0 } = lit(u, 0, d, UP), e = edge(u, d), street = soft(2.6, 0, e)
  return { shade: shade * (1 - 0.28 * street), lamp: lamp * soft(-0.4, 2.6, e) + 0.2 * soft(-1, 4.6, e) + 0.035 * street }
}

/** The slabs: they lie on their side for the shader, that snows on whatever looks up. `rest` now and then, as below. */
async function slabs(m: Mason, rest: () => Promise<void>): Promise<void> {
  const was = m.weather, rows = [0, 0.07, 0.14, 0.21, 0.29, 0.37, 0.45, 0.53, 0.62, 0.71, 0.8, 0.9, 1], across: number[] = [-HALF - LIP, -HALF], side = [0, 0.02, 1] as const
  for (let i = 1; i < 36; i += 1) across.push(-HALF + (i / 36) * HALF * 2)
  across.push(HALF, HALF + LIP)
  m.weather = { cell: 99, at: (u, _y, d) => ({ ...lamps(u, d), light: 0, faded: 0 }) }
  /** From the porch and the walls to the rim by parts, and then down. */
  const at = (u: number, k: number): readonly [number, number, number] => { const r = reach(u), from = Math.abs(u) < 6 ? 0.88 : 0.02, d = k < rows.length ? from + (r - from) * rows[k]! : r + LIP; return [u, level(u, d), d] }
  for (let i = 0; i + 1 < across.length; i += 1) {
    for (let k = 0; k < rows.length; k += 1) m.quad(at(across[i]!, k + 1), at(across[i + 1]!, k + 1), at(across[i + 1]!, k), at(across[i]!, k), SLATE, 0.5, 1, [side, side, side, side])
    if (i % 6 === 5) await rest()
  }
  m.weather = was
}

type Spot = readonly [u: number, d: number, high: number]
/** The snow, by squares: whole where it is level, and by smaller and smaller pieces towards its edge, that is cut where it ends and not by any square. */
async function drifts(m: Mason, rest: () => Promise<void>): Promise<void> {
  const across = Math.ceil((HALF + OUT) / SQUARE), deep = Math.ceil((reach(0) + OUT) / SQUARE), f = new Float32Array(81), h = new Float32Array(f.length)
  for (let j = 0; j < deep; j += 1) {
    for (let i = -across; i < across; i += 1) {
      const u0 = i * SQUARE, d0 = j * SQUARE, n = finest(u0 + SQUARE / 2, d0 + SQUARE / 2), s = SQUARE / n, row = n + 1
      if (edge(Math.min(Math.abs(u0), Math.abs(u0 + SQUARE)), d0) < -OUT || (d0 + SQUARE < 2.7 && Math.abs(u0) < 5.5)) continue
      for (let b = 0; b <= n; b += 1) for (let a = 0; a <= n; a += 1) {
        const u = u0 + a * s, d = d0 + b * s, k = b * row + a
        f[k] = snow(u, d)
        h[k] = Math.max(level(u, d), 0) + thick(f[k]!, u, d)
      }
      // Where its neighbour goes by larger pieces, the side they share goes by them too: otherwise one would see through the seam.
      for (const [i1, j1, from, step] of [[-1, 0, 0, row], [1, 0, n, row], [0, -1, 0, 1], [0, 1, n * row, 1]] as const) {
        const large = n / finest(u0 + (i1 + 0.5) * SQUARE, d0 + (j1 + 0.5) * SQUARE)
        if (large > 1) for (let k = 0; k < n; k += 1) if (k % large) {
          const t = (k % large) / large, a = from + (k - (k % large)) * step, b = a + large * step
          for (const all of [f, h]) all[from + k * step] = all[a]! * (1 - t) + all[b]! * t
        }
      }
      const high = (a: number, b: number): number => h[Math.max(0, Math.min(n, b)) * row + Math.max(0, Math.min(n, a))]!
      m.weather = {
        cell: 99,
        // What rises away from the doors has their light on it, and the far side of each lump has not.
        at(u, _y, d) {
          const a = Math.round((u - u0) / s), b = Math.round((d - d0) / s), rise = (high(a, b + 1) - high(a, b - 1)) / (b > 0 && b < n ? 2 * s : s), { shade, lamp } = lamps(u, d)
          return { shade, lamp: lamp * (1 + Math.max(-0.5, Math.min(0.6, 3.2 * rise))), light: 0, faded: 0 }
        },
      }
      const lay = (...p: readonly Spot[]): void => {
        const q = p.map(([u, d, y]) => [u, y, d] as const)
        for (let k = 1; k + 1 < q.length; k += 2) m.quad(q[0]!, q[k]!, q[k + 1]!, q[Math.min(k + 2, q.length - 1)]!, SNOW, 1, 1, [UP, UP, UP, UP])
      }
      const spot = (a: number, b: number): Spot => [u0 + a * s, d0 + b * s, h[b * row + a]!]
      const piece = (a: number, b: number, w: number): void => {
        const corners = [[a, b + w], [a + w, b + w], [a + w, b], [a, b]] as const, [c00, c10, c01, c11] = [h[b * row + a]!, h[b * row + a + w]!, h[(b + w) * row + a]!, h[(b + w) * row + a + w]!]
        let some = false, all = true, flat = true
        for (let y = 0; y <= w; y += 1) for (let x = 0; x <= w; x += 1) {
          const k = (b + y) * row + a + x, p = x / w, q = y / w
          if (f[k]! > 0) some = true; else all = false
          if (Math.abs((c00 * (1 - p) + c10 * p) * (1 - q) + (c01 * (1 - p) + c11 * p) * q - h[k]!) > (x % w && y % w ? 0.0025 : 0.0002)) flat = false
        }
        if (!some) return
        if (all && (flat || w === 1)) { lay(...corners.map(([x, y]) => spot(x, y))); return }
        if (w > 1) { const v = w / 2; for (const [x, y] of [[0, 0], [v, 0], [0, v], [v, v]] as const) piece(a + x, b + y, v); return }
        const cut: Spot[] = []
        corners.forEach(([x, y], k) => {
          const [x1, y1] = corners[(k + 1) % 4]!, here = f[y * row + x]!, there = f[y1 * row + x1]!, from = spot(x, y), to = spot(x1, y1)
          if (here > 0) cut.push(from)
          if (here > 0 !== there > 0) { const t = here / (here - there); cut.push([from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t, from[2] + (to[2] - from[2]) * t]) }
        })
        lay(...cut)
      }
      piece(0, 0, n)
      if (i % 6 === 0) await rest()
    }
  }
  m.weather = null
}

/** The whole of it, over whatever of the landmark is under it, and the snow over its slabs (`layers.ts`). */
export async function square(m: Mason, rest: () => Promise<void>): Promise<Stone> {
  await slabs(m, rest)
  await drifts(m, rest)
  const stone = m.carve()
  for (let i = 3; i < stone.face.length; i += 4) stone.face[i] = stone.face[i]! + LAYER * (stone.face[i] === SNOW.kind ? 2 : 1)
  return stone
}
