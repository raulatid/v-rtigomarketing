/** Solids of the show: outlines given depth with soft edges, and boxes. Metres; a face looks at +z. */
import * as THREE from 'three'

export type Point = [number, number]
export type Ring = Point[]
export const area = (ring: Ring): number => ring.reduce((sum, [x, y], i) => { const [a, b] = ring[(i + 1) % ring.length]!; return sum + x * b - a * y }, 0) / 2
export const inside = ([x, y]: Point, ring: Ring): boolean => {
  let on = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i, i += 1) { const [ax, ay] = ring[i]!, [bx, by] = ring[j]!; if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) on = !on }
  return on
}
/** The outline of a box with round corners, anticlockwise from its right. */
export function rounded(w: number, h: number, r: number, n = 8): Ring {
  const ring: Ring = []
  for (const [cx, cy, from] of [[w / 2 - r, h / 2 - r, 0], [r - w / 2, h / 2 - r, 1], [r - w / 2, r - h / 2, 2], [w / 2 - r, r - h / 2, 3]] as const) for (let i = 0; i <= n; i += 1) { const a = ((from + i / n) * Math.PI) / 2; ring.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]) }
  return ring
}

/** A step of a section run round an outline: how far in from it, how deep, and which way it faces there (out, forward). */
export interface Rib { in: number; z: number; out: number; on: number }
/** From the back edge to the front one: flat sides and round corners of the radii given. */
export function section(depth: number, front: number, back = 0, steps = 4): Rib[] {
  const ribs: Rib[] = []
  for (let i = 0; back > 0 && i <= steps; i += 1) { const a = (i / steps) * Math.PI / 2; ribs.push({ in: back * (1 - Math.sin(a)), z: back * (1 - Math.cos(a)), out: Math.sin(a), on: -Math.cos(a) }) }
  if (!back) ribs.push({ in: 0, z: 0, out: 1, on: 0 })
  for (let i = 0; i <= steps; i += 1) { const a = (i / steps) * Math.PI / 2; ribs.push({ in: front * (1 - Math.cos(a)), z: depth - front + front * Math.sin(a), out: Math.cos(a), on: Math.sin(a) }) }
  return ribs
}

export class Form {
  private readonly p: number[] = []
  private readonly n: number[] = []
  private readonly uv: number[] = []
  private readonly tag: number[] = []
  private readonly index: number[] = []
  /** Goes with every corner laid from now on: which part it is, and its turn among its fellows. */
  part = 0
  turn = 0

  get corners(): number { return this.p.length / 3 }
  vertex(x: number, y: number, z: number, nx: number, ny: number, nz: number, u = 0, v = 0): number {
    this.p.push(x, y, z)
    this.n.push(nx, ny, nz)
    this.uv.push(u, v)
    this.tag.push(this.part, this.turn)
    return this.p.length / 3 - 1
  }
  face(a: number, b: number, c: number): void { this.index.push(a, b, c) }

  /** Four corners, anticlockwise as seen. */
  sheet(a: readonly [number, number, number], b: readonly [number, number, number], c: readonly [number, number, number], d: readonly [number, number, number]): void {
    const e = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = e.cross(new THREE.Vector3(d[0] - a[0], d[1] - a[1], d[2] - a[2])).normalize(), k = this.corners
    for (const [[x, y, z], u, v] of [[a, 0, 0], [b, 1, 0], [c, 1, 1], [d, 0, 1]] as const) this.vertex(x, y, z, n.x, n.y, n.z, u, v)
    this.index.push(k, k + 1, k + 2, k, k + 2, k + 3)
  }

  /** A box with every edge a little round. */
  box(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, soft = 0.02): void {
    this.solid([rounded(x1 - x0, y1 - y0, Math.min(soft, (x1 - x0) / 2.01, (y1 - y0) / 2.01), 3)], section(z1 - z0, soft, soft, 3), [(x0 + x1) / 2, (y0 + y1) / 2, z0], true)
  }

