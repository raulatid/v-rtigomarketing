/**
 * How each kind of tree of Murcia grows: a skeleton of bark and, over it, heads of leaves with dark between them. A crown
 * is grown once, whole; what is seen of it goes with the distance. Every card of leaves has a rank from nought to one, and
 * the shader folds those over what a crown keeps and widens the rest (`crownsShader.ts`): nobody sees it change.
 */
import * as THREE from 'three'
import { SHEET } from './crownsLeaves'
import { seeded } from './shape'
import { atOnce, type Turns } from './turns'

export const ORANGE = 0, PALM = 1, CYPRESS = 2, PLANE = 3, FIG = 4, LAUREL = 5, JACARANDA = 6, PINE = 7
/** Up to this rank the leaves are in the shorter index too. `crownsShader.ts` reads the same share. */
export const KEPT = 0.4
type V3 = readonly [number, number, number]

/** What a triangle is, as the shader reads it; over it, eight times the number of its sheet. */
const LEAF = 0, WOOD = 1, HEART = 2, FRUIT = 3, BULB = 4, SOIL = 5
const UP = new THREE.Vector3(0, 1, 0)

export interface Grown {
  /** The whole of it, what is left from farther away, and the bulbs it wears at Christmas. In the first two, what has no holes comes first. */
  near: THREE.BufferGeometry
  mid: THREE.BufferGeometry
  /** Corners of the index of each that are bark, hearts and earth. */
  solid: readonly [near: number, mid: number]
  bulbs: THREE.BufferGeometry | null
  /** Metres as modelled: the instance brings its own. */
  radius: number
  height: number
  /** Half the width of what the picture of it has to hold, its foot and its top. */
  box: readonly [number, number, number]
  /** A palm: the picture is of its crown, that starts where the trunk ends. */
  crowned: boolean
  /** Metres across a card of its leaves, for each metre of its radius. */
  card: number
  /** What nobody sees through, however one looks at it: half as wide as it is, its middle and half its height. Nothing, if there are always gaps. */
  core: readonly [number, number, number]
}

class Plant {
  private readonly position: number[] = []
  private readonly normal: number[] = []
  private readonly cell: number[] = []
  private readonly part: number[] = []
  private readonly spread: number[] = []
  /** Triangles by when they are drawn: what hides most goes first. */
  private readonly faces: { order: number; rank: number; corners: number[] }[] = []
  readonly random: () => number
  /** `radius` and `height` are the metres of the tree as modelled. */
  constructor(seed: number, readonly radius: number, readonly height: number) { this.random = seeded(seed) }

  /** `open`: how little of the crown covers it. `sway`: how much the wind takes it. `across`: metres, for what faces the eye. */
  point(p: V3, n: V3, u: number, v: number, type: number, open: number, sway: number, across = 0, spread: V3 = [0, 0, 0], rank = -1): number {
    const { radius: r, height: h } = this
    this.position.push(p[0] / r, p[1] / h, p[2] / r)
    this.spread.push(spread[0] / r, spread[1] / h, spread[2] / r, rank)
    const nx = n[0] * r, ny = n[1] * h, nz = n[2] * r, l = Math.hypot(nx, ny, nz) || 1
    this.normal.push(nx / l, ny / l, nz / l)
    this.cell.push(u, v)
    this.part.push(type, open, sway, across)
    return this.position.length / 3 - 1
  }
  face(order: number, rank: number, ...corners: number[]): void { this.faces.push({ order, rank, corners }) }

