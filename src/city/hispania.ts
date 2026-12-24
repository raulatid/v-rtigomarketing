/**
 * The tenth floor of the Edificio Hispania (`landmarks/hispania.ts`), the flat
 * that looks at the square and at the Gran Vía. Two women go out to its terrace
 * with a glass of cava, all the year round (`hispaniaCast.ts`); and at Christmas
 * nobody in the building goes to such lengths: garlands of fir and warm lamps
 * along every turn of the concrete, bows, a wreath, a tree with its star, and
 * more lamps on the boards of the ceiling. All of it is one mesh and one cloud of lamps.
 */
import * as THREE from 'three'
import type { Extra, ExtraHost } from './extra'
import { buildBalcony, isNear, type Swag, swags } from './hispaniaBalcony'
import { cast, pose, TOAST } from './hispaniaCast'
import { BELT, HIGH, type Line, pushed, rim, SILL, spot, TENTH, TERRACE, THICK } from './landmarks/hispaniaPlan'
import { type Colour, type Paint, part, seeded, weld } from './shape'
import type { Turns } from './turns'

type V3 = readonly [number, number, number]
type Rgb = readonly [number, number, number]
const WARM: Rgb = [1.55, 0.94, 0.4], GILDED: Rgb = [1.6, 0.8, 0.24], RUBY: Rgb = [1.5, 0.12, 0.07]
const FLOOR = rim(TENTH) - SILL, TOP = rim(TENTH), CEILING = rim(TENTH + 1) - BELT + 0.3
/** Where the lady stands and where the other, a step over the tiles for the rail not to hide them; and the tree, away from both. Along the wall, up, and out of it. */
const LADY: V3 = [3.85, FLOOR + 0.22, 20.42], YOUNG: V3 = [4.87, FLOOR + 0.22, 20.44], TREE: V3 = [0.2, FLOOR + 0.12, 19.7]
/** The concrete of their flat, from the party wall in the west to the one in the middle of the south side. */
const FLAT: Line = HIGH.slice(0, 17)

const FIR: Colour = [0.022, 0.075, 0.03], SPRIG: Colour = [0.045, 0.14, 0.055], TIP: Colour = [0.085, 0.21, 0.075], RIBBON: Colour = [0.5, 0.012, 0.02], KNOT: Colour = [0.32, 0.006, 0.012], GILT: Colour = [0.85, 0.5, 0.13], RED_BALL: Colour = [0.6, 0.02, 0.025], BOARDS: Colour = [0.2, 0.09, 0.05]

