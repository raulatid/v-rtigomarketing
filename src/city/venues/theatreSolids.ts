/**
 * What the inside of the theatre is made of. Metres of its own: x to the right
 * as seen from the square, y up, z out towards the square from the façade, so
 * the house lies at negative z. Its lamps do not move: their light is worked
 * out here, vertex by vertex, and dimmed as one while the show is on.
 */
import * as THREE from 'three'

export type Spot = readonly [number, number, number]
const linear = (c: number): number => { const v = c / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }

/** What is drawn over a surface: the first seven are bands of the relief sheet, the rest the shaders work out. */
export const PATTERN = {
  plain: 0, railing: 1, scroll: 2, beads: 3, garland: 4, cartouche: 5, crest: 6, fringe: 7, tufted: 8, coffer: 9, cloth: 10, drape: 11, planks: 12, carpet: 13, painting: 14, marble: 15,
  /** Of the lobby: veined marble in its own colour, and a runner with its border. */
  veined: 16, runner: 23,
  /** Of the seats: a padded back, from its middle (0) to its frame (1), and the painted wood round it. */
  pad: 24, frame: 25,
  // Only on the stage. What of it is lit, or drawn at all, hangs from the level of its own channel: a wire with the
  // current going by, windows the glass finds, what is only there up to a level, a lamp, painted cloud, a row of lamps
  // that run, a board of bulbs that writes.
  windows: 17, fill: 18, lamp: 19, cloud: 20, chase: 21, bulbs: 22,
} as const
export interface Finish { rgb: Spot; rough: number; metal: number; /** Light caught by the nap of a velvet. */ sheen: number; pattern: number; glow: number }
export function finish(hex: number, { rough = 0.7, metal = 0, sheen = 0, pattern = 'plain', glow = 0 }: Partial<Omit<Finish, 'rgb' | 'pattern'>> & { pattern?: keyof typeof PATTERN } = {}): Finish {
  return { rgb: [linear((hex >> 16) & 255), linear((hex >> 8) & 255), linear(hex & 255)], rough, metal, sheen, pattern: PATTERN[pattern], glow }
}

/** A lamp of the house, and the floor it hangs from: one storey does not light the inside of the next. */
export interface Lamp { at: Spot; power: number; tier: number }
/** The middle of the lit stage, as the house sees it. */
const STAGE: Spot = [0, 4.4, -33.4]

/** What the lamps and the stage leave on a point that faces a way: only what hangs on its own storey reaches the inside of it. */
export function lit(lamps: readonly Lamp[], own: number, open: number, x: number, y: number, z: number, nx: number, ny: number, nz: number): readonly [number, number] {
  let house = 0
  for (const { at, power, tier } of lamps) {
    const share = tier < 0 ? open : own < 0 || tier === own ? 1 : 0.12
    if (share === 0) continue
    const dx = at[0] - x, dy = at[1] - y, dz = at[2] - z, d2 = dx * dx + dy * dy + dz * dz
    if (d2 > 90 && tier >= 0) continue
    // Wrapped a little round the corner: white walls send light everywhere.
    const facing = (dx * nx + dy * ny + dz * nz) / Math.sqrt(d2)
    if (facing > -0.3) house += (share * power * (facing + 0.3)) / (1.3 * (0.12 + d2))
  }
  const sx = STAGE[0] - x, sy = STAGE[1] - y, sz = STAGE[2] - z, s2 = sx * sx + sy * sy + sz * sz, far = Math.sqrt(s2) || 1
  return [house, ((Math.max(0, (sx * nx + sy * ny + sz * nz) / far + 0.12) * Math.max(0.05, -sz / far)) / (1 + s2 / 46)) * (0.35 + 0.65 * open)]
}

/** A line on the plan, walked with the house on the right: where, and the way out of it. */
export interface Step { x: number; z: number; nx: number; nz: number; s: number }
export type Line = readonly Step[]

export class Carver {
  private readonly at: number[] = []
  private readonly normal: number[] = []
  private readonly paints: number[] = []
  private readonly skins: number[] = []
  private readonly lights: number[] = []
  private readonly uvs: number[] = []
  private readonly index: number[] = []
  /** Which lamps reach what comes next, and what is left of the light of the great one and of the stage. */
  lamps: readonly Lamp[] = []
  tier = -1
  open = 1
  shade = 1
  /** Which of the stage's levels moves what comes next. */
  channel = 0
  constructor(private readonly copied = false) {}

  get corners(): number { return this.at.length / 3 }