  /** A stem along points, each with its radius; its bark is laid out in metres. `fine`: only for whoever is near. */
  stem(points: readonly V3[], radii: readonly number[], sides: number, open = 0.8, flute = 0, fine = false): void {
    const axis = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), n = new THREE.Vector3()
    let run = 0
    points.forEach((p, i) => {
      const before = points[Math.max(0, i - 1)]!, after = points[Math.min(points.length - 1, i + 1)]!, r = radii[i]!
      axis.set(after[0] - before[0], after[1] - before[1], after[2] - before[2]).normalize()
      a.crossVectors(axis, Math.abs(axis.y) > 0.9 ? n.set(1, 0, 0) : UP).normalize()
      b.crossVectors(axis, a)
      if (i) run += Math.hypot(p[0] - before[0], p[1] - before[1], p[2] - before[2])
      for (let k = 0; k <= sides; k += 1) {
        const t = (k / sides) * Math.PI * 2, wide = r * (1 + flute * Math.cos(t * 3 + 1))
        n.copy(a).multiplyScalar(Math.cos(t)).addScaledVector(b, Math.sin(t))
        const at = this.point([p[0] + n.x * wide, p[1] + n.y * wide, p[2] + n.z * wide], [n.x, n.y, n.z], (k / sides) * Math.PI * 2 * Math.max(r, 0.05), run, WOOD, open, 0)
        if (i > 0 && k > 0) this.face(1, fine ? 1 : 0, at - 1, at, at - sides - 2, at, at - sides - 1, at - sides - 2)
      }
    })
  }

  /** The dark heart behind the leaves: a closed, uneven ball. It is there to be guessed at through them, never to be seen. */
  lump(centre: V3, size: V3, sides: number, rings: number, sheet: number, open: number, rough = 0.16): void {
    const spots: number[][] = []
    for (let j = 0; j <= rings; j += 1) {
      const up = -Math.cos((Math.PI * j) / rings), wide = Math.sin((Math.PI * j) / rings), pole = j === 0 || j === rings
      const ring: number[] = []
      for (let k = 0; k < (pole ? 1 : sides); k += 1) {
        const t = ((k + (j % 2) * 0.5) / sides) * Math.PI * 2, r = 1 + (this.random() - 0.5) * 2 * rough
        const x = Math.cos(t) * wide, z = Math.sin(t) * wide
        ring.push(this.point([centre[0] + x * size[0] * r, centre[1] + up * size[1] * r, centre[2] + z * size[2] * r], [x / size[0], up / size[1], z / size[2]],
          0, 0, HEART + 8 * sheet, open * (1 + 0.5 * up), 0.4))
      }
      spots.push(ring)
    }
    for (let j = 0; j < rings; j += 1) {
      const low = spots[j]!, high = spots[j + 1]!
      for (let k = 0; k < sides; k += 1) {
        const l0 = low[k % low.length]!, l1 = low[(k + 1) % low.length]!, h0 = high[k % high.length]!, h1 = high[(k + 1) % high.length]!
        if (low.length === 1) this.face(0, 0, l0, h0, h1)
        else if (high.length === 1) this.face(0, 0, l0, h0, l1)
        else if (j % 2) this.face(0, 0, l0, h0, l1, l1, h0, h1)
        else this.face(0, 0, l0, h0, h1, l0, h1, l1)
      }
    }
  }

  /** A card of leaves. `lean` turns it away from lying flat on the crown, 0 flat, 1 any way. `half`: the left half of the sheet. */
  card(at: V3, out: V3, w: number, h: number, sheet: number, open: number, lean: number, upright = false, half = false, rank = this.random()): void {
    const n = new THREE.Vector3(...out).normalize(), q = new THREE.Quaternion()
    const jitter = (): number => (this.random() - 0.5) * 2 * lean
    // More on end than the crown is there: laid flat on its top they would be lines for whoever walks under it.
    n.set(n.x + jitter(), upright ? 0 : n.y * 0.6 + jitter(), n.z + jitter()).normalize()
    q.setFromUnitVectors(new THREE.Vector3(0, 0, 1), n)
    if (upright) q.setFromAxisAngle(UP, Math.atan2(n.x, n.z))
    else q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), this.random() * 6.283))
    const flip = this.random() < 0.5 ? -1 : 1
    const lit: V3 = [out[0] * 0.8 + n.x * 0.35, out[1] * 0.8 + n.y * 0.35, out[2] * 0.8 + n.z * 0.35]
    const [a, b, c, d] = ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([cx, cy]) => {
      const p = new THREE.Vector3((cx * w) / 2, (cy * h) / 2, 0).applyQuaternion(q)
      return this.point([at[0] + p.x, at[1] + p.y, at[2] + p.z], lit, half ? 0.25 + cx * 0.24 : 0.5 + cx * flip * 0.5, 0.5 - cy * 0.5, LEAF + 8 * sheet, open, 1, 0, [p.x, p.y, p.z], rank)
    }) as [number, number, number, number]
    this.face(2, rank, a, b, c, a, c, d)
  }

  /** What always faces the eye: an orange, a bulb. */
  sprite(at: V3, out: V3, type: number, across: number): void {
    const [a, b, c, d] = ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([u, v]) => this.point(at, out, u, v, type, 1, 1, across)) as [number, number, number, number]
    this.face(3, this.random(), a, b, c, a, c, d)
  }

  /** The tree's square of earth, with its kerb of iron. */
  pit(half: number): void {
    const quad = (x0: number, z0: number, x1: number, z1: number, y: number, tone: number): void => {
      const [a, b, c, d] = ([[x0, z0], [x1, z0], [x1, z1], [x0, z1]] as const).map(([x, z]) => this.point([x, y, z], [0, 1, 0], tone, 0, SOIL, 0.8, 0)) as [number, number, number, number]
      this.face(1.5, 1, a, c, b, a, d, c)
    }
    const k = 0.05
    quad(-half, -half, half, half, 0.012, 0)
    quad(-half - k, -half - k, half + k, -half, 0.03, 1)
    quad(-half - k, half, half + k, half + k, 0.03, 1)
    quad(-half - k, -half, -half, half, 0.03, 1)
    quad(half, -half, half + k, half, 0.03, 1)
  }

  /** Bulbs wound round a trunk. */
  wind(from: number, to: number, r: (y: number) => number, count: number, turns: number, across = 0.026): void {
    for (let i = 0; i < count; i += 1) {
      const t = i / (count - 1), a = t * turns * Math.PI * 2, y = from + (to - from) * t, wide = r(y) + 0.02
      this.sprite([Math.cos(a) * wide, y, Math.sin(a) * wide], [Math.cos(a), 0, Math.sin(a)], BULB, across)
    }
  }

  /** `crown`: its height starts where the trunk ends, which the shader knows by a sway over two. */
  raise(crown?: Plant): { near: THREE.BufferGeometry; mid: THREE.BufferGeometry; solid: readonly [number, number] } {
    const shift = this.position.length / 3, parts: readonly Plant[] = crown ? [this, crown] : [this]
    const near = new THREE.BufferGeometry(), mid = new THREE.BufferGeometry()
    for (const [name, size, of] of [['position', 3, (p: Plant) => p.position], ['normal', 3, (p: Plant) => p.normal], ['aCell', 2, (p: Plant) => p.cell], ['aPart', 4, (p: Plant) => p.part], ['aCard', 4, (p: Plant) => p.spread]] as const) {
      const attribute = new THREE.Float32BufferAttribute(parts.flatMap(of), size)
      if (name === 'aPart') for (let i = shift; i < attribute.count; i += 1) attribute.setZ(i, attribute.getZ(i) + 2)
      near.setAttribute(name, attribute)
      mid.setAttribute(name, attribute)
    }
    const all = parts.flatMap((p, i) => p.faces.map((face) => ({ ...face, corners: i ? face.corners.map((c) => c + shift) : face.corners })))
    all.sort((a, b) => a.order - b.order || a.rank - b.rank)
    const some = all.filter(({ order, rank }) => rank < (order === 1 ? 1 : KEPT)), count = (faces: typeof all): number => faces.reduce((n, { order, corners }) => n + (order < 2 ? corners.length : 0), 0)
    near.setIndex(all.flatMap((face) => face.corners))
    mid.setIndex(some.flatMap((face) => face.corners))
    return { near, mid, solid: [count(all), count(some)] }
  }
  /** How far its leaves reach, for the picture of it. */
  measure(): readonly [number, number, number] {
    let wide = 0, low = Infinity, high = 0
    for (let i = 0; i < this.position.length; i += 3) {
      wide = Math.max(wide, Math.hypot(this.position[i]!, this.position[i + 2]!) * this.radius)
      low = Math.min(low, this.position[i + 1]! * this.height)
      high = Math.max(high, this.position[i + 1]! * this.height)
    }
    return [wide * 0.98, Math.max(low, -this.height), high]
  }
}