export function* buildHispania(host: ExtraHost): Turns<Extra> {
  const { festive, materials, still } = host
  const object = new THREE.Group(), pieces: THREE.BufferGeometry[] = [], ends: number[] = []
  for (const one of cast) { pieces.push(...one()); yield }
  let count = 0
  for (const piece of pieces) ends.push(count += piece.getAttribute('position').count * 3)
  const both = weld(pieces), at = both.getAttribute('position') as THREE.BufferAttribute, normal = both.getAttribute('normal') as THREE.BufferAttribute, rest = (at.array as Float32Array).slice()
  /** Every piece of them where it is at that moment, in the first places of `into`. */
  const stand = (seconds: number, into: Float32Array): void => pose(seconds, LADY, YOUNG).forEach(({ elements: e }, k) => {
    for (let i = ends[k - 1] ?? 0; i < ends[k]!; i += 3) {
      const x = rest[i]!, y = rest[i + 1]!, z = rest[i + 2]!
      into[i] = e[0]! * x + e[4]! * y + e[8]! * z + e[12]!
      into[i + 1] = e[1]! * x + e[5]! * y + e[9]! * z + e[13]!
      into[i + 2] = e[2]! * x + e[6]! * y + e[10]! * z + e[14]!
    }
  })
  yield
  // They are lit in the middle of a toast, and stay there for whoever wants no movement.
  stand(TOAST, at.array as Float32Array)
  const n = new THREE.Vector3()
  pose(TOAST, LADY, YOUNG).forEach((one, k) => { for (let i = (ends[k - 1] ?? 0) / 3; i < ends[k]! / 3; i += 1) { n.fromBufferAttribute(normal, i).transformDirection(one); normal.setXYZ(i, n.x, n.y, n.z) } })
  light(both, festive)
  // No snow settles on either of them: nothing they wear looks straight up.
  for (let i = 0; i < normal.count; i += 1) if (normal.getY(i) > 0.45) { n.set(normal.getX(i), 0.35, Math.max(0, normal.getZ(i)) + 0.75).normalize(); normal.setXYZ(i, n.x, n.y, n.z) }
  yield
  // Last what the balcony has again, and better, for whoever goes up to it (`hispaniaBalcony.ts`): then it is left out.
  const parts = [part(new THREE.BoxGeometry(2.7, 0.2, 0.8), BOARDS, { at: [(LADY[0] + YOUNG[0]) / 2, FLOOR + 0.11, LADY[2] - 0.14] })], hung = swags(FLAT, 0.08), plain: THREE.BufferGeometry[] = []
  if (festive) {
    parts.push(...(yield* garland(hung.filter((one) => !isNear(one)))), tree())
    yield
    plain.push(...(yield* garland(hung.filter(isNear))), wreath())
    yield
  }
  const spare = plain.reduce((sum, one) => sum + one.getAttribute('position').count, 0)
  parts.push(...plain)
  for (const [i, one] of parts.entries()) { light(one, festive); if (i % 12 === 11) yield }
  const geometry = weld([both, ...parts]), mesh = new THREE.InstancedMesh(geometry, materials.prop, 1)
  const [x, z] = spot([0, 0]), [x1, z1] = spot([1, 0])
  mesh.setMatrixAt(0, new THREE.Matrix4().makeBasis(new THREE.Vector3(x1 - x, 0, z1 - z), new THREE.Vector3(0, 1, 0), new THREE.Vector3(z - z1, 0, x1 - x)).setPosition(x, 0, z))
  // Room for their arms, wherever they are.
  geometry.computeBoundingSphere()
  geometry.boundingSphere!.radius += 1
  mesh.computeBoundingSphere()
  object.add(mesh)
  yield
  const cloud = festive ? lamps(materials.bulb, [...hung.filter(isNear), ...hung.filter((one) => !isNear(one))], hung.filter(isNear).length) : null
  if (cloud) object.add(cloud.points)
  for (const child of object.children) child.matrixAutoUpdate = false
  yield
  const balcony = yield* buildBalcony(host)
  object.add(balcony.object)
  const moving = geometry.getAttribute('position') as THREE.BufferAttribute, middle = spot([LADY[0], LADY[2]])
  if (!still) moving.setUsage(THREE.DynamicDrawUsage)
  const others = moving.count - rest.length / 3 - spare
  let clock = 0
  return {
    object,
    update(_seconds, elapsed, eye) {
      const far = Math.hypot(eye.x - middle[0], eye.y - LADY[1], eye.z - middle[1])
      // From farther than that nobody tells an arm from the glass it raises; then only the garland is left, a thread of light on the dark house.
      mesh.visible = far < 450
      const close = balcony.seen(far), { start } = geometry.drawRange
      geometry.setDrawRange(start, rest.length / 3 + others - start + (close ? 0 : spare))
      cloud?.points.geometry.setDrawRange(close ? cloud.near : 0, far < 260 ? Infinity : cloud.garland)
      if (still || far > 260) return
      clock += elapsed
      stand(clock, moving.array as Float32Array)
      moving.clearUpdateRanges()
      moving.addUpdateRange(0, rest.length)
      moving.needsUpdate = true
    },
  }
}

/** The lamps of the terrace, left on whatever is in it: this high over the street none of the city's own arrive. */
function light(solid: THREE.BufferGeometry, festive: boolean): THREE.BufferGeometry {
  const at = solid.getAttribute('position') as THREE.BufferAttribute, normal = solid.getAttribute('normal') as THREE.BufferAttribute, colour = solid.getAttribute('aColor') as THREE.BufferAttribute
  const p = new THREE.Vector3(), n = new THREE.Vector3(), to = new THREE.Vector3()
  for (let i = 0; i < at.count; i += 1) {
    p.fromBufferAttribute(at, i)
    n.fromBufferAttribute(normal, i)
    const from = (x: number, y: number, z: number, much: number, reach: number, wrap = 0.25): number => { const far = to.set(x, y, z).sub(p).length(); return (much * Math.max(0, (n.dot(to) / (far + 1e-3) + wrap) / (1 + wrap))) / (1 + (far / reach) ** 2) }
    // The room behind; and a lamp on the wall, or the garland, the lamps of the ceiling and the tree.
    const much = 0.03 + from(p.x, FLOOR + 1.7, 18.5, 0.3, 1.6) + (festive ? from(p.x + 0.3, TOP + 0.12, Math.max(p.z + 0.45, 20.95), 0.17, 0.9, 0.3) + from(p.x - 0.9, CEILING, p.z + 0.7, 0.42, 1.5, 0.15) + from(TREE[0], TOP + 0.4, TREE[2], 0.22, 1.6) : from(p.x - 1.2, CEILING - 0.2, p.z + 0.9, 0.4, 1.9, 0.2)), own = colour.getW(i)
    colour.setXYZW(i, colour.getX(i), colour.getY(i) * 0.93, colour.getZ(i) * 0.8, own > 0 ? own : much)
  }
  return solid
}

