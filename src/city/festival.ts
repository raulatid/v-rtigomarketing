/**
 * Christmas in the streets of Murcia as it hung in 2025: scalloped arches over
 * Gran Vía, chandeliers in Trapería, ribbons in Platería, the crafts fair of
 * Alfonso X, the angels before the bishop's palace, the market of the Glorieta
 * and the merry-go-round of Santo Domingo.
 */
import * as THREE from 'three'
import type { CityData } from './cityWorker'
import { glorietaAt } from './grounds'
import type { Materials } from './materials'
import { along, type Path, type Spot, type Terrain } from './paths'
import { GREAT_TREE } from './season'
import { box, part, rod, weld, type Colour } from './shape'
import { spill } from './spill'
import { arc, type At, type Change, type Rgb, Trace, traceMaterial } from './trace'

const GOLD: Rgb = [1.35, 0.8, 0.3], ICE: Rgb = [0.62, 0.86, 1.25], WHITE: Rgb = [1.15, 1.05, 0.88], RED: Rgb = [1.6, 0.12, 0.07], GREEN: Rgb = [0.12, 1.0, 0.28]
const dim = (c: Rgb, by: number): Rgb => [c[0] * by, c[1] * by, c[2] * by]
const GRAN_VIA = 'Gran Vía Escultor Francisco Salzillo', FAIR = 'Gran Vía Alfonso X El Sabio'
/** The pavement at the doors of the Teatro de Romea: they are walked through. */
const THEATRE = { x: -191.0, z: -289.0 }
/** Where the arches would stand on what the square has of its own. */
const APART = new Set(['Plaza del Cardenal Belluga', 'Plaza Circular'])

/** A triangle of boards seen from both sides. */
function gable(half: number, height: number): THREE.BufferGeometry {
  const shape = new THREE.BufferGeometry(), points = [-half, 0, half, 0, 0, height], order = [0, 1, 2, 1, 0, 2]
  shape.setAttribute('position', new THREE.Float32BufferAttribute(order.flatMap((i) => [points[i * 2]!, points[i * 2 + 1]!, 0]), 3))
  shape.setAttribute('normal', new THREE.Float32BufferAttribute(order.flatMap((_, i) => [0, 0, i < 3 ? 1 : -1]), 3))
  return shape
}

type Place = readonly [x: number, z: number, turn: number]
/** A frame to draw a street's ornament in: metres across it, up, and along it. */
type Frame = (across: number, up: number, on?: number) => At