/** Even points on a ball. */
const onBall = (i: number, count: number): V3 => {
  const y = 1 - (2 * (i + 0.5)) / count, r = Math.sqrt(1 - y * y), a = i * 2.39996
  return [Math.cos(a) * r, y, Math.sin(a) * r]
}

interface Head { at: V3; size: V3; out: V3; cards: number; card: number; sheets: readonly number[]; heart?: number; ragged?: number }
/** One head of a crown: leaves all round it, the ones that look into the crown left out, and its dark heart. `out`: which way is outside, nought to one long. */
function head(plant: Plant, { at, size, out, cards, card, sheets, heart = 0.62, ragged = 0.2 }: Head): void {
  const { random } = plant
  if (heart) plant.lump(at, [size[0] * heart, size[1] * heart, size[2] * heart], 6, 4, sheets[0]!, 0.16)
  for (let k = 0; k < cards; k += 1) {
    const leaf = onBall(k, cards), away = leaf[0] * out[0] + leaf[1] * out[1] + leaf[2] * out[2]
    if (away < -0.3) continue
    // Some twigs stand out of the rest: that is the outline.
    const far = 0.80 + ragged * random() + (random() < 0.16 ? 0.16 : 0), w = card * (0.78 + 0.46 * random())
    const lit: V3 = [leaf[0] * 0.65 + out[0] * 0.5, leaf[1] * 0.75 + out[1] * 0.45, leaf[2] * 0.65 + out[2] * 0.5]
    plant.card([at[0] + leaf[0] * size[0] * far, at[1] + leaf[1] * size[1] * far, at[2] + leaf[2] * size[2] * far], lit, w, w, sheets[Math.floor(random() * sheets.length)]!,
      // Shade is what gives it body: open to the sky on the heads' tops, shut where two of them meet.
      Math.min(1, 0.26 + 0.40 * Math.max(0, leaf[1]) + 0.42 * Math.max(0, away) + 0.16 * (far - 0.9)), 0.72)
  }
}

