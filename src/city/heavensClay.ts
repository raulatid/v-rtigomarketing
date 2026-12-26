/** What flies over the city, in one solid each: smooth skins between rings, painted, and told which limb they belong to. */
import * as THREE from 'three'

export type Tint = readonly [number, number, number]
/** Where a limb goes through: x, y, z, and how thick it is there across and through. */
export type Ring = readonly [x: number, y: number, z: number, across: number, through?: number]
type Point = readonly [number, number, number]

interface Piece { vertex: number; vertices: number; index: number; indices: number }

export const mix = (a: number, b: number, t: number): number => a + (b - a) * t
/** Through every ring, without corners. */
function flow(rings: readonly Ring[], t: number): [number, number, number, number, number] {
  const s = t * (rings.length - 1), i = Math.min(rings.length - 2, Math.floor(s)), f = s - i
  const at = (k: number, c: number): number => { const ring = rings[Math.max(0, Math.min(rings.length - 1, k))]!; return ring[c] ?? ring[3] }
  return [0, 1, 2, 3, 4].map((c) => {
    const a = at(i - 1, c), b = at(i, c), d = at(i + 1, c), e = at(i + 2, c)
    return b + 0.5 * f * (d - a + f * (2 * a - 5 * b + 4 * d - e + f * (3 * (b - d) + e - a)))
  }) as [number, number, number, number, number]
}

export class Clay {
  private readonly position: number[] = []
  private readonly normal: number[] = []
  private readonly skin: number[] = []
  private readonly rig: number[] = []
  private readonly index: number[] = []
  /** What the next pieces hang from: which of the flying things, which of its limbs, and where in its stride it is (0 to 1). */
  unit = 0
  limb = 0
  beat = 0
  /** What comes next is for when it is a few pixels: the same rings with half the sides, and no more pieces between them than they need. */
  plain = false

  get corners(): number { return this.index.length }

  /** A skin `long` by `wide` pieces; `round` when it closes on itself. `burn` is light of its own. */
  sheet(long: number, wide: number, round: boolean, at: (u: number, v: number) => Point, tint: Tint, burn = 0, ends?: readonly [number, number]): this {
    const first = this.position.length / 3, row = round ? wide : wide + 1
    for (let i = 0; i <= long; i += 1) for (let k = 0; k < row; k += 1) {
      this.position.push(...at(i / long, k / wide))
      this.normal.push(0, 0, 0)
      this.skin.push(...tint, burn)
      this.rig.push(ends ? ends[i === 0 ? 0 : 1] : this.unit, this.limb, this.beat * 255, 0)
    }
    const { position: p, normal: n } = this
    for (let i = 0; i < long; i += 1) for (let k = 0; k < wide; k += 1) {
      const a = first + i * row + k, b = first + i * row + ((k + 1) % row), c = a + row, d = b + row
      for (const [q, r, s] of [[a, c, b], [b, c, d]] as const) {
        const q0 = p[q * 3]!, q1 = p[q * 3 + 1]!, q2 = p[q * 3 + 2]!
        const ux = p[r * 3]! - q0, uy = p[r * 3 + 1]! - q1, uz = p[r * 3 + 2]! - q2, vx = p[s * 3]! - q0, vy = p[s * 3 + 1]! - q1, vz = p[s * 3 + 2]! - q2
        const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx
        if (x * x + y * y + z * z < 1e-14) continue
        this.index.push(q, r, s)
        for (const o of [q, r, s]) { n[o * 3]! += x; n[o * 3 + 1]! += y; n[o * 3 + 2]! += z }
      }
    }
    return this
  }

  /** A body along its rings, shut at both ends. */
  body(rings: readonly Ring[], tint: Tint, sides = 8, steps = rings.length * 2, burn = 0): this {
    if (this.plain) {
      sides = Math.max(3, Math.round(sides * 0.5))
      steps = Math.max(1, Math.min(steps, rings.length - 1))
    }
    const spine = Array.from({ length: steps + 1 }, (_, i) => flow(rings, i / steps))
    // The ends of what is thinner than a pixel are open.
    const open = this.plain && spine[steps]![3] < 0.09 ? 1 : 0, long = steps + 2 - 2 * open
    return this.sheet(long, sides, true, (u, v) => {
      const i = Math.round(u * long) + open, k = Math.max(0, Math.min(steps, i - 1)), here = spine[k]!
      if (i === 0 || i === steps + 2) return [here[0], here[1], here[2]]
      const a = spine[Math.max(0, k - 1)]!, b = spine[Math.min(steps, k + 1)]!
      let tx = b[0] - a[0], ty = b[1] - a[1], tz = b[2] - a[2]
      const l = Math.hypot(tx, ty, tz) || 1
      tx /= l; ty /= l; tz /= l
      // Across is as near as it can be to the thing's own right hand, unless it runs that way itself.
      const [rx, rz] = Math.abs(tx) < 0.9 ? [1, 0] : [0, 1], along = tx * rx + tz * rz
      let ax = rx - tx * along, ay = -ty * along, az = rz - tz * along
      const m = Math.hypot(ax, ay, az)
      ax /= m; ay /= m; az /= m
      const turn = v * Math.PI * 2, c = Math.cos(turn) * here[3], s = Math.sin(turn) * here[4]
      return [here[0] + ax * c + (ty * az - tz * ay) * s, here[1] + ay * c + (tz * ax - tx * az) * s, here[2] + az * c + (tx * ay - ty * ax) * s]
    }, tint, burn)
  }