  vertex(x: number, y: number, z: number, nx: number, ny: number, nz: number, f: Finish, u: number, v: number): number {
    const i = this.at.length / 3
    this.at.push(x, y, z)
    this.normal.push(Math.round(nx * 127), Math.round(ny * 127), Math.round(nz * 127), 0)
    this.paints.push(Math.round(Math.sqrt(f.rgb[0]) * 255), Math.round(Math.sqrt(f.rgb[1]) * 255), Math.round(Math.sqrt(f.rgb[2]) * 255), Math.round(f.glow * 255))
    this.skins.push(Math.round(f.rough * 255), Math.round(f.metal * 255), Math.round(f.sheen * 255), f.pattern)
    // What is repeated carries only its own shape: each copy brings its light.
    const [house, stage] = this.copied ? [0.62 + 0.38 * ny, 0.9] : lit(this.lamps, this.tier, this.open, x, y, z, nx, ny, nz)
    this.lights.push(Math.round(Math.min(1, Math.sqrt(house * this.shade * 0.25)) * 255), Math.round(Math.min(1, Math.sqrt(stage * this.shade)) * 255), Math.round(this.shade * 255), this.channel)
    this.uvs.push(u, v)
    return i
  }
  face(a: number, b: number, c: number): void { this.index.push(a, b, c) }
  /** Another place on the drawing for a corner already laid. */
  retouch(corner: number, u: number, v: number): void { this.uvs[corner * 2] = u; this.uvs[corner * 2 + 1] = v }
  /** The same for all of them since one, from where each is. */
  stretch(from: number, to: (x: number, y: number) => readonly [number, number]): void {
    for (let i = from; i < this.corners; i += 1) this.retouch(i, ...to(this.at[i * 3]!, this.at[i * 3 + 1]!))
  }

  /** Four corners, anticlockwise from the side that is seen, in as many pieces as its light needs. */
  sheet(a: Spot, b: Spot, c: Spot, d: Spot, f: Finish, nu = 1, nv = 1, u = 1, v = 1): void {
    const e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]] as const, g = [d[0] - a[0], d[1] - a[1], d[2] - a[2]] as const
    const n = [e[1] * g[2] - e[2] * g[1], e[2] * g[0] - e[0] * g[2], e[0] * g[1] - e[1] * g[0]] as const, l = Math.hypot(...n) || 1
    const from = this.corners
    for (let j = 0; j <= nv; j += 1) for (let i = 0; i <= nu; i += 1) {
      const s = i / nu, t = j / nv, mix = (k: 0 | 1 | 2): number => (a[k] * (1 - s) + b[k] * s) * (1 - t) + (d[k] * (1 - s) + c[k] * s) * t
      this.vertex(mix(0), mix(1), mix(2), n[0] / l, n[1] / l, n[2] / l, f, s * u, t * v)
    }
    this.net(from, nu, nv)
  }
  /** Joins a grid of corners laid row by row. */
  net(from: number, nu: number, nv: number): void {
    for (let j = 0; j < nv; j += 1) for (let i = 0; i < nu; i += 1) {
      const k = from + j * (nu + 1) + i
      this.index.push(k, k + 1, k + nu + 2, k, k + nu + 2, k + nu + 1)
    }
  }
  /** `standing`: nobody will see it from below. */
  box(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, f: Finish, front: Finish = f, standing = false): void {
    const w = x1 - x0, h = y1 - y0, d = z1 - z0
    this.sheet([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], front, 1, 1, front.pattern ? 1 : w, front.pattern ? 1 : h)
    this.sheet([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], f, 1, 1, w, h)
    this.sheet([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], f, 1, 1, d, h)
    this.sheet([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], f, 1, 1, d, h)
    this.sheet([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], f, 1, 1, w, d)
    if (!standing) this.sheet([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], f, 1, 1, w, d)
  }
  /** Any solid of three's, put in its place. */
  add(source: THREE.BufferGeometry, place: THREE.Matrix4 | null, f: Finish): void {
    if (place) source.applyMatrix4(place)
    const p = source.getAttribute('position'), n = source.getAttribute('normal'), uv = source.getAttribute('uv'), from = this.corners
    for (let i = 0; i < p.count; i += 1) this.vertex(p.getX(i), p.getY(i), p.getZ(i), n.getX(i), n.getY(i), n.getZ(i), f, uv ? uv.getX(i) : 0, uv ? uv.getY(i) : 0)
    const { index } = source
    if (index) for (let i = 0; i < index.count; i += 1) this.index.push(from + index.getX(i))
    else for (let i = 0; i < p.count; i += 1) this.index.push(from + i)
    source.dispose()
  }
  /** A turned solid: (radius, height) pairs from its foot. */
  turned(x: number, y: number, z: number, profile: readonly (readonly [number, number])[], f: Finish, sides = 8): void {
    this.add(new THREE.LatheGeometry(profile.map(([r, h]) => new THREE.Vector2(r, h)), sides), new THREE.Matrix4().makeTranslation(x, y, z), f)
  }

  /**
   * A profile of (out, up) steps run along a line, seen from inside the house:
   * the underside first, up the front and over the top. Each step has its own finish.
   */
  sweep(line: Line, y: number, profile: readonly (readonly [number, number])[], finishes: readonly (Finish | null)[], tile = 1): void {
    for (let k = 0; k + 1 < profile.length; k += 1) {
      const f = finishes[k]
      if (!f) continue
      const [o0, h0] = profile[k]!, [o1, h1] = profile[k + 1]!, long = Math.hypot(o1 - o0, h1 - h0) || 1
      const no = -(h1 - h0) / long, ny = (o1 - o0) / long, from = this.corners, banded = f.pattern > 0 && f.pattern < 8
      for (const [o, h, v] of [[o0, h0, 0], [o1, h1, banded ? 1 : long]] as const) {
        for (const p of line) this.vertex(p.x + p.nx * o, y + h, p.z + p.nz * o, p.nx * no, ny, p.nz * no, f, p.s / tile, v)
      }
      this.net(from, line.length - 1, 1)
    }
  }

  build(material: THREE.Material): THREE.Mesh {
    const geometry = new THREE.BufferGeometry()
    this.fill(geometry)
    const mesh = new THREE.Mesh(geometry, material)
    mesh.matrixAutoUpdate = false
    return mesh
  }
  fill(geometry: THREE.BufferGeometry): void {
    geometry.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(this.at), 3))
    geometry.setAttribute('aNormal', new THREE.BufferAttribute(Int8Array.from(this.normal), 4, true))
    geometry.setAttribute('aPaint', new THREE.BufferAttribute(Uint8Array.from(this.paints), 4, true))
    geometry.setAttribute('aSkin', new THREE.BufferAttribute(Uint8Array.from(this.skins), 4))
    geometry.setAttribute('aLight', new THREE.BufferAttribute(Uint8Array.from(this.lights), 4, true))
    geometry.setAttribute('aUv', new THREE.BufferAttribute(Float32Array.from(this.uvs), 2))
    geometry.setIndex(new THREE.BufferAttribute(Uint32Array.from(this.index), 1))
    geometry.computeBoundingSphere()
  }
}