interface Round { wide: number; tall: number; middle: number; fork: number; girth: number; heads: number; big: number; cards: number; card: number; sheets: readonly number[]; fruit: number }
/** The bitter orange of every street in the centre, with its fruit in December. */
const orange = (): Grown => round(new Plant(7, 1.45, 4.3), { wide: 1.45, tall: 1.24, middle: 3.02, fork: 1.85, girth: 0.095, heads: 10, big: 0.70, cards: 19, card: 0.62, sheets: [SHEET.orange, SHEET.orange2], fruit: 62 })
/** The dark evergreens of the Gran Vía, kept round by the shears. */
const laurel = (): Grown => round(new Plant(8, 2.7, 8.2), { wide: 2.7, tall: 2.65, middle: 5.4, fork: 2.9, girth: 0.14, heads: 14, big: 1.22, cards: 20, card: 1.05, sheets: [SHEET.laurel], fruit: 0 })

/** A dense crown on a short trunk: heads close to one another, and a heart behind them all. */
function round(plant: Plant, { wide, tall, middle, fork, girth, heads, big, cards, card, sheets, fruit }: Round): Grown {
  const { random } = plant
  plant.stem([[0, 0, 0], [0.02, 0.25, 0], [-0.03, fork * 0.6, 0.03], [0.02, fork, 0]], [girth * 1.6, girth * 1.1, girth * 0.93, girth], 7)
  for (let i = 0; i < 5; i += 1) {
    const a = i * 1.256 + 0.3, out = (0.38 + random() * 0.17) * wide, top = middle - tall * (0.32 - random() * 0.16)
    plant.stem([[0.02, fork * 0.95, 0], [Math.cos(a) * out * 0.45, fork + (top - fork) * 0.35, Math.sin(a) * out * 0.45], [Math.cos(a) * out, top, Math.sin(a) * out]], [girth * 0.65, girth * 0.53, girth * 0.34], 5, 0.5, 0, i > 2)
  }
  plant.pit(0.55)
  plant.lump([0, middle, 0], [wide * 0.6, tall * 0.6, wide * 0.6], 8, 4, sheets[0]!, 0.1)
  const reach = wide - big * 0.86, up = tall - big * 0.8
  for (let i = 0; i < heads; i += 1) {
    // Cut from below: the crown starts where a person can walk under it.
    const out = onBall(i, heads), y = Math.max(-0.7, out[1]), r = big * (0.84 + 0.32 * random()), away = 0.9 + 0.2 * random()
    head(plant, { at: [out[0] * reach * away, middle + y * up, out[2] * reach * away], size: [r, r * 0.86, r], out, cards, card, sheets, heart: 0.58 })
  }
  const lights = new Plant(107, plant.radius, plant.height)
  for (let i = 0; i < fruit; i += 1) {
    const out = onBall(i, fruit), y = out[1] * 0.76 - 0.12, r = 0.92 + 0.08 * random()
    plant.sprite([(out[0] + (random() - 0.5) * 0.12) * wide * r, middle + y * tall * r, (out[2] + (random() - 0.5) * 0.12) * wide * r], [out[0], y, out[2]], FRUIT, 0.043)
  }
  lights.wind(0.3, fork * 0.97, () => girth, Math.round(fork * 19), fork * 4.4)
  const bulbs = Math.round(54 * (wide / 1.45) ** 0.8)
  for (let i = 0; i < bulbs; i += 1) {
    const out = onBall(i, bulbs)
    lights.sprite([out[0] * wide * 1.03, middle + Math.max(-0.88, out[1]) * tall * 1.03, out[2] * wide * 1.03], out, BULB, 0.03)
  }
  return done(plant, card, lights, [wide * 0.78, middle, tall * 0.76])
}
const done = (plant: Plant, card: number, lights: Plant | null = null, core: Grown['core'] = [0, 0, 0]): Grown => ({ ...plant.raise(), bulbs: lights?.raise().near ?? null, radius: plant.radius, height: plant.height, box: plant.measure(), crowned: false, card: card / plant.radius, core })