/** The garland as it is told from the street. */
function* garland(hung: readonly Swag[]): Turns<THREE.BufferGeometry[]> {
  const parts: THREE.BufferGeometry[] = [], random = seeded(10), some = (much: number): number => (random() - 0.5) * much, greens: readonly [number[], number[]] = [[], []]
  let count = 0
  for (const { at, length, out: [ou, ov], bow: tied } of hung) {
    // Two sheets of fir that cross along the swag, with ragged edges: one that is seen from the street, and one that keeps the snow.
    const n = Math.max(3, Math.round(length / 0.16)), core: number[] = []
    for (const [up, away] of [[0.085, 0.02], [-0.02, 0.075]] as const) {
      const edge = (k: number, s: 1 | -1): V3 => { const [u, y, v] = at(k / n), j = 0.75 + 0.5 * random(); return [u + ou * away * s * j, y + up * s * j, v + ov * away * s * j] }
      let a = edge(0, -1), d = edge(0, 1)
      for (let k = 1; k <= n; k += 1) { const b = edge(k, -1), c = edge(k, 1); core.push(...a, ...b, ...c, ...a, ...c, ...d); a = b; d = c }
    }
    parts.push(cut(core, FIR))
    // Sprigs that point along it and outwards, for its edge to be anything but a line.
    for (let k = Math.round(length * 21); k > 0; k -= 1) {
      const t = random(), [u, y, v] = at(t), along = 0.09 + 0.09 * random(), side = random() < 0.5 ? -1 : 1, lift = some(0.17), far = 0.02 + 0.1 * random(), w = 0.016 + 0.012 * random()
      greens[random() < 0.55 ? 0 : 1].push(u, y - w, v, u, y + w, v, u + ov * along * side + ou * far, y + lift, v - ou * along * side + ov * far)
    }
    if (tied) { const [a, b] = [at(0), at(0.05)]; parts.push(...bow(a, Math.atan2(b[2] - a[2], b[0] - a[0]), 0.3)) }
    if ((count += 1) % 6 === 0) yield
  }
  return [...parts, cut(greens[0], SPRIG), cut(greens[1], TIP)]
}
/** Loose triangles, in one colour. */
function cut(corners: readonly number[], paint: Colour): THREE.BufferGeometry {
  const one = new THREE.BufferGeometry()
  one.setAttribute('position', new THREE.Float32BufferAttribute(corners, 3))
  one.computeVertexNormals()
  return part(one, paint)
}
/** Two loops, a knot and two tails, on a wall that runs this `way`. */
function bow([x, y, z]: V3, way: number, size: number): THREE.BufferGeometry[] {
  const parts: THREE.BufferGeometry[] = [], turn: V3 = [0, -way, 0]
  const sheet = (points: readonly number[], paint: Colour | Paint): void => {
    const one = new THREE.BufferGeometry()
    one.setAttribute('position', new THREE.Float32BufferAttribute(points.map((v) => v * size), 3))
    one.computeVertexNormals()
    parts.push(part(one, paint, { turn, at: [x - Math.sin(way) * 0.07, y - 0.02, z + Math.cos(way) * 0.07] }))
  }
  for (const s of [-1, 1]) {
    sheet([0, 0, 0.1, s * 0.62, 0.34, 0.16, s * 0.6, -0.12, 0.2, 0, 0, 0.1, s * 0.62, 0.34, 0.16, s * 0.3, 0.3, 0.3], RIBBON)
    sheet([0, 0, 0.12, s * 0.16, -0.95, 0.06, s * 0.42, -0.86, 0.08, 0, 0, 0.12, s * 0.42, -0.86, 0.08, s * 0.14, 0, 0.12], KNOT)
  }
  sheet([-0.1, -0.1, 0.24, 0.1, -0.1, 0.24, 0.1, 0.1, 0.24, -0.1, -0.1, 0.24, 0.1, 0.1, 0.24, -0.1, 0.1, 0.24], KNOT)
  return parts
}

