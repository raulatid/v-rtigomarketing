/**
 * What the belfry is shaped with: one mesh for all of it, stone, wood, iron and bronze, each vertex with its matter and with the bell
 * it moves with, if any. In the room's own metres (`belfryBells.ts`).
 */
import * as THREE from 'three'
import { handOver } from '../shape'
import type { Turns } from '../turns'

/** What a face is made of: the shader (`belfryShader.ts`) knows each by its number. */
export const MATTER = { ashlar: 0, moulding: 1, vault: 2, floor: 3, iron: 4, wood: 5, dark: 6, glass: 7, bronze: 8, round: 9, rope: 10 } as const
export type Matter = keyof typeof MATTER
export type Vec3 = readonly [number, number, number]
/** Moves with nothing. */
export const STILL = 255
/** Whether a vertex goes with a bell and its yoke, with its clapper, or along its rope. */
export const BODY = 0, TONGUE = 1, ROPE = 2

const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
export const unit = (a: Vec3): Vec3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l] }

export class Clay {
  private readonly position: number[] = []
  private readonly normal: number[] = []
  private readonly at: number[] = []
  private readonly tint: number[] = []
  private readonly kind: number[] = []
  private readonly index: number[] = []
  matter: Matter = 'ashlar'
  /** Times the colour of its matter: red, green and blue, 1 for as it is. */
  tone: Vec3 = [1, 1, 1]
  /** How much light reaches it: less in corners. */
  open = 1
  who = STILL
  what = BODY
  /** From where it is being drawn to the room. */
  private place: (p: Vec3) => Vec3 = (p) => p
  private turn: (n: Vec3) => Vec3 = (n) => n

  get corners(): number { return this.position.length / 3 }
  get triangles(): number { return this.index.length / 3 }

  /** All that `draw` lays is in a frame of its own: `right`, `up` and `back`, from `origin`. */
  within(origin: Vec3, right: Vec3, up: Vec3, back: Vec3, draw: () => void): void {
    const { place, turn } = this, spin = (n: Vec3): Vec3 => [right[0] * n[0] + up[0] * n[1] + back[0] * n[2], right[1] * n[0] + up[1] * n[1] + back[1] * n[2], right[2] * n[0] + up[2] * n[1] + back[2] * n[2]]
    this.place = (p) => { const q = spin(p); return place([origin[0] + q[0], origin[1] + q[1], origin[2] + q[2]]) }
    this.turn = (n) => turn(spin(n))
    draw()
    this.place = place
    this.turn = turn
  }

  vertex(p: Vec3, n: Vec3, u: number, v: number, open = this.open): number {
    const i = this.corners, q = this.place(p), m = this.turn(n)
    this.position.push(...q)
    this.normal.push(Math.round(m[0] * 127), Math.round(m[1] * 127), Math.round(m[2] * 127), 0)
    this.at.push(u, v)
    // A tone of one is half a byte: there may be twice as much.
    this.tint.push(...this.tone.map((c) => Math.round(Math.min(1, c / 2) * 255)), Math.round(open * 255))
    this.kind.push(MATTER[this.matter], this.who, this.what, 0)
    return i
  }
  face(a: number, b: number, c: number): void { this.index.push(a, b, c) }

  /** Four corners, anticlockwise from its front. `at`: where its first corner is on its matter; along and up, in metres. */
  quad(a: Vec3, b: Vec3, c: Vec3, d: Vec3, at?: readonly [number, number]): void {
    const n = unit(cross(sub(b, a), sub(d, a))), wide = Math.hypot(...sub(b, a)), tall = Math.hypot(...sub(d, a)), [u, v] = at ?? [a[0] * 0.7 + a[2] * 0.7 + this.corners * 0.137, a[1]]
    const i = this.vertex(a, n, u, v)
    this.vertex(b, n, u + wide, v)
    this.vertex(c, n, u + wide, v + tall)
    this.vertex(d, n, u, v + tall)
    this.index.push(i, i + 1, i + 2, i, i + 2, i + 3)
  }