/** The part of a line between two points of its length. */
export const between = (line: Line, from: number, to: number): Line => line.filter(({ s }) => s >= from && s <= to)
/** The point of a line at a length of it. */
export function along(line: Line, s: number): Step {
  let i = 1
  while (i < line.length - 1 && line[i]!.s < s) i += 1
  const a = line[i - 1]!, b = line[i]!, t = Math.max(0, Math.min(1, (s - a.s) / (b.s - a.s)))
  const nx = a.nx + (b.nx - a.nx) * t, nz = a.nz + (b.nz - a.nz) * t, l = Math.hypot(nx, nz)
  return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, nx: nx / l, nz: nz / l, s }
}
/** A line through points of the plan, cut into equal steps. */
export function lineOf(points: readonly (readonly [number, number])[], step: number): Line {
  const lengths = [0]
  for (let i = 1; i < points.length; i += 1) lengths.push(lengths[i - 1]! + Math.hypot(points[i]![0] - points[i - 1]![0], points[i]![1] - points[i - 1]![1]))
  const total = lengths[lengths.length - 1]!, n = Math.max(1, Math.round(total / step)), out: Step[] = []
  let k = 1
  for (let i = 0; i <= n; i += 1) {
    const s = (total * i) / n
    while (k < points.length - 1 && lengths[k]! < s) k += 1
    const a = points[k - 1]!, b = points[k]!, l = lengths[k]! - lengths[k - 1]!, t = Math.min(1, (s - lengths[k - 1]!) / l)
    out.push({ x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, nx: 0, nz: 0, s })
  }
  // The way out: across the walk, averaged over both sides of each point.
  return out.map((p, i) => {
    const a = out[Math.max(0, i - 1)]!, b = out[Math.min(n, i + 1)]!, l = Math.hypot(b.x - a.x, b.z - a.z)
    return { ...p, nx: -(b.z - a.z) / l, nz: (b.x - a.x) / l }
  })
}