/** On the outside of the longest stretch, where the square sees it, and clear of the two of them. */
const WREATH: V3 = [1.15, TOP - 0.86, 20.98]
function wreath(): THREE.BufferGeometry {
  const random = seeded(24), ring = new THREE.TorusGeometry(0.44, 0.115, 5, 18), p = ring.getAttribute('position'), parts: THREE.BufferGeometry[] = []
  for (let i = 0; i < p.count; i += 1) p.setXYZ(i, p.getX(i) + (random() - 0.5) * 0.09, p.getY(i) + (random() - 0.5) * 0.09, p.getZ(i) + (random() - 0.5) * 0.06)
  ring.computeVertexNormals()
  parts.push(part(ring, FIR, { at: WREATH }), cut(Array.from({ length: 70 }, () => { const a = random() * 6.28, r = 0.44 + (random() - 0.5) * 0.12, x = WREATH[0] + Math.cos(a) * r, y = WREATH[1] + Math.sin(a) * r, z = WREATH[2] + 0.06; return [x - 0.03, y, z, x + 0.03, y + 0.02, z, x + (random() - 0.5) * 0.34, y + (random() - 0.5) * 0.34, z + 0.07 * random()] }).flat(), SPRIG))
  for (let i = 0; i < 8; i += 1) { const a = 0.35 + (i / 8) * Math.PI * 2; parts.push(part(new THREE.SphereGeometry(0.052, 5, 3), i % 3 ? GILT : RED_BALL, { at: [WREATH[0] + Math.cos(a) * 0.45, WREATH[1] + Math.sin(a) * 0.45, WREATH[2] + 0.1] })) }
  parts.push(...bow([WREATH[0], WREATH[1] - 0.4, WREATH[2] + 0.06], 0, 0.46))
  return weld(parts)
}

const TALL = 2.12
function tree(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [part(new THREE.CylinderGeometry(0.2, 0.16, 0.3, 7), GILT, { at: [TREE[0], TREE[1] + 0.1, TREE[2]] })], random = seeded(6)
  for (let tier = 0; tier < 8; tier += 1) {
    // Each skirt of branches droops over the next.
    const low = 0.24 + tier * 0.22, r = 0.6 * (1 - tier / 8.6), skirt = new THREE.CylinderGeometry(0.03 + r * 0.24, r, 0.36, 12, 1, true), p = skirt.getAttribute('position')
    for (let i = 0; i < p.count; i += 1) if (p.getY(i) < 0) { const out = i % 2 ? 1.06 : 0.8; p.setXYZ(i, p.getX(i) * out, p.getY(i) - (i % 2 ? 0.05 : -0.03) + random() * 0.03, p.getZ(i) * out) }
    skirt.computeVertexNormals()
    parts.push(part(skirt, tier % 2 ? FIR : [0.022, 0.078, 0.034], { at: [TREE[0], TREE[1] + low + 0.16, TREE[2]], turn: [0, tier * 0.7, 0] }))
  }
  // Its star, in the round, and lit from inside.
  const star: number[] = [], tip = (k: number): V3 => { const a = (k / 10) * Math.PI * 2, r = k % 2 ? 0.06 : 0.15; return [Math.sin(a) * r, Math.cos(a) * r, 0] }
  for (let k = 0; k < 10; k += 1) for (const s of [-1, 1]) star.push(0, 0, s * 0.045, ...tip(k), ...tip(k + 1))
  const solid = new THREE.BufferGeometry()
  solid.setAttribute('position', new THREE.Float32BufferAttribute(star, 3))
  solid.computeVertexNormals()
  parts.push(part(solid, { colour: [1, 0.66, 0.24], burn: 0.9 }, { at: [TREE[0], TREE[1] + TALL + 0.06, TREE[2]] }))
  return weld(parts)
}