  /** `skip`: the sides nobody sees, of `x`, `X`, `y`, `Y`, `z` and `Z`. */
  box(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, skip = ''): void {
    const has = (side: string): boolean => !skip.includes(side)
    if (has('Z')) this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [x0, y0])
    if (has('z')) this.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [-x1, y0])
    if (has('X')) this.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [-z1, y0])
    if (has('x')) this.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [z0, y0])
    if (has('Y')) this.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [x0, -z1])
    if (has('y')) this.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [x0, z0])
  }

  /**
   * A net of points: `across` by `along`, each worked out by `at`, which also says where it is on its matter. Its normals come from
   * its neighbours. `flip`: seen from the other side.
   */
  net(across: number, along: number, at: (i: number, j: number) => { p: Vec3; u: number; v: number; open?: number }, flip = false): void {
    const points = Array.from({ length: (across + 1) * (along + 1) }, (_, k) => at(k % (across + 1), Math.floor(k / (across + 1)))), row = across + 1, from = this.corners
    const get = (i: number, j: number): Vec3 => points[Math.max(0, Math.min(along, j)) * row + Math.max(0, Math.min(across, i))]!.p
    points.forEach(({ p, u, v, open }, k) => {
      const i = k % row, j = Math.floor(k / row)
      // Where a row shrinks to a point, its neighbour's slope will do.
      let one = sub(get(i + 1, j), get(i - 1, j))
      if (Math.hypot(...one) < 1e-6) one = sub(get(i + 1, j ? j - 1 : 1), get(i - 1, j ? j - 1 : 1))
      const n = unit(cross(one, sub(get(i, j + 1), get(i, j - 1))))
      this.vertex(p, flip ? [-n[0], -n[1], -n[2]] : n, u, v, open ?? this.open)
    })
    for (let j = 0; j < along; j += 1) for (let i = 0; i < across; i += 1) {
      const a = from + j * row + i, b = a + 1, c = a + row + 1, d = a + row
      if (flip) this.index.push(a, c, b, a, d, c)
      else this.index.push(a, b, c, a, c, d)
    }
  }

  /** Turned on the wheel, round `y`. `profile`: how far from the axis and how high, upwards from outside. */
  lathe(profile: readonly (readonly [number, number])[], sides: number, repeat = 1): void {
    let far = 0
    const run = profile.map(([r, y], j) => { const [r0, y0] = profile[j - 1] ?? [r, y]; return (far += Math.hypot(r - r0, y - y0)) })
    this.net(sides, profile.length - 1, (i, j) => { const a = (-i / sides) * Math.PI * 2, [r, y] = profile[j]!; return { p: [Math.sin(-a) * r, y, Math.cos(-a) * r], u: (i / sides) * repeat, v: run[j]! } })
  }

  /** A bar between two points. */
  rod(a: Vec3, b: Vec3, r: number, sides = 5): void {
    const axis = unit(sub(b, a)), one = unit(cross(axis, Math.abs(axis[1]) > 0.8 ? [1, 0, 0] : [0, 1, 0])), two = cross(axis, one), long = Math.hypot(...sub(b, a))
    const from = this.corners
    for (let i = 0; i < sides; i += 1) {
      const t = (i / sides) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), n: Vec3 = [one[0] * c + two[0] * s, one[1] * c + two[1] * s, one[2] * c + two[2] * s]
      this.vertex([a[0] + n[0] * r, a[1] + n[1] * r, a[2] + n[2] * r], n, i * 0.02, 0)
      this.vertex([b[0] + n[0] * r, b[1] + n[1] * r, b[2] + n[2] * r], n, i * 0.02, long)
    }
    for (let i = 0; i < sides; i += 1) { const p = from + i * 2, q = from + ((i + 1) % sides) * 2; this.index.push(p, q, q + 1, p, q + 1, p + 1) }
  }

  *build(): Turns<THREE.BufferGeometry> {
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.position), 3))
    yield
    geometry.setAttribute('aNormal', new THREE.BufferAttribute(new Int8Array(this.normal), 4, true))
    yield
    geometry.setAttribute('aAt', new THREE.BufferAttribute(new Float32Array(this.at), 2))
    yield
    geometry.setAttribute('aTint', new THREE.BufferAttribute(new Uint8Array(this.tint), 4, true))
    yield
    geometry.setAttribute('aKind', new THREE.BufferAttribute(new Uint8Array(this.kind), 4))
    yield
    geometry.setIndex(new THREE.BufferAttribute(this.corners < 65536 ? new Uint16Array(this.index) : new Uint32Array(this.index), 1))
    yield
    geometry.computeBoundingSphere()
    return handOver(geometry)
  }
}