  ball(x: number, y: number, z: number, r: number, tint: Tint, burn = 0, sides = 8, tall = r, deep = r): this {
    if (this.plain) sides = r < 0.1 ? 3 : 5
    return this.sheet(this.plain ? sides - 1 : Math.max(4, sides - 2), sides, true, (u, v) => {
      const a = u * Math.PI, b = v * Math.PI * 2
      return [x + Math.sin(a) * Math.cos(b) * r, y + Math.cos(a) * tall, z - Math.sin(a) * Math.sin(b) * deep]
    }, tint, burn)
  }

  crate(x: number, y: number, z: number, w: number, h: number, d: number, tint: Tint, burn = 0): this {
    for (const [ax, ay, az, bx, by, bz] of [[1, 0, 0, 0, 1, 0], [0, 1, 0, 0, 0, 1], [0, 0, 1, 1, 0, 0]] as const) for (const s of [-1, 1]) {
      const nx = (ay * bz - az * by) * s, ny = (az * bx - ax * bz) * s, nz = (ax * by - ay * bx) * s
      this.sheet(1, 1, false, (u, v) => {
        const p = (u * 2 - 1) * s, q = v * 2 - 1
        return [x + (ax * p + bx * q + nx) * w * 0.5, y + (ay * p + by * q + ny) * h * 0.5, z + (az * p + bz * q + nz) * d * 0.5]
      }, tint, burn)
    }
    return this
  }

  /** Marks what a function models, to have it again. */
  piece(make: () => void): Piece {
    const vertex = this.position.length / 3, index = this.index.length
    make()
    return { vertex, vertices: this.position.length / 3 - vertex, index, indices: this.index.length - index }
  }
  /** The same piece `x` metres aside, with the unit and the stride of now. */
  again({ vertex, vertices, index, indices }: Piece, x: number): void {
    const moved = this.position.length / 3 - vertex, { position: p, normal: n, skin, rig } = this
    for (let i = vertex; i < vertex + vertices; i += 1) {
      p.push(p[i * 3]! + x, p[i * 3 + 1]!, p[i * 3 + 2]!)
      n.push(n[i * 3]!, n[i * 3 + 1]!, n[i * 3 + 2]!)
      skin.push(skin[i * 4]!, skin[i * 4 + 1]!, skin[i * 4 + 2]!, skin[i * 4 + 3]!)
      rig.push(this.unit, rig[i * 4 + 1]!, this.beat * 255, 0)
    }
    for (let i = index; i < index + indices; i += 1) this.index.push(this.index[i]! + moved)
  }

  build(): THREE.BufferGeometry {
    const geometry = new THREE.BufferGeometry(), { normal: n } = this
    const facing = new Int8Array((n.length / 3) * 4)
    for (let i = 0, o = 0; i < n.length; i += 3, o += 4) {
      const l = Math.hypot(n[i]!, n[i + 1]!, n[i + 2]!) || 1
      for (let c = 0; c < 3; c += 1) facing[o + c] = Math.round((n[i + c]! / l) * 127)
    }
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(this.position, 3))
    geometry.setAttribute('aFacing', new THREE.BufferAttribute(facing, 4, true))
    // The square root keeps the dark coats apart in eight bits.
    geometry.setAttribute('aSkin', new THREE.BufferAttribute(Uint8Array.from(this.skin, (value) => Math.round(Math.sqrt(Math.min(1, value)) * 255)), 4, true))
    geometry.setAttribute('aRig', new THREE.BufferAttribute(Uint8Array.from(this.rig), 4))
    geometry.setIndex(this.index)
    return geometry
  }
}