  /**
   * An outline with its holes, given depth. The section goes round every ring; `caps` closes the front, and the back
   * if asked. Smooth along a curve, sharp at a corner.
   */
  solid(rings: readonly Ring[], ribs: readonly Rib[], at: readonly [number, number, number] = [0, 0, 0], back = false): void {
    const shift = (ring: Ring, by: number): Ring => (by === 0 ? ring : ring.map(([x, y], i): Point => {
      const [ax, ay] = ring[(i + ring.length - 1) % ring.length]!, [bx, by_] = ring[(i + 1) % ring.length]!, p = Math.hypot(x - ax, y - ay) || 1, q = Math.hypot(bx - x, by_ - y) || 1
      const nx = (y - ay) / p + (by_ - y) / q, ny = -((x - ax) / p + (bx - x) / q), l = Math.hypot(nx, ny) || 1, reach = by / Math.max(0.45, l / 2)
      return [x - (nx / l) * reach, y - (ny / l) * reach]
    }))
    // Where an outline narrows to less than its round edge the inner one would cross itself: then it gets less.
    const last = ribs[ribs.length - 1]!
    let share = 1, front: Ring[] = [], tiles: number[][] = []
    for (const some of [1, 0.6, 0.3, 0]) {
      share = some
      front = rings.map((ring) => shift(ring, last.in * share))
      tiles = THREE.ShapeUtils.triangulateShape(front[0]!.map(([x, y]) => new THREE.Vector2(x, y)), front.slice(1).map((ring) => ring.map(([x, y]) => new THREE.Vector2(x, y))))
      const all = front.flat(), covered = tiles.reduce((sum, [a, b, c]) => sum + Math.abs((all[b!]![0] - all[a!]![0]) * (all[c!]![1] - all[a!]![1]) - (all[b!]![1] - all[a!]![1]) * (all[c!]![0] - all[a!]![0])) / 2, 0), whole = front.reduce((sum, ring) => sum + area(ring), 0)
      if (Math.abs(covered - whole) < Math.abs(whole) * 0.01) break
    }
    const [ox, oy, oz] = at
    for (const side of back ? [1, -1] : [1]) {
      const from = this.corners, z = side > 0 ? last.z : ribs[0]!.z, flat = side > 0 ? front.flat() : rings.map((ring) => shift(ring, ribs[0]!.in * share)).flat()
      this.part += 1
      for (const [x, y] of flat) this.vertex(ox + x, oy + y, oz + z, 0, 0, side, x, y)
      this.part -= 1
      for (const [a, b, c] of tiles) this.index.push(...(side > 0 ? [from + a!, from + b!, from + c!] : [from + a!, from + c!, from + b!]))
    }
    for (const ring of rings) {
      const n = ring.length, rows = ribs.map((rib) => shift(ring, rib.in * share))
      const normal = (i: number): Point => { const [ax, ay] = ring[i % n]!, [bx, by] = ring[(i + 1) % n]!, l = Math.hypot(bx - ax, by - ay) || 1; return [(by - ay) / l, -(bx - ax) / l] }
      let run = 0
      for (let i = 0; i < n; i += 1) {
        const j = (i + 1) % n, own = normal(i), long = Math.hypot(ring[j]![0] - ring[i]![0], ring[j]![1] - ring[i]![1])
        if (long < 1e-6) continue
        const blend = (other: Point): Point => { if (other[0] * own[0] + other[1] * own[1] < 0.8) return own; const x = other[0] + own[0], y = other[1] + own[1], l = Math.hypot(x, y); return [x / l, y / l] }
        const ends = [blend(normal(i + n - 1)), blend(normal(i + 1))] as const, from = this.corners
        ribs.forEach((rib, r) => { for (const [e, k] of [[0, i], [1, j]] as const) this.vertex(ox + rows[r]![k]![0], oy + rows[r]![k]![1], oz + rib.z, ends[e][0] * rib.out, ends[e][1] * rib.out, rib.on, run + e * long, rib.z) })
        for (let r = 0; r + 1 < ribs.length; r += 1) { const k = from + r * 2; this.index.push(k, k + 1, k + 3, k, k + 3, k + 2) }
        run += long
      }
    }
  }

  /** Any solid of three's, put in its place. */
  add(source: THREE.BufferGeometry, place?: THREE.Matrix4): void {
    if (place) source.applyMatrix4(place)
    const p = source.getAttribute('position'), n = source.getAttribute('normal'), uv = source.getAttribute('uv'), from = this.corners, { index } = source
    for (let i = 0; i < p.count; i += 1) this.vertex(p.getX(i), p.getY(i), p.getZ(i), n.getX(i), n.getY(i), n.getZ(i), uv?.getX(i) ?? 0, uv?.getY(i) ?? 0)
    for (let i = 0; i < (index?.count ?? p.count); i += 1) this.index.push(from + (index ? index.getX(i) : i))
    source.dispose()
  }

  fill(geometry = new THREE.BufferGeometry()): THREE.BufferGeometry {
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3))
    geometry.setAttribute('normal', new THREE.BufferAttribute(Int8Array.from(this.n, (v) => Math.round(v * 127)), 3, true))
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2))
    geometry.setAttribute('aTag', new THREE.Float32BufferAttribute(this.tag, 2))
    geometry.setIndex(this.index)
    return geometry
  }
}