export function buildFestival({ light, trees }: CityData, paths: Path[], terrain: Terrain, materials: Materials): THREE.Group {
  const group = new THREE.Group(), trace = new Trace()
  const spot: Spot = { x: 0, z: 0, dx: 1, dz: 0 }, hung = new Set<string>()
  let count = 0
  for (const path of paths) {
    if (!path.festive || APART.has(path.name)) continue
    const main = path.name === GRAN_VIA, avenue = path.width > 9
    for (let s = 5; s < path.length - 3; s += main ? 14 : avenue ? 22 : 11) {
      along(path, s, spot)
      const { x, z } = spot
      // Round the great tree there is no front to hang anything from.
      if (Math.hypot(x - GREAT_TREE.x, z - GREAT_TREE.z) < 78) continue
      const cell = `${Math.round(x / 10)},${Math.round(z / 10)}`
      if (hung.has(cell)) continue
      hung.add(cell)
      const nx = -spot.dz, nz = spot.dx, most = main ? 17 : avenue ? 15 : 9
      const right = terrain.reach(x, z, nx, nz, most) - 0.3, left = terrain.reach(x, z, -nx, -nz, most) - 0.3
      const width = right + left, middle = (right - left) / 2
      if (width < 3) continue
      // On a bridge or beside a square there is no front to hang from: only Gran Vía and the fair carry their own poles.
      if (!main && path.name !== FAIR && Math.max(right, left) > most - 0.4) continue
      const beside = Math.max(-left, Math.min(right, (THEATRE.x - x) * nx + (THEATRE.z - z) * nz))
      if (Math.hypot(x + nx * beside - THEATRE.x, z + nz * beside - THEATRE.z) < 5) continue
      const at: Frame = (t, y, on = 0) => [x + nx * (middle + t) + spot.dx * on, y, z + nz * (middle + t) + spot.dz * on]
      count += 1
      const glow: Rgb = main ? [0.34, 0.27, 0.2] : path.name.includes('Platería') ? [0.2, 0.26, 0.36] : [0.3, 0.21, 0.11]
      spill(light, [x + nx * middle, z + nz * middle], Math.min(16, width * 0.8 + 3), glow)
      if (main) scallops(at, width, count)
      else if (avenue) arches(at, width, count)
      else if (path.name.includes('Trapería')) { cable(at, width, 7.6); chandelier(at(0, 7.4), 1) }
      else if (path.name.includes('Platería')) ribbon(at, width)
      else if (path.name === FAIR || count % 2) garland(at, width, path.name === FAIR ? [WHITE, GOLD] : [GOLD, RED, GREEN, GOLD])
      else curtain(at, width, count)
    }
  }

  // The bishop's palace, and before it two angels that sound their trumpets.
  for (const [x, z, height, side] of [[-106.5, 59.5, 9.5, 1], [-97.5, 61.5, 6.5, -1]] as const) {
    angel(x, z, height, side)
    for (let i = 0; i < 12; i += 1) terrain.block(x + Math.cos(i) * height * 0.2, z + Math.sin(i) * height * 0.2)
    spill(light, [x, z], height * 1.6, [0.5, 0.36, 0.17])
  }
  const row: At[] = [0, 1, 2, 3, 4].map((i) => [-108 + i * 10.6, 8.6, 46 - i * 2.6])
  row.forEach((from, i) => {
    const to = row[i + 1]
    if (!to) return
    const half: At = [(from[0] + to[0]) / 2, 7.4, (from[2] + to[2]) / 2]
    trace.path([from, [(from[0] + half[0]) / 2, 7.65, (from[2] + half[2]) / 2], half, [(to[0] + half[0]) / 2, 7.65, (to[2] + half[2]) / 2], to], WHITE, 0.2)
    chandelier(half, 1.15)
    spill(light, [half[0], half[2]], 10, [0.34, 0.25, 0.13])
  })

  market()
  fair()
  carousel(-90, -304.5)
  // Strings of lamps from the church over the square.
  for (const [ax, az, bx, bz] of [[-97, -316, -60, -297], [-96.5, -311.5, -66, -291], [-97, -319, -56, -309]] as const) strand([ax, 10.5, az], [bx, 9.5, bz], 1.4)
  group.add(trace.build(traceMaterial(materials.bulb.uniforms)))
  return group

  /** Gran Vía: three lobes that overlap, the middle one of ice and the outer ones of gold, each of three lines, and globes hung in them. */
  function scallops(at: Frame, width: number, seed: number): void {
    const w = Math.min(width, 27), base = 7.6, a = at(0, 0), b = at(1, 0), across = [b[0] - a[0], b[2] - a[2]] as const
    cable(at, width, base)
    for (const [t, r, colour] of [[-0.31 * w, 0.19 * w, GOLD], [0.31 * w, 0.19 * w, GOLD], [0, 0.235 * w, ICE]] as const) {
      const lobe = at(t, base), wave: Change = { to: dim(colour, 0.5), pace: 1.1, phase: seed * 0.9 + t, edge: 0.5 }
      for (const inner of [0, 0.62, 1.24]) if (r > inner + 1) trace.path(arc(lobe, across, r - inner, 0, Math.PI, 12), dim(colour, inner ? 0.75 : 1.1), 0.34, () => wave)
    }
    const big = seed % 2 ? 1 : -1
    globe(at(0.31 * w * big, base + 1.5), 0.95, GOLD)
    globe(at(-0.31 * w * big, base + 1.4), 0.55, WHITE)
    globe(at(0, base + 2.1), 0.7, ICE)
  }
  function globe([x, y, z]: At, r: number, colour: Rgb): void {
    for (let k = 0; k < 3; k += 1) trace.path(arc([x, y, z], [Math.cos((k * Math.PI) / 3), Math.sin((k * Math.PI) / 3)], r, 0, Math.PI * 2, 8), colour, 0.18)
    trace.dot([x, y, z], dim(colour, 0.7), r * 2.4)
  }
  /** The other avenues: two arcs of gold, one of ice between them and a star. */
  function arches(at: Frame, width: number, seed: number): void {
    const n = 12, bow = (rise: number, base: number): At[] => Array.from({ length: n + 1 }, (_, i) => { const a = (Math.PI * i) / n; return at(-Math.cos(a) * width * 0.5, base + Math.sin(a) * rise) })
    trace.path(bow(2.6, 7.4), GOLD, 0.34)
    trace.path(bow(1.8, 7.4), ICE, 0.26, (i) => ({ to: dim(ICE, 0.35), pace: 1.8, phase: i * 1.6, edge: 0.4 }))
    star(at, 0, 8.4, Math.min(1.3, width * 0.13), seed % 2 ? RED : WHITE)
  }
  function star(at: Frame, t: number, y: number, r: number, colour: Rgb): void {
    trace.path(Array.from({ length: 11 }, (_, i) => { const a = Math.PI / 2 + (i * Math.PI) / 5, reach = i % 2 ? r * 0.42 : r; return at(t + Math.cos(a) * reach, y + Math.sin(a) * reach) }), colour, 0.2)
    trace.dot(at(t, y), dim(colour, 0.7), r * 1.7)
  }
  function cable(at: Frame, width: number, y: number): void { trace.line(at(-width / 2, y), at(width / 2, y), dim(WHITE, 0.4), 0.12) }
  /** A chandelier of light: two crowns, the ribs that join them and drops under the lower one. */
  function chandelier([x, y, z]: At, size: number): void {
    const ring = (r: number, h: number, n: number): At[] => Array.from({ length: n + 1 }, (_, i) => [x + Math.cos((i / n) * Math.PI * 2) * r * size, y + h * size, z + Math.sin((i / n) * Math.PI * 2) * r * size])
    const low = ring(1.55, -2, 12), high = ring(0.8, -1, 6)
    trace.path(low, GOLD, 0.26)
    trace.path(high, GOLD, 0.22)
    for (let i = 0; i < 6; i += 1) {
      const a = low[i * 2]!, b = high[i]!
      trace.path([a, [a[0] * 0.75 + b[0] * 0.25, y - 1.75 * size, a[2] * 0.75 + b[2] * 0.25], b, [x, y, z]], dim(GOLD, 0.8), 0.18)
      trace.line(a, [a[0], a[1] - 0.55 * size, a[2]], WHITE, 0.16)
      trace.dot([a[0], a[1] + 0.2, a[2]], WHITE, 0.6)
      trace.line(a, [x, y - 2.9 * size, z], dim(GOLD, 0.6), 0.16)
    }
  }
  /** Platería: a ribbon of ice wound across the street, and stars among its turns. */
  function ribbon(at: Frame, width: number): void {
    const n = Math.max(16, Math.round(width * 4)), turns = Math.max(2, Math.round(width / 2.6))
    for (const side of [0, Math.PI]) {
      trace.path(Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * turns * Math.PI * 2 + side; return at((i / n - 0.5) * width, 6.4 + Math.sin(a) * 0.8, Math.cos(a) * 0.8) }), side ? dim(ICE, 0.45) : ICE, 0.24, (i) => ({ to: dim(ICE, side ? 0.2 : 0.4), pace: 1.5, phase: -i * 0.35, edge: 0.5 }))
    }
    star(at, -width * 0.24, 6.1, 0.55, GOLD)
    star(at, width * 0.2, 6.9, 0.45, WHITE)
  }
  function garland(at: Frame, width: number, colours: readonly Rgb[]): void {
    const n = Math.max(6, Math.round(width / 0.8)), sag = (i: number): At => at((i / n - 0.5) * width, 6.6 - Math.sin((Math.PI * i) / n))
    trace.path(Array.from({ length: n + 1 }, (_, i) => sag(i)), dim(GOLD, 0.35), 0.14)
    for (let i = 0; i <= n; i += 1) trace.dot(sag(i), colours[i % colours.length]!, 0.75)
    star(at, 0, 6.5, 0.6, GOLD)
  }
  function curtain(at: Frame, width: number, seed: number): void {
    const n = Math.max(6, Math.round(width / 0.7)), top = (i: number): number => 6.8 - 0.8 * Math.sin((Math.PI * i) / n)
    trace.path(Array.from({ length: n + 1 }, (_, i) => at((i / n - 0.5) * width, top(i))), dim(WHITE, 0.5), 0.14)
    for (let i = 0; i <= n; i += 1) {
      const t = (i / n - 0.5) * width, drop = 0.5 + 0.9 * Math.abs(Math.sin(i * 2.3 + seed))
      trace.line(at(t, top(i)), at(t, top(i) - drop), ICE, 0.18, { to: dim(ICE, 0.4), pace: 1.7, phase: i * 2.1, edge: 0.4 })
      trace.dot(at(t, top(i) - drop), WHITE, 0.5)
    }
  }
  /** A wire that sags between two points, with a lamp every so many metres. */
  function strand(a: At, b: At, every: number, size = 0.7): void {
    const n = Math.max(3, Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / every))
    const at = (i: number): At => { const t = i / n; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - 1.4 * Math.sin(Math.PI * t), a[2] + (b[2] - a[2]) * t] }
    trace.path(Array.from({ length: n + 1 }, (_, i) => at(i)), dim(GOLD, size * 0.36), size * 0.14)
    for (let i = 0; i <= n; i += 1) trace.dot(at(i), WHITE, size)
  }

  /** A skirt of golden wires, white wings and a trumpet to the sky. */
  function angel(x: number, z: number, h: number, side: number): void {
    const p = (u: number, v: number, w = 0): At => [x + u * h, v * h, z - w * h], round = (r: number, v: number, n: number): At[] => Array.from({ length: n + 1 }, (_, i) => p(Math.cos((i / n) * Math.PI * 2) * r, v, Math.sin((i / n) * Math.PI * 2) * r))
    for (let i = 0; i < 18; i += 1) {
      const a = (i / 18) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a)
      trace.path([p(c * 0.035, 0.68, s * 0.035), p(c * 0.1, 0.36, s * 0.1), p(c * 0.21, 0.01, s * 0.21)], GOLD, 0.2)
    }
    for (const [r, v] of [[0.21, 0.02], [0.145, 0.2], [0.09, 0.4]] as const) trace.path(round(r, v, 14), WHITE, 0.26)
    trace.path(round(0.05, 0.79, 8), WHITE, 0.3)
    trace.dot(p(0, 0.79), WHITE, h * 0.13)
    for (const to of [-1, 1]) for (let k = 0; k < 7; k += 1) {
      const a = 1.25 - k * 0.27, long = 0.42 - Math.abs(k - 1.5) * 0.045, c = Math.cos(a) * to, s = Math.sin(a)
      trace.path([p(to * 0.03, 0.62, -0.03), p(c * long * 0.6, 0.62 + s * long * 0.6 + 0.03, -0.05), p(c * long, 0.62 + s * long, -0.05)], ICE, 0.24, () => ({ to: WHITE, pace: 1.2, phase: k * 0.5, edge: 0.5 }))
    }
    for (const lift of [0, 0.012]) trace.path([p(0.02 * side, 0.78, 0.05), p(0.2 * side, 0.86 + lift, 0.12), p(0.36 * side, 0.95 + lift * 3, 0.18)], WHITE, 0.24)
    trace.path(arc(p(0.37 * side, 0.965, 0.185), [0.5, 0.86], 0.05 * h, 0, Math.PI * 2, 8), WHITE, 0.24)
    trace.line(p(0.03 * side, 0.64, 0.02), p(0.2 * side, 0.83, 0.12), GOLD, 0.24)
  }

  function put(geometry: THREE.BufferGeometry, places: readonly Place[]): void {
    const mesh = new THREE.InstancedMesh(geometry, materials.prop, places.length), matrix = new THREE.Matrix4()
    places.forEach(([x, z, turn], i) => mesh.setMatrixAt(i, matrix.makeRotationY(turn).setPosition(x, 0, z)))
    mesh.matrixAutoUpdate = false
    group.add(mesh)
  }

  /** The Glorieta: wooden cabins along the hedge, a red carpet before them and strings of lamps over it. */
  function market(): void {
    const from = [-187, 138.2] as const, way = [0.9962, 0.0872] as const, turn = Math.PI - 0.0873, places: Place[] = []
    const ground = (u: number, v: number): readonly [number, number] => [from[0] + way[0] * u - way[1] * v, from[1] + way[1] * u + way[0] * v]
    for (let i = 0; i < 17; i += 1) {
      const u = i * 4.3 + (i > 8 ? 3 : 0), [x, z] = ground(u, 0)
      places.push([x, z, turn])
      for (let a = -1.5; a <= 1.5; a += 0.5) for (let b = -1; b <= 1; b += 0.5) terrain.block(...ground(u + a, b))
      const p = (a: number, y: number, b = -1.25): At => { const [gx, gz] = ground(u + a, b); return [gx, y, gz] }
      trace.path([p(-1.75, 2.28), p(0, 3.32), p(1.75, 2.28)], dim(WHITE, 0.7), 0.14)
      trace.line(p(-1.75, 2.28), p(-1.75, 2.28, 1.25), GOLD, 0.16)
      trace.line(p(1.75, 2.28), p(1.75, 2.28, 1.25), GOLD, 0.16)
      if (i % 2 === 0) spill(light, ground(u, -2.5), 9, [0.5, 0.32, 0.13])
    }
    // From lamp to lamp down the walk.
    const post = (u: number, d: number): At => { const [x, z] = glorietaAt(u, d); return [x, 3.75, z] }
    for (const [a, da, b, db] of [[-37, 7.3, -23, 7.3], [-23, 7.3, -9.6, 7.3], [12, 8.6, 24.5, 8.6], [24.5, 8.6, 37.6, 8.6], [-9.6, 7.3, -9.2, 2.6]] as const) strand(post(a, da), post(b, db), 0.9, 0.42)
    const wood: Colour = [0.2, 0.115, 0.06]
    put(weld([
      part(box(3, 1, 2.1), wood, { at: [0, 0.5, 0] }), part(box(3, 2.2, 0.12), wood, { at: [0, 1.1, -1] }), part(box(0.12, 2.2, 2.1), wood, { at: [-1.45, 1.1, 0] }), part(box(0.12, 2.2, 2.1), wood, { at: [1.45, 1.1, 0] }), ...[-1, 1].map((z) => part(gable(1.5, 0.92), wood, { at: [0, 2.2, z] })),
      part(box(2.7, 1.1, 0.1), { colour: [1, 0.66, 0.3], burn: 0.85 }, { at: [0, 1.6, -0.85] }), part(box(2.6, 0.35, 1.5), [0.5, 0.1, 0.07], { at: [0, 1.1, 0.2] }),
      part(box(2.02, 0.1, 2.6), wood, { at: [-0.87, 2.76, 0], turn: [0, 0, 0.54] }), part(box(2.02, 0.1, 2.6), wood, { at: [0.87, 2.76, 0], turn: [0, 0, -0.54] }),
    ]), places)
    const [cx, cz] = ground(36, -3)
    put(part(box(74, 0.04, 2), { colour: [0.42, 0.02, 0.025], burn: 0.35 }, { at: [0, 0.16, 0] }), [[cx, cz, -0.0873]])
  }

  /** Alfonso X: two rows of white stalls with red skirts under the plane trees, lit from inside. */
  function fair(): void {
    const from = [-119.5, -380.4] as const, way = [-0.1631, -0.9866] as const, places: Place[] = []
    const trunks: number[] = []
    for (let i = 0; i < trees.length; i += 4) if (trees[i]! > -200 && trees[i]! < -90 && trees[i + 1]! > -580 && trees[i + 1]! < -375) trunks.push(trees[i]!, trees[i + 1]!)
    for (const [side, facing] of [[6.5, 1], [15.5, -1]] as const) for (let s = 8; s < 186; s += 3.05) {
      const x = from[0] + way[0] * s - way[1] * side, z = from[1] + way[1] * s + way[0] * side
      let free = terrain.fits(x, z, 1.7) && terrain.kind(x, z) !== 3
      for (let i = 0; free && i < trunks.length; i += 2) if (Math.hypot(trunks[i]! - x, trunks[i + 1]! - z) < 1.5) free = false
      if (!free) continue
      const turn = Math.atan2(-way[1] * facing, way[0] * facing)
      places.push([x, z, turn])
      if (places.length % 3 === 0) spill(light, [x - way[1] * facing * 3, z + way[0] * facing * 3], 11, [0.46, 0.33, 0.19])
    }
    for (const [x, z] of places) terrain.block(x, z)
    const cloth: Colour = [0.72, 0.71, 0.68], red: Colour = [0.5, 0.025, 0.03]
    put(weld([
      part(box(2.96, 0.95, 0.06), red, { at: [0, 0.48, 1] }), part(box(2.96, 2.4, 0.05), cloth, { at: [0, 1.2, -1] }), part(box(2.98, 0.32, 0.06), red, { at: [0, 2.35, 1.12] }),
      part(box(2.8, 1.2, 0.05), { colour: [1, 0.76, 0.46], burn: 0.9 }, { at: [0, 1.6, -0.9] }), part(box(2.9, 0.06, 1.9), [0.3, 0.2, 0.12], { at: [0, 0.96, 0.1] }),
      part(rod(0.1, 2.12, 0.85, 4), cloth, { at: [0, 2.9, 0], turn: [0, Math.PI / 4, 0], scale: [1, 1, 0.74] }),
    ]), places)
  }

  /** Santo Domingo: striped, its canopy ribbed with lamps that run round. */
  function carousel(x: number, z: number): void {
    const R = 3.7, parts = [part(rod(R, R, 0.35, 16), [0.3, 0.05, 0.05], { at: [0, 0.18, 0] }), part(rod(0.7, 0.7, 3.2, 8), { colour: [0.9, 0.62, 0.3], burn: 0.5 }, { at: [0, 1.9, 0] })]
    for (let i = 0; i < 16; i += 1) {
      const wedge = new THREE.ConeGeometry(R + 0.25, 1.7, 1, 1, true, (i / 16) * Math.PI * 2, Math.PI / 8)
      parts.push(part(wedge, { colour: i % 2 ? [0.62, 0.05, 0.05] : [0.75, 0.66, 0.5], burn: 0.4 }, { at: [0, 4.4, 0] }))
    }
    for (let i = 0; i < 10; i += 1) {
      const a = (i / 10) * Math.PI * 2, r = i % 2 ? 2.9 : 2, c = Math.cos(a) * r, s = Math.sin(a) * r
      parts.push(part(rod(0.04, 0.04, 3.2, 4), [0.7, 0.5, 0.2], { at: [c, 1.95, s] }), part(box(0.95, 0.42, 0.32), [0.62, 0.58, 0.52], { at: [c, 1.35, s], turn: [0, -a - Math.PI / 2, 0] }), part(box(0.26, 0.62, 0.22), [0.62, 0.58, 0.52], { at: [c - Math.sin(a) * 0.5, 1.68, s + Math.cos(a) * 0.5] }))
    }
    put(weld(parts), [[x, z, 0]])
    const rim = Array.from({ length: 25 }, (_, i): At => [x + Math.cos((i / 24) * Math.PI * 2) * (R + 0.25), 3.55, z + Math.sin((i / 24) * Math.PI * 2) * (R + 0.25)])
    trace.path(rim, GOLD, 0.3)
    rim.slice(1).forEach((p, i) => {
      trace.dot([p[0], 3.3, p[2]], WHITE, 0.6, { to: RED, pace: 2.6, phase: i * 0.785, edge: 0.2 })
      if (i % 3 === 0) trace.line(p, [x, 5.25, z], dim(GOLD, 0.8), 0.2)
    })
    trace.dot([x, 5.5, z], WHITE, 1.8)
    for (let i = 0; i < 16; i += 1) for (let d = 1; d <= R; d += 1) terrain.block(x + Math.cos(i * 0.4) * d, z + Math.sin(i * 0.4) * d)
    spill(light, [x, z], 13, [0.7, 0.46, 0.2])
  }
}