/** Every lamp of the floor in one cloud, in the city's own coordinates, that is what its material takes. First those of the garland, and before the rest of it its `first` stretches and the wreath, that the balcony lights again; and how many both are. */
function lamps(material: THREE.Material, hung: readonly Swag[], first: number): { points: THREE.Points; garland: number; near: number } {
  const rows: number[] = [], random = seeded(1967)
  const lamp = ([u, y, v]: V3, rgb: Rgb, size: number, blink = 0.12): void => { const [x, z] = spot([u, v]); rows.push(x, y, z, ...rgb, size, blink, random() * 6.28) }
  let near = 0
  for (const [i, { at, length, out: [ou, ov] }] of hung.entries()) {
    if (i === first) {
      for (let k = 0; k < 20; k += 1) { const a = (k / 20) * Math.PI * 2; lamp([WREATH[0] + Math.cos(a) * 0.45, WREATH[1] + Math.sin(a) * 0.45, WREATH[2] + 0.15], WARM, 0.2, 0.2) }
      near = rows.length / 9
    }
    const n = Math.max(2, Math.round(length / 0.115))
    for (let k = 0; k < n; k += 1) { const [u, y, v] = at((k + 0.5) / n), far = 0.085 + 0.03 * random(); lamp([u + ou * far, y + (random() - 0.5) * 0.13, v + ov * far], WARM, 0.25, 0.15) }
    // What they leave on the concrete behind them: many and faint, for none of them to be seen.
    for (let k = 0; k < 6; k += 1) { const [u, y, v] = at((k + 0.5) / 6); lamp([u + ou * 0.015, y - 0.05, v + ov * 0.015], [0.12, 0.065, 0.024], 2.2, 0) }
  }
  const garland = rows.length / 9
  // Threads of light behind the edge of the next floor, and a sky of them on the boards.
  const edge = pushed(TERRACE.edge, THICK + 0.08)
  edge.slice(1).forEach((b, i) => {
    const a = edge[i]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / 0.32))
    for (let k = 0; k < n; k += 1) {
      const s = (k + 0.5) / n, u = a[0] + (b[0] - a[0]) * s
      // Shorter over the two of them, not to hang before their faces.
      const drops = Math.abs(u - (LADY[0] + YOUNG[0]) / 2) < 1.3 ? 1 : 1 + Math.floor(random() * 4)
      for (let d = 0; d < drops; d += 1) lamp([u, CEILING - 0.1 - d * 0.115, a[1] + (b[1] - a[1]) * s], WARM, 0.2, 0.3)
    }
  })
  for (const [u0, u1, v0, v1] of [[-6, -4.5, 15.2, 17.2], [-4.6, -1.1, 17.5, 19.4], [-0.6, 6.7, 18.8, 20.4], [6.9, 10.8, 17.1, 18.7]] as const) for (let u = u0; u <= u1; u += 0.52) for (let v = v0; v <= v1; v += 0.5) lamp([u + (random() - 0.5) * 0.2, CEILING - 0.06, v + (random() - 0.5) * 0.2], WARM, 0.19, 0.4)
  // The tree, in a spiral, with gilt and ruby among the white; and its star.
  for (let i = 0; i < 110; i += 1) { const t = i / 110, a = i * 2.4, r = 0.62 * (1 - t) + 0.05; lamp([TREE[0] + Math.sin(a) * r, TREE[1] + 0.26 + t * (TALL - 0.36), TREE[2] + Math.cos(a) * r], i % 5 === 2 ? RUBY : i % 5 === 4 ? GILDED : WARM, 0.2, 0.35) }
  lamp([TREE[0], TREE[1] + TALL + 0.06, TREE[2] + 0.06], [1.5, 1, 0.5], 0.95, 0.1)
  const buffer = new THREE.InterleavedBuffer(new Float32Array(rows), 9), geometry = new THREE.BufferGeometry()
  for (const [name, size, at] of [['position', 3, 0], ['aBulb', 4, 3], ['aBlink', 2, 7]] as const) geometry.setAttribute(name, new THREE.InterleavedBufferAttribute(buffer, size, at))
  geometry.computeBoundingSphere()
  const points = new THREE.Points(geometry, material)
  points.renderOrder = 10
  return { points, garland, near }
}
