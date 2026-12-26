/** Lamp posts and balconies, and the trees of `trees.ts`: the near field that does not move. */
import * as THREE from 'three'
import type { CityData } from './cityWorker'
import { Facade } from './facades'
import { GROUND_FLOOR, STOREY, WALL_FIELDS } from './format'
import { DYKE } from './grounds'
import type { Materials, Shared } from './materials'
import { Crowd, Places, Sight } from './nearField'
import { box, lathe, own, ownBars, part, rod, tube, weld } from './shape'
import { buildTrees, type Planted } from './trees'
import type { Made, Turns } from './turns'

const IRON = [0.018, 0.022, 0.022] as const
const WARM = [1, 0.66, 0.34] as const

/**
 * The trees as they are seen from the air; and for later, what is modelled for whoever comes down among the houses: `nearby`, what hangs
 * from them and the lamps, and `leaves`, the trees themselves.
 */
export function* buildStreet(data: CityData, materials: Materials, shared: Shared, small: boolean, planted: Planted) {
  const trees = yield* buildTrees(data, materials, shared, small, planted)
  let hang: Made<typeof hangings> | null = null
  return {
    group: trees.group,
    trunks: trees.trunks,
    leaves: { object: trees.nearby, update: trees.join },
    /** Somebody is close enough to a tree for its picture to be too little. */
    get wanted(): boolean { return trees.wanted },
    *nearby(): Turns<THREE.Group> {
      hang = yield* hangings(data, materials, small)
      return hang.group
    },
    update(eye: THREE.Vector3, camera?: THREE.Camera): void {
      trees.update(eye, camera)
      hang?.update(eye, camera)
    },
  }
}