interface Fork { at: V3; dir: THREE.Vector3; depth: number }
/** A limb that forks to the twig. Answers with where every fork and every tip is. */
function limb(plant: Plant, from: V3, dir: THREE.Vector3, length: number, r: number, depth: number, wide: number, found: Fork[]): Fork[] {
  const { random } = plant
  const bend = new THREE.Vector3(random() - 0.5, random() * 0.5, random() - 0.5).multiplyScalar(length * 0.22)
  const half: V3 = [from[0] + dir.x * length * 0.5 + bend.x, from[1] + dir.y * length * 0.5 + bend.y, from[2] + dir.z * length * 0.5 + bend.z]
  const end: V3 = [from[0] + dir.x * length, from[1] + dir.y * length, from[2] + dir.z * length]
  plant.stem([from, half, end], [r, r * 0.85, r * (depth === 0 ? 0.35 : 0.72)], 3 + Math.min(4, depth + 1), 0.6 + 0.1 * (3 - depth), 0, depth < 2)
  found.push({ at: end, dir, depth })
  if (depth === 0) return found
  const n = depth === 1 || random() < 0.35 ? 3 : 2, turn = random() * 6.283
  const side = new THREE.Vector3().crossVectors(dir, Math.abs(dir.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : UP).normalize()
  for (let k = 0; k < n; k += 1) {
    const axis = side.clone().applyAxisAngle(dir, turn + (k * 6.283) / n), next = dir.clone().applyAxisAngle(axis, wide * (0.38 + random() * 0.34))
    next.y += 0.1
    limb(plant, end, next.normalize(), length * (0.62 + random() * 0.16), r * (n === 3 ? 0.56 : 0.66), depth - 1, wide, found)
  }
  return found
}

/** A plane with the pale bark that peels, its limbs forking to the twig and few leaves left. */
function plane(): Grown {
  const plant = new Plant(21, 4.3, 14.2), { random } = plant, forks: Fork[] = []
  plant.stem([[0, 0, 0], [0.02, 0.4, 0], [0.05, 2.2, 0.04], [0, 4.3, 0]], [0.4, 0.29, 0.24, 0.25], 9, 0.9, 0.05)
  plant.pit(0.7)
  for (let i = 0; i < 4; i += 1) {
    const a = i * 1.571 + random() * 0.6, lean = 0.42 + random() * 0.26
    limb(plant, [0, 4.15, 0], new THREE.Vector3(Math.cos(a) * Math.sin(lean), Math.cos(lean), Math.sin(a) * Math.sin(lean)), 3.3 + random() * 0.7, 0.155, 3, 1, forks)
  }
  const lights = new Plant(121, plant.radius, plant.height), card = 1.6
  for (const { at, dir, depth } of forks) {
    if (depth < 3) {
      const out: V3 = [at[0] / 4.3, (at[1] - 9.2) / 5, at[2] / 4.3], w = card * (0.8 + 0.5 * random())
      plant.card([at[0] + dir.x * w * 0.2, at[1] + dir.y * w * 0.2, at[2] + dir.z * w * 0.2], out, w, w, random() < 0.5 ? SHEET.plane : SHEET.plane2, 0.55 + 0.13 * (2 - depth) + 0.2 * Math.max(0, out[1]), 0.9)
    }
    lights.sprite(depth ? [at[0], at[1] - 0.1, at[2]] : at, [0, -1, 0], BULB, 0.032)
  }
  lights.wind(0.4, 4.1, (y) => 0.27 - y * 0.005, 78, 13)
  return done(plant, card, lights)
}

/** Many trunks from low down and an umbrella of ferns on them, that the sky shows through. */
function jacaranda(): Grown {
  const plant = new Plant(24, 4.4, 9.4), { random } = plant, forks: Fork[] = []
  plant.stem([[0, 0, 0], [0.03, 0.3, 0], [0.1, 1.3, 0.05], [0.05, 2.3, 0]], [0.3, 0.2, 0.17, 0.18], 8, 0.8, 0.06)
  plant.pit(0.6)
  for (let i = 0; i < 4; i += 1) {
    const a = i * 1.571 + random() * 0.7, lean = 0.5 + random() * 0.3
    limb(plant, [0.05, 2.2, 0], new THREE.Vector3(Math.cos(a) * Math.sin(lean), Math.cos(lean), Math.sin(a) * Math.sin(lean)), 2.7 + random() * 0.6, 0.125, 3, 1.15, forks)
  }
  const lights = new Plant(124, plant.radius, plant.height), card = 2.05
  for (const { at, dir, depth } of forks) {
    if (depth > 1) continue
    const away = Math.hypot(at[0], at[2]) / 4.4, out: V3 = [at[0] / 4.6, 0.55 - 0.35 * away, at[2] / 4.6]
    for (let k = 0; k < (depth ? 1 : 2); k += 1) {
      const w = card * (0.75 + 0.5 * random()), to = 0.25 * w
      // The ferns lie nearly flat, one over another, as the plates of the crown do.
      plant.card([at[0] + dir.x * to + (random() - 0.5) * 0.8, at[1] + dir.y * to * 0.6 + (random() - 0.4) * 0.5, at[2] + dir.z * to + (random() - 0.5) * 0.8], [out[0] * 0.6, 0.8, out[2] * 0.6], w, w, SHEET.jacaranda, k ? 0.85 : 0.58, 0.62)
    }
    if (!depth) lights.sprite(at, [0, -1, 0], BULB, 0.032)
  }
  lights.wind(0.3, 2.2, () => 0.19, 44, 8)
  return done(plant, card, lights)
}

/** The Aleppo pine of the parks: a trunk that leans, bare half the way up, and clouds of needles in storeys with air between them. */
function pine(): Grown {
  const plant = new Plant(27, 4.2, 13), { random } = plant, trunk = (t: number): V3 => [Math.sin(t * 2.2) * 0.7, t * 11.6, Math.sin(t * 3.1) * 0.35]
  plant.stem([0, 0.04, 0.25, 0.5, 0.75, 1].map(trunk), [0.42, 0.3, 0.25, 0.2, 0.13, 0.05], 8, 0.8, 0.07)
  const card = 1.75
  for (let i = 0; i < 15; i += 1) {
    const t = i / 14, a = i * 2.39996 + random() * 0.5, y = 0.46 + 0.52 * t, foot = trunk(y - 0.06), far = (3.5 - 2.9 * t ** 1.5) * (0.62 + 0.5 * random()), c = Math.cos(a), s = Math.sin(a)
    const at: V3 = [foot[0] + c * far, 11.9 * y + 0.5 + 0.6 * random(), foot[2] + s * far], r = 1.0 + 0.5 * random() + 0.2 * (1 - t)
    plant.stem([foot, [foot[0] + c * far * 0.5, foot[1] + 0.2, foot[2] + s * far * 0.5], [at[0], at[1] - 0.25, at[2]]], [0.1, 0.07, 0.03], 5, 0.5, 0, i % 2 > 0)
    head(plant, { at, size: [r, r * 0.58, r], out: [c * 0.35, 0.62, s * 0.35], cards: 17, card, sheets: [SHEET.pine], heart: 0.4, ragged: 0.34 })
  }
  return done(plant, card)
}

/** The Moreton Bay figs: a trunk of many stems, roots like walls and a roof of leaves twenty metres wide. */
function fig(): Grown {
  const plant = new Plant(33, 10, 16), { random } = plant, lights = new Plant(133, 10, 16)
  plant.stem([[0, 0, 0], [0, 0.9, 0], [0, 3.6, 0]], [1.25, 0.95, 0.8], 14, 0.4, 0.16)
  for (let i = 0; i < 11; i += 1) {
    // Roots: tall where they leave the trunk, sunk a few metres away.
    const a = i * 0.571 + random() * 0.25, far = 2.6 + random() * 2.2, c = Math.cos(a), s = Math.sin(a), w = Math.cos(a + 0.35), v = Math.sin(a + 0.35)
    plant.stem([[c * 0.55, 1.7, s * 0.55], [c * 1.15, 0.62, s * 1.15], [c * 2, 0.2, s * 2], [w * far, -0.05, v * far]], [0.3, 0.3, 0.21, 0.06], 5, 0.5, 0, i % 2 > 0)
  }
  for (let i = 0; i < 9; i += 1) {
    const a = i * 0.698 + random() * 0.3, far = 3.4 + random() * 2.8, c = Math.cos(a), s = Math.sin(a), top = 8 + random() * 2.4
    plant.stem([[c * 0.5, 1.6, s * 0.5], [c * 1.1, 4.1, s * 1.1], [c * far * 0.6, 6.2, s * far * 0.6], [c * far, top, s * far]], [0.42, 0.36, 0.25, 0.12], 7, 0.45, 0, i % 2 > 0)
    plant.stem([[c * 1.1, 4.1, s * 1.1], [Math.cos(a + 0.4) * far * 0.8, 5.5, Math.sin(a + 0.4) * far * 0.8], [Math.cos(a + 0.5) * (far + 2.4), 7.2, Math.sin(a + 0.5) * (far + 2.4)]], [0.2, 0.15, 0.07], 5, 0.4, 0, true)
  }
  // The roof is made of heads, none like the next: broad low ones round the edge, and some that stand over the rest.
  const heads = 28, card = 2.1, sheets = [SHEET.fig, SHEET.fig2]
  plant.lump([0, 9.7, 0], [6.4, 3.6, 6.4], 9, 4, SHEET.fig, 0.08)
  for (let i = 0; i < heads; i += 1) {
    const raw = onBall(i, heads), y = Math.max(-0.42, raw[1]), spread = (raw[1] < -0.42 ? 0.9 : 1) * (0.9 + 0.2 * random()), big = 2.75 * (0.72 + 0.6 * random())
    const at: V3 = [raw[0] * 7.4 * spread, 9.7 + y * 4.2 * (0.9 + 0.25 * random()), raw[2] * 7.4 * spread]
    head(plant, { at, size: [big, big * 0.8, big], out: [raw[0], y, raw[2]], cards: 38, card, sheets, heart: 0.56 })
    for (let k = 0; k < 30; k += 1) {
      const a = random() * 6.283, up = random() * 1.6 - 0.6, r = Math.sqrt(Math.max(0, 1 - up * up))
      const spot: V3 = [at[0] + Math.cos(a) * r * big * 1.2, at[1] + up * big * 1.05, at[2] + Math.sin(a) * r * big * 1.2]
      // Only over the roof as a whole, never inside the next head.
      if (Math.hypot(spot[0] / 9.6, (spot[1] - 9.7) / 6.6, spot[2] / 9.6) > 0.86) lights.sprite(spot, [Math.cos(a), up, Math.sin(a)], BULB, 0.06)
    }
  }
  lights.wind(0.9, 4.6, (y) => 1.5 - Math.abs(y - 2.4) * 0.12, 170, 10, 0.034)
  return done(plant, card, lights, [7.4, 10, 4.3])
}

/** Tight as a brush: a spindle of upright sprays. */
function cypress(): Grown {
  const plant = new Plant(41, 0.82, 9.6), { random } = plant, card = 0.78
  const girth = (t: number): number => 0.82 * Math.sin(Math.PI * Math.min(1, 0.14 + 0.86 * t ** 0.62)) ** 0.75
  plant.stem([[0, 0, 0], [0, 0.9, 0]], [0.16, 0.12], 7)
  plant.lump([0, 4.9, 0], [0.5, 4.4, 0.5], 7, 7, SHEET.cypress, 0.2)
  for (let i = 0; i < 116; i += 1) {
    const t = (i + 0.5) / 116, a = i * 2.39996, r = girth(t) * (0.70 + 0.16 * random()), w = card * (0.7 + 0.5 * random())
    plant.card([Math.cos(a) * r, 0.5 + t * 8.9, Math.sin(a) * r], [Math.cos(a), 0.22, Math.sin(a)], w, w * 2, SHEET.cypress, 0.45 + 0.55 * random(), 0.6, true)
  }
  return done(plant, card, null, [0.5, 4.9, 3.7])
}

/** The date palm of the huerta: a trunk of cut leaf stalks, a ball of arching fronds, amber dates. */
function palm(): Grown {
  // The crown is measured from the top of the trunk, in radii: a tall palm has no longer leaves.
  const wide = 3, trunk = new Plant(51, wide, 10), lights = new Plant(151, wide, 10), points: V3[] = [], radii: number[] = []
  for (let i = 0; i <= 16; i += 1) {
    const t = i / 16
    points.push([Math.sin(t * 2.4) * 0.12, t * 10, 0])
    radii.push((0.235 - 0.05 * t + (i === 0 ? 0.1 : 0)) * (i % 2 ? 1.04 : 0.97))
  }
  trunk.stem(points, radii, 12, 0.85)
  lights.wind(0.4, 9.6, (y) => 0.25 - y * 0.004, 150, 24)
  trunk.pit(0.6)
  const crown = new Plant(52, wide, wide), { random } = crown, top = Math.sin(2.4) * 0.12
  // What is left of the leaves of other years, under the green ones.
  crown.stem([[top, -0.75, 0], [top, -0.4, 0], [top, 0.05, 0], [top, 0.35, 0]], [0.2, 0.33, 0.36, 0.12], 10, 0.6)
  const fronds = 54, joints = 5
  for (let i = 0; i < fronds; i += 1) {
    const t = i / fronds, a = i * 2.39996 + random() * 0.2, length = 3.25 * (0.86 + 0.2 * random()) * (t < 0.12 ? 0.8 : 1), rank = random()
    let slope = 1.42 - t ** 0.85 * 2.1, r = 0.1, y = 0.1
    const droop = (1 + 0.45 * random()) / joints, half = 0.5, c = Math.cos(a), s = Math.sin(a), old = t > 0.94, row: number[][] = []
    for (let j = 0; j <= joints; j += 1) {
      const v = j / joints, taper = Math.sin(Math.PI * Math.min(1, 0.2 + v * 0.78)) ** 0.6, fold = 0.3
      const n: V3 = [-Math.sin(slope) * c * 0.4 + c * 0.35, Math.cos(slope) * 0.55 + 0.25 - t * 0.35, -Math.sin(slope) * s * 0.4 + s * 0.35]
      const across = (side: number): number => {
        const w = side * half * taper, rise = Math.abs(w) * fold, wing: V3 = [-Math.sin(slope) * c * rise - s * w, Math.cos(slope) * rise, -Math.sin(slope) * s * rise + c * w]
        return crown.point([top + c * r + wing[0], y + wing[1], s * r + wing[2]], n, 0.5 + side * 0.47, 0.985 - v * 0.97, LEAF + 8 * SHEET.frond, (old ? 0.3 : 0.75) + 0.25 * v, 0.6 + v, 0, wing, rank)
      }
      row.push([across(-1), across(0), across(1)])
      if (j) for (let k = 1; k < 3; k += 1) { const p = row[j - 1]!, q = row[j]!; crown.face(2, rank, p[k - 1]!, p[k]!, q[k]!, p[k - 1]!, q[k]!, q[k - 1]!) }
      r += (Math.cos(slope) * length) / joints
      y += (Math.sin(slope) * length) / joints
      slope -= droop * (0.7 + 0.9 * v)
    }
  }
  for (let i = 0; i < 8; i += 1) {
    const a = i * 0.785 + 0.3, c = Math.cos(a), s = Math.sin(a), rank = i % 2
    crown.stem([[top + c * 0.15, 0, s * 0.15], [top + c * 0.6, 0.12, s * 0.6], [top + c * 0.85, -0.25, s * 0.85]], [0.03, 0.028, 0.02], 3, 0.8, 0, true)
    for (const turn of [0, 1.57]) crown.card([top + c * 0.9, -0.72, s * 0.9], [Math.cos(a + turn), 0, Math.sin(a + turn)], 0.55, 1.05, SHEET.dates, 0.8, 0, true, true, rank)
  }
  return { ...trunk.raise(crown), bulbs: lights.raise().near, radius: wide, height: 10, box: crown.measure(), crowned: true, card: 1 / wide, core: [0, 0, 0] }
}

/** The trunk under the picture of a palm's crown. */
export function pole(): THREE.BufferGeometry {
  const trunk = new Plant(71, 3, 10)
  trunk.stem([[0, 0, 0], [0.1, 5, 0], [0.08, 10, 0]], [0.27, 0.22, 0.19], 5, 0.85)
  return trunk.raise().near
}

const KINDS = [orange, palm, cypress, plane, fig, laurel, jacaranda, pine] as const
/** One of each, by their number: a tree at a time. */
export function* growing(): Turns<readonly Grown[]> {
  const all: Grown[] = []
  for (const kind of KINDS) { all.push(kind()); yield }
  return all
}
export const grow = (): readonly Grown[] => atOnce(growing())