function* hangings(data: CityData, materials: Materials, small: boolean): Turns<{ group: THREE.Group; update: (eye: THREE.Vector3, camera?: THREE.Camera) => void }> {
  const group = new THREE.Group()
  const reach = small ? 0.7 : 1

  // --- Lamps ---------------------------------------------------------------------
  const lamps = new Places(data.lamps, 5)
  /** On the avenues, a tall post with its arm over the roadway; in the old town, a lantern of iron. */
  const mast = weld([
    part(rod(0.05, 0.09, 8.2, 8), IRON, { at: [0, 4.1, 0] }),
    part(rod(0.14, 0.17, 0.7, 8), IRON, { at: [0, 0.35, 0] }),
    part(tube([[0, 8.1, 0], [0, 8.5, 0.35], [0, 8.6, 1.5]], 0.035, 8, 5), IRON),
    part(box(0.26, 0.09, 0.62), IRON, { at: [0, 8.6, 1.6] }),
    part(box(0.2, 0.02, 0.5), { colour: [1, 0.8, 0.55], burn: 1.6 }, { at: [0, 8.545, 1.6] }),
  ])
  const lantern = weld([
    part(lathe([[0.17, 0], [0.17, 0.12], [0.11, 0.2], [0.1, 0.62], [0.06, 0.72], [0.045, 1.2], [0.04, 3.05], [0.08, 3.1], [0.04, 3.16], [0.0, 3.2]], 8), IRON),
    part(rod(0.17, 0.1, 0.42, 6), { colour: WARM, burn: 1.5 }, { at: [0, 3.42, 0] }),
    part(rod(0.03, 0.2, 0.14, 6), IRON, { at: [0, 3.7, 0] }),
    part(rod(0.012, 0.012, 0.16, 4), IRON, { at: [0, 3.82, 0] }),
    ...[0, 1, 2, 3, 4, 5].map((i) => part(box(0.014, 0.44, 0.014), IRON, { at: [Math.cos((i * Math.PI) / 3) * 0.145, 3.42, Math.sin((i * Math.PI) / 3) * 0.145] })),
  ])
  /** On the Malecón, black iron with two lanterns on scrolls, one each way along the walk. */
  const pair = weld([
    part(lathe([[0.26, 0], [0.26, 0.16], [0.17, 0.26], [0.19, 0.5], [0.1, 0.85], [0.07, 1.3], [0.05, 4.3], [0.1, 4.36], [0.05, 4.44], [0.09, 4.9], [0, 5.35]], 8), IRON),
    ...[1, -1].flatMap((s) => [
      part(tube([[0, 3.9, 0], [0, 4.15, 0.34 * s], [0, 4.62, 0.4 * s], [0, 4.86, 0.7 * s]], 0.026, 10, 5), IRON),
      part(rod(0.21, 0.13, 0.52, 6), { colour: WARM, burn: 1.5 }, { at: [0, 4.56, 0.72 * s] }), part(rod(0.03, 0.25, 0.2, 6), IRON, { at: [0, 4.92, 0.72 * s] }), part(rod(0.13, 0.05, 0.1, 6), IRON, { at: [0, 4.25, 0.72 * s] }),
    ]),
  ])
  yield
  const masts = new Crowd(mast, materials.prop, 420), lanterns = new Crowd(lantern, materials.prop, 420), pairs = new Crowd(pair, materials.prop, 40)

  // --- Balconies and glazed bays -------------------------------------------------------
  // The wall shader and this read the same facade record, so that the real thing
  // hangs on the very bay where the far wall has it drawn.
  const hung: number[] = [], painted: (readonly [number, number, number])[] = []
  const w = data.wallList
  for (let i = 0; i < w.length; i += WALL_FIELDS) {
    if (i % (WALL_FIELDS * 64) === 0) yield
    const style = w[i + 9]!, L = w[i + 5]!, seed = w[i + 10]!, floors = w[i + 7]!, base = w[i + 6]!, record = w[i + 11]!
    if (w[i + 8] !== 0 || style > 4 || L <= 1.7) continue
    const front = new Facade(data.facades, record)
    const x0 = w[i]!, z0 = w[i + 1]!, x1 = w[i + 2]!, z1 = w[i + 3]!, u0 = w[i + 4]!
    const span = Math.hypot(x1 - x0, z1 - z0)
    const n = Math.max(1, Math.floor(L / front.spacing + 0.5)), bw = L / n, tone = painted.push(front.joinery, front.railing) - 2
    const nx = (z1 - z0) / span, nz = -(x1 - x0) / span
    for (let bay = 0; bay < n; bay += 1) {
      const t = ((bay + 0.5) * bw - u0) / span
      if (t < 0.02 || t > 0.98) continue
      for (let fl = Math.max(1, base); fl < floors; fl += 1) {
        const kind = front.opening(fl, floors, bay, n)
        if (kind !== 1 && kind !== 2) continue
        const half = kind === 2 ? Math.min(bw * 0.44, 1.35) + 0.06 : front.joined ? bw / 2 + 0.02 : front.half(bw) + 0.4
        hung.push(x0 + (x1 - x0) * t, z0 + (z1 - z0) * t, GROUND_FLOOR + (fl - 1) * STOREY, Math.atan2(nx, nz), half, kind === 2 ? 4 + ((seed * 7 + bay * 5 + fl * 3) % 5 < 2 ? 1 : 0) : front.rail, tone)
      }
    }
  }
  const balconies = new Places(new Float32Array(hung), 7)
  yield
  const STONE = [0.42, 0.37, 0.30] as const, GLASS = [0.02, 0.026, 0.034] as const
  /** Unit wide: the instance stretches it to its bay. */
  const slab = (deep: number): THREE.BufferGeometry[] => [
    part(box(2.04, 0.1, deep + 0.05), STONE, { at: [0, -0.02, deep / 2] }),
    part(box(1.92, 0.07, deep - 0.05), STONE, { at: [0, -0.1, deep / 2 - 0.03] }),
  ]
  const rail = (deep: number): THREE.BufferGeometry[] => [
    part(box(2, 0.035, 0.05), own(), { at: [0, 0.98, deep] }),
    ...[-1, 1].map((x) => part(box(0.05, 0.035, deep), own(), { at: [x, 0.98, deep / 2] })),
  ]
  const bars = (deep: number): THREE.BufferGeometry[] => [
    part(new THREE.PlaneGeometry(2, 1), ownBars, { at: [0, 0.5, deep] }),
    ...[-1, 1].map((x) => part(new THREE.PlaneGeometry(deep, 1), ownBars, { at: [x, 0.5, deep / 2], turn: [0, Math.PI / 2, 0] })),
  ]
  const wallRail = (deep: number): THREE.BufferGeometry[] => [
    part(box(2, 0.86, 0.09), own(), { at: [0, 0.43, deep] }),
    part(box(2.03, 0.06, 0.13), own(0.8), { at: [0, 0.88, deep] }),
    ...[-0.97, 0.97].map((x) => part(box(0.06, 0.86, deep), own(), { at: [x, 0.43, deep / 2] })),
  ]
  const glassRail = (deep: number): THREE.BufferGeometry[] => [
    part(box(2, 0.86, 0.02), [0.10, 0.13, 0.14], { at: [0, 0.48, deep] }),
    part(box(2, 0.04, 0.05), [0.4, 0.41, 0.42], { at: [0, 0.94, deep] }),
    ...[-1, 1].map((x) => part(box(0.02, 0.86, deep), [0.10, 0.13, 0.14], { at: [x, 0.48, deep / 2] })),
  ]
  /** A mirador: a box of small panes hung from the wall, dark or with somebody at home. */
  const mirador = (lit: boolean): THREE.BufferGeometry => {
    const deep = 0.62, pane = lit ? { colour: [0.95, 0.62, 0.34] as const, burn: 0.3 } : { colour: GLASS, burn: 3 }
    const posts = [-1, -0.5, 0, 0.5, 1].map((x) => part(box(0.05, 2.62, 0.06), own(), { at: [x * 0.98, 1.36, deep] }))
    const bars = [0.12, 0.86, 1.3, 1.9, 2.62].map((y) => part(box(2, y === 0.86 ? 0.09 : 0.05, 0.07), own(), { at: [0, y, deep] }))
    const sides = [-1, 1].flatMap((x) => [
      part(box(0.02, 2.5, deep - 0.06), pane, { at: [x * 0.97, 1.38, deep / 2] }),
      ...[0.12, 0.86, 1.9, 2.62].map((y) => part(box(0.05, 0.06, deep), own(), { at: [x * 0.98, y, deep / 2] })),
    ])
    return weld([
      ...posts, ...bars, ...sides,
      part(box(1.94, 1.72, 0.02), pane, { at: [0, 1.76, deep - 0.02] }),
      part(box(1.94, 0.78, 0.04), own(0.85), { at: [0, 0.48, deep - 0.01] }),
      part(box(2.08, 0.12, deep + 0.1), own(0.9), { at: [0, 0.03, deep / 2] }),
      part(box(2.08, 0.1, deep + 0.1), own(0.9), { at: [0, 2.7, deep / 2] }),
    ])
  }
  // What can be seen through goes apart: blended all together, slabs and miradores were drawn in full however much hid them.
  const fronts = [
    [...slab(0.55), ...rail(0.55)], [...slab(0.9), ...rail(0.9)], [...slab(1), ...wallRail(1)], [...slab(1), ...glassRail(1)],
  ].map((parts) => new Crowd(weld(parts), materials.balcony, 1400, true))
  fronts.push(...[false, true].map((lit) => new Crowd(mirador(lit), materials.balcony, 500, true)))
  yield
  const grilles = [bars(0.55), bars(0.9)].map((parts) => new Crowd(weld(parts), materials.railing, 1400, true))

  const all = [masts, lanterns, pairs, ...fronts, ...grilles]
  for (const crowd of all) group.add(crowd.mesh)

  // Of those round the eye, only the ones ahead: in a street the others were nine in ten, and a third of all that was drawn.
  const last = new THREE.Vector3(Infinity, 0, 0), sight = new Sight(9, 3)
  let empty = false, lens = 0
  const update = (eye: THREE.Vector3, camera?: THREE.Camera): void => {
    const high = eye.y > 45, zoom = camera ? camera.projectionMatrix.elements[0]! : 0
    if (high ? empty : eye.distanceToSquared(last) < sight.metres ** 2 && !sight.turned(camera) && zoom > lens * 0.98) return
    empty = high
    last.copy(eye)
    lens = zoom
    sight.look(camera)
    for (const crowd of all) crowd.start()
    const { x, y, z } = eye
    if (!high) {
      lamps.around(x, z, 0, 170 * reach, (o) => {
        const d = data.lamps
        if (!sight.sees(d[o]!, 4.3, d[o + 1]!, 5, Math.hypot(d[o]! - x, y, d[o + 1]! - z))) return
        const yaw = Math.atan2(d[o + 2]!, d[o + 3]!)
        if (d[o + 4] === 2) pairs.add(d[o]!, DYKE, d[o + 1]!, yaw)
        else (d[o + 4] === 0 ? masts : lanterns).add(d[o]!, 0, d[o + 1]!, yaw)
      })
      balconies.around(x, z, 0, 80 * reach, (o) => {
        const d = balconies.data
        if (!sight.sees(d[o]!, d[o + 2]! + 1.3, d[o + 1]!, d[o + 4]! + 1.8, Math.hypot(d[o]! - x, d[o + 2]! - y, d[o + 1]! - z))) return
        const kind = d[o + 5]!, tone = painted[d[o + 6]! + (kind > 3 ? 0 : 1)]!
        fronts[kind]!.add(d[o]!, d[o + 2]!, d[o + 1]!, d[o + 3]!, d[o + 4]!, 1, 1, tone)
        grilles[kind]?.add(d[o]!, d[o + 2]!, d[o + 1]!, d[o + 3]!, d[o + 4]!, 1, 1, tone)
      })
    }
    for (const crowd of all) crowd.finish()
  }
  return { group, update }
}
