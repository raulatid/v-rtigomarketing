/**
 * Two Christmas markets by the river. The one before the town hall is the
 * European one that the city announces: chalets, lamps from post to post and a
 * carpet. On the Malecón there is no picture of one: its stalls are plain and
 * stand where they would fit, and in its garden are the giant flowers of light
 * and the fireflies that are really there, from the 12th of December.
 */
import * as THREE from 'three'
import type { Garlands } from './garlands'
import { DYKE, DYKE_LINE, glorietaAt } from './grounds'
import type { Materials } from './materials'
import { Crowd } from './nearField'
import type { Terrain } from './paths'
import { ball, box, part, rod, seeded, weld } from './shape'
import { spill } from './spill'
import { CLOTHS, eavesOf, raiseCrowd, raiseHeap, raiseStalls, raiseWares, type Shape, type Stall, type Stander, thinLast, TINT, type Trade } from './stalls'
import { type At, type Rgb, strand } from './trace'
import type { Turns } from './turns'

const GOLD: Rgb = [1.35, 0.8, 0.3], WARM: Rgb = [0.8, 0.66, 0.44]
const TRADES: readonly Trade[] = ['toys', 'clay', 'baubles', 'sweets', 'wool', 'candles', 'flowers', 'wicker']
/** From how far a jar on a counter is worth its shape, is still something, and a person. */
const JAR_REACH = 34, SHELF_REACH = 60, WARES_REACH = 190, CROWD_REACH = 430
const FACELESS = 130
/** From how far a stall is its boards and its roof, and a person a coat with a head, through the lens of the first picture. */
const BOARDS_REACH = 230, COAT_REACH = 200, LENS = 2.36, THIN = 0.15
/** Under this, and as near as that, there are the ones of `crowds.ts`, that walk. */
const STREET = 45, NEAR = 90
/** Whether they are out: whoever has only flown has not fetched them, and then these stay. */
export const walkers = { out: false }

const ground = ([x, , z]: At): [number, number] => [x, z]

export function* buildMarkets(group: THREE.Group, trace: Garlands, light: Uint8Array, trees: Float32Array, terrain: Terrain, materials: Materials, small = false): Turns<void> {
  const random = seeded(1224), trunks: number[] = []
  for (let i = 0; i < trees.length; i += 4) if (trees[i]! > -900 && trees[i]! < -90 && trees[i + 1]! > 90 && trees[i + 1]! < 320) trunks.push(trees[i]!, trees[i + 1]!)
  const stands: Stall[] = [], heaps = new Crowd(raiseHeap(), materials.prop, 64, true), trays = new Map<Trade, Crowd>(), dealt = new THREE.Vector3(Infinity, 0, 0)
  const clear = (x: number, z: number, room: number): boolean => { for (let i = 0; i < trunks.length; i += 2) if (Math.hypot(trunks[i]! - x, trunks[i + 1]! - z) < room) return false; return true }

  group.add(heaps.mesh)
  yield
  yield* glorieta()
  yield
  yield* malecon()
  yield

  /** Everything of one market: its stalls in one piece, their wares in another, and its people. */
  function* market(stalls: readonly Stall[], strollers: readonly Stander[], seed: number, also: THREE.BufferGeometry): Turns<void> {
    const people: Stander[] = [...strollers]
    for (const stall of stalls) {
      const { x, z, turn, shape, y = 0 } = stall, c = Math.cos(turn), s = Math.sin(turn), half = shape === 'fryer' ? 2.6 : shape === 'chestnuts' ? 0.7 : 1.5
      const at = (u: number, h: number, d: number): At => [x + u * c + d * s, y + h, z - u * s + d * c]
      for (const line of eavesOf(stall)) trace.path(line.map(([u, h, d]) => at(u, h, d)), shape === 'cross' || shape === 'fryer' ? GOLD : WARM, 0.15)
      const before = at(0, 0, 2.6)
      spill(light, [before[0], before[2]], shape === 'fryer' ? 9 : 6.5, [0.42, 0.28, 0.13])
      // Whoever buys, two or three abreast at the counter, and others that look over their shoulders.
      const buyers = Math.floor(random() * (half * 2.4)) + 1
      for (let k = 0; k < buyers; k += 1) {
        const row = k > half * 1.6 ? 1 : 0, spot = at(((k + 0.5) / Math.max(buyers, 2) - 0.5) * half * 2 + 0.25 * (random() - 0.5), 0, 2.05 + row * 0.75 + 0.2 * random())
        people.push([spot[0], spot[2], turn + Math.PI + 0.7 * (random() - 0.5), y])
      }
      for (const u of half > 2 ? [-1.5, 0, 1.5] : [0]) { const spot = at(u, 0, 2.3); terrain.counters.push(spot[0], spot[2], turn + Math.PI) }
      for (let u = -half; u <= half; u += 0.5) for (let d = -1; d <= 1.5; d += 0.5) { const spot = at(u, 0, d); terrain.block(spot[0], spot[2]) }
    }
    yield
    const raised = raiseStalls(stalls, seed, 'shell')
    yield
    const stood = weld([raised, also])
    yield
    const broad = thinLast(stood, [THIN])[0]!, shell = put(stood), { center, radius } = shell.geometry.boundingSphere ?? (shell.geometry.computeBoundingSphere(), shell.geometry.boundingSphere!)
    let stocked = false
    shell.onBeforeRender = (_renderer, _scene, { position, projectionMatrix }) => {
      stood.setDrawRange(0, position.distanceTo(center) - radius > lens(BOARDS_REACH, projectionMatrix) ? broad : Infinity)
      deal(position)
      if (stocked || position.y < 0 || position.distanceTo(center) - radius > SHELF_REACH) return
      stocked = true
      put(raiseStalls(stalls, seed, 'wares'), (_, far) => far < SHELF_REACH)
    }
    stands.push(...stalls.filter(({ shape }) => shape !== 'fryer' && shape !== 'chestnuts'))
    if (!people.length) return
    yield
    // On a telephone one in three is enough of a crowd from where nobody has a face, so those three thirds go one after another.
    const some = small ? [0, 1, 2].flatMap((k) => people.filter((_, i) => i % 3 === k)) : people, out = (eye: THREE.Vector3, far: number): boolean => (!walkers.out || eye.y > STREET || far > NEAR) && far < CROWD_REACH
    const crowd = raiseCrowd(some, seed)
    yield
    const coats = raiseCrowd(small ? some.slice(0, Math.ceil(some.length / 3)) : some, seed, true), third = Math.floor(crowd.getAttribute('position').count / 9) * 3
    put(crowd, (eye, far, plain) => out(eye, far) && !plain && (small && far > FACELESS ? third : true))
    put(coats, (eye, far, plain) => out(eye, far) && plain)
  }
  /** What is for sale, whole on the counters at hand and as a heap on the others. The river's eye, under the ground, does not count. */
  function deal(eye: THREE.Vector3): void {
    if (eye.y < 0 || eye.distanceToSquared(dealt) < 4) return
    dealt.copy(eye)
    heaps.start()
    for (const tray of trays.values()) tray.start()
    let made = false
    for (const { x, z, y = 0, turn, trade } of stands) {
      const far = Math.hypot(x - eye.x, y - eye.y, z - eye.z)
      if (far > WARES_REACH) continue
      let tray = far < JAR_REACH ? trays.get(trade) : undefined
      if (far < JAR_REACH && !tray && !made) {
        // Made the first time somebody comes this near, one at a time: from the air nobody ever does.
        made = true
        dealt.x = Infinity
        tray = new Crowd(raiseWares(trade), materials.prop, 8)
        trays.set(trade, tray)
        group.add(tray.mesh)
      }
      if (tray) tray.add(x, y, z, turn)
      else heaps.add(x, y, z, turn, 1, 1, 1, TINT[trade])
    }
    heaps.finish()
    for (const tray of trays.values()) tray.finish()
  }
  function lens(metres: number, { elements }: THREE.Matrix4): number { return (metres * elements[5]!) / LENS }
  function put(geometry: THREE.BufferGeometry, shows?: (eye: THREE.Vector3, far: number, plain: boolean) => boolean | number): THREE.InstancedMesh {
    const mesh = new THREE.InstancedMesh(geometry, materials.prop, 1)
    mesh.setMatrixAt(0, new THREE.Matrix4())
    mesh.matrixAutoUpdate = false
    if (shows) {
      geometry.computeBoundingSphere()
      const { center, radius } = geometry.boundingSphere!
      mesh.onBeforeRender = (_renderer, _scene, camera) => {
        const far = Math.max(0, camera.position.distanceTo(center) - radius), shown = shows(camera.position, far, far > lens(COAT_REACH, camera.projectionMatrix))
        geometry.setDrawRange(0, shown === true ? Infinity : +shown)
      }
    }
    group.add(mesh)
    return mesh
  }
  /** Couples and families on their way, some of them stopped. */
  function strollers(count: number, spot: () => readonly [x: number, z: number, along: number, y: number]): Stander[] {
    const out: Stander[] = []
    for (let i = 0; i < count; i += 1) {
      const [x, z, along, y] = spot(), heading = random() < 0.8 ? along + (random() < 0.5 ? 0 : Math.PI) + 0.4 * (random() - 0.5) : random() * 6.28, together = random() < 0.25 ? 1 : random() < 0.7 ? 2 : 3
      if ((y ? false : terrain.kind(x, z) !== 0) || !clear(x, z, 1.2)) continue
      for (let k = 0; k < together; k += 1) out.push([x + Math.cos(heading) * 0.62 * (k - (together - 1) / 2), z - Math.sin(heading) * 0.62 * (k - (together - 1) / 2) + 0.15 * random(), heading, y])
    }
    return out
  }

  function* glorieta(): Turns<void> {
    const south = -0.083, stalls: Stall[] = []
    const add = (u: number, d: number, turn: number, shape: Shape, trade: Trade, cloth?: Stall['cloth']): void => { const [x, z] = glorietaAt(u, d); if (clear(x, z, 2)) stalls.push({ x, z, turn, shape, trade, ...(cloth && { cloth }) }) }
    // Backs to the beds, counters to the street; and on the other side, before the town hall, the other way.
    const kinds: readonly Shape[] = ['chalet', 'cross', 'chalet', 'awning', 'cross', 'chalet', 'marquee', 'cross', 'chalet', 'awning', 'chalet', 'cross']
    for (let i = 0; i < 12; i += 1) add(i < 6 ? -34.2 + i * 4.3 : 15.4 + (i - 6) * 4.3, i < 6 ? 9.2 : 10.4, south, kinds[i]!, TRADES[(i * 3 + 1) % 8]!, [CLOTHS.red, CLOTHS.pine, CLOTHS.navy][i % 3])
    for (let i = 0; i < 5; i += 1) add(15.2 + i * 4.6, -4.2, south + Math.PI, (['cross', 'awning', 'chalet', 'marquee', 'chalet'] as const)[i]!, TRADES[(i * 5 + 2) % 8]!, i % 2 ? CLOTHS.pine : CLOTHS.red)
    add(9.6, 11.4, south - 0.5, 'chestnuts', 'sweets', CLOTHS.pine)
    add(-9.4, 11.2, south + 0.4, 'chestnuts', 'sweets')
    // The carpet before them, and lamps from side to side over it.
    const carpet = (u: number, d: number, long: number): THREE.BufferGeometry => { const [x, z] = glorietaAt(u, d); return part(box(long, 0.04, 1.7), [0.15, 0.008, 0.012], { at: [x, 0.17, z], turn: [0, -0.083, 0] }) }
    yield
    const cloth = weld([carpet(-23.4, 11.9, 26), carpet(26.2, 13.0, 26)]), n = cloth.getAttribute('normal')
    for (let i = 0; i < n.count; i += 1) if (n.getY(i) > 0.5) n.setXYZ(i, 0.5, 0.5, 0.7)
    const post = (u: number, d: number, y = 3.75): At => { const [x, z] = glorietaAt(u, d); return [x, y, z] }
    const zigzag = (posts: readonly (readonly [number, number])[]): void => posts.forEach((from, i) => { const to = posts[i + 1]; if (to) hang(post(...from), post(...to)) })
    zigzag([[-37, 7.3], [-30, 13], [-23, 7.3], [-16, 13], [-9.6, 7.3], [-9.2, 2.6]])
    zigzag([[12, 8.6], [14, 14], [24.5, 8.6], [28, 14], [37.6, 8.6]])
    zigzag([[-37, 7.3], [-23, 7.3], [-9.6, 7.3]])
    zigzag([[12, 8.6], [24.5, 8.6], [37.6, 8.6]])
    for (const u of [12, 37.6]) hang(post(u, -2.2), post(24.8, -2.4, 4.4))
    yield
    yield* market(stalls, strollers(84, () => { const u = -56 + random() * 116, front = random() < 0.55, [x, z] = glorietaAt(u, front ? 11.2 + random() * 1.8 : -8.6 + random() * 3); return [x, z, Math.PI / 2 - 0.083, 0] }), 31, weld([cloth, pole(...glorietaAt(24.8, -2.4), 0, 4.45)]))
  }

  function* malecon(): Turns<void> {
    /** Metres from the gates back into the country, and aside of the middle of the walk: less than none, the garden. */
    const onWalk = (s: number, d: number): readonly [x: number, z: number, heading: number] => {
      let left = s
      for (let i = DYKE_LINE.length - 1; i > 0; i -= 1) {
        const [bx, bz] = DYKE_LINE[i]!, [ax, az] = DYKE_LINE[i - 1]!, l = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / l, uz = (bz - az) / l
        if (left <= l || i === 1) return [bx - ux * left - uz * d, bz - uz * left + ux * d, Math.atan2(-uz, ux)]
        left -= l
      }
      return [0, 0, 0]
    }
    const stalls: Stall[] = [], kinds: readonly Shape[] = ['awning', 'chalet', 'marquee', 'awning', 'cross', 'chalet', 'awning', 'marquee', 'cross'], cloths = [CLOTHS.red, CLOTHS.navy, CLOTHS.pine, CLOTHS.ochre]
    // Along the side of the garden, but for where its steps go down (`STEPS` in dyke.ts).
    let i = 0
    for (let s = 9; s < 128; s += 4.7) {
      const from = 446.2 - s
      if ([384, 303].some((step) => Math.abs(from - step) < 3.4)) continue
      const fryer = i === 4 || i === 15, [x, z, heading] = onWalk(fryer ? s + 1.2 : s, -3.25)
      stalls.push({ x, z, turn: heading, shape: fryer ? 'fryer' : kinds[i % 9]!, trade: TRADES[(i * 3) % 8]!, cloth: fryer ? CLOTHS.red : cloths[i % 4]!, y: DYKE })
      if (fryer) s += 2.6
      i += 1
    }
    for (const s of [30, 88]) { const [x, z, heading] = onWalk(s, 3.1); stalls.push({ x, z, turn: heading + Math.PI, shape: 'chestnuts', trade: 'sweets', cloth: s > 50 ? CLOTHS.pine : CLOTHS.ochre, y: DYKE }) }
    // Lamps across the walk, from side to side.
    const post = (s: number, d: number): At => { const [x, z] = onWalk(s, d); return [x, DYKE + 4.6, z] }
    const poles = [pole(...ground(post(14, -4.9)), DYKE, 4.65)]
    for (let s = 14; s < 128; s += 9.5) {
      const here = post(s, -4.9), over = post(s + 4.75, 4.3), next = post(s + 9.5, -4.9)
      hang(here, over)
      hang(over, next)
      poles.push(pole(...ground(over), DYKE, 4.65), pole(...ground(next), DYKE, 4.65))
    }
    yield
    yield* market(stalls, strollers(120, () => { const [x, z, heading] = onWalk(4 + random() * 190, -0.4 + random() * 3.2); return [x, z, heading + Math.PI / 2, DYKE] }), 77, weld(poles))
    yield
    dreams()
  }

  /** Lamps on a wire; from afar, one for every two of them. */
  function hang(a: At, b: At): void { trace.either(a, () => strand(trace, a, b, 0.8, 0.45), () => strand(trace, a, b, 1.6, 0.45, GOLD, [2.3, 2.1, 1.76])) }
  /** What a string of lamps hangs from where there is no lamp post. */
  function pole(x: number, z: number, y: number, h: number): THREE.BufferGeometry {
    return weld([part(rod(0.04, 0.055, h, 5), [0.02, 0.02, 0.022], { at: [x, y + h / 2, z] }), part(rod(0.22, 0.26, 0.12, 8), [0.2, 0.19, 0.18], { at: [x, y + 0.06, z] })])
  }

  /** The garden of the Malecón by night: flowers as tall as a house, lit from inside, and fireflies among them. */
  function dreams(): void {
    const petals: THREE.BufferGeometry[] = [], beds = [[-490, 181, 15, 4], [-487, 144, 10, 4], [-530, 168, 17, 10], [-569, 210, 6, 5], [-592, 203, 5, 5], [-613, 208, 5, 4]] as const
    const HUES: readonly Rgb[] = [[0.85, 0.03, 0.26], [0.05, 0.22, 0.95], [0.9, 0.34, 0.02], [0.4, 0.05, 0.85], [0.02, 0.6, 0.36], [0.9, 0.06, 0.03]]
    let n = 0
    const flower = (x: number, z: number, h: number, r: number, hue: Rgb): void => {
      const count = 7 + (n % 3), lean = 0.16 * (random() - 0.5), top: At = [x + lean * h, h, z + 0.12 * h * (random() - 0.5)], stem: At[] = [[x, 0, z], [x + lean * h * 0.2, h * 0.5, z], top], low: Rgb = [hue[0] * 0.45, hue[1] * 0.45, hue[2] * 0.45]
      for (const s of [-0.05, 0.05]) trace.path(stem.map(([a, b, c]): At => [a + s, b, c]), [0.1, 0.75, 0.22], 0.14)
      for (const [t, side] of [[0.34, 1], [0.5, -1]] as const) { const u = x + lean * h * t; trace.path([[u, h * t, z], [u + side * h * 0.16, h * (t + 0.1), z], [u + side * h * 0.27, h * (t + 0.04), z], [u, h * t, z]], [0.08, 0.6, 0.18], 0.12) }
      for (let k = 0; k < count; k += 1) {
        const a = (k / count) * Math.PI * 2 + n, c = Math.cos(a), s = Math.sin(a), w = (r * Math.PI) / count, phase = n * 1.7 + k * 0.4
        const at = (t: number, side: number): At => { const reach = r * t, rise = r * (0.55 * t - 0.62 * t * t) + 0.1, wide = side * w * Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.88)) * 0.95; return [top[0] + c * reach - s * wide, top[1] + rise, top[2] + s * reach + c * wide] }
        const rim: At[] = [at(0, 0), at(0.35, 1), at(0.7, 1), at(1, 0), at(0.7, -1), at(0.35, -1), at(0, 0)]
        trace.path(rim, hue, 0.13, () => ({ to: low, pace: 0.9, phase, edge: 0.5 }))
        const cloth = new THREE.BufferGeometry(), faces = [0, 1, 5, 1, 2, 5, 2, 4, 5, 2, 3, 4]
        cloth.setAttribute('position', new THREE.Float32BufferAttribute(faces.flatMap((i) => [...rim[i]!]), 3))
        cloth.computeVertexNormals()
        petals.push(part(cloth, { colour: hue, burn: 0.3 }))
      }
      petals.push(part(ball(r * 0.2, 8, 5), { colour: [1, 0.72, 0.25], burn: 0.9 }, { at: [top[0], top[1] + 0.12, top[2]] }))
      spill(light, [x, z], r * 2.6 + 3, [hue[0] * 0.4 + 0.02, hue[1] * 0.4 + 0.02, hue[2] * 0.4 + 0.02])
      n += 1
    }
    for (const [x, z, rx, rz] of beds) {
      const many = Math.max(2, Math.round((rx * rz) / 17))
      for (let i = 0, tries = 0; i < many && tries < 40; tries += 1) {
        const a = random() * 6.28, q = Math.sqrt(random()), fx = x + Math.cos(a) * rx * q, fz = z + Math.sin(a) * rz * q
        if (terrain.kind(fx, fz) !== 0 || !clear(fx, fz, 2.6)) continue
        flower(fx, fz, 3.2 + 2.6 * random(), 1.5 + 0.9 * random(), HUES[n % HUES.length]!)
        terrain.block(fx, fz)
        i += 1
      }
      for (let i = 0; i < rx * 5; i += 1) { const a = random() * 6.28, q = 1.25 * Math.sqrt(random()); trace.dot([x + Math.cos(a) * rx * q, 0.25 + 1.8 * random() ** 2, z + Math.sin(a) * rz * q], [1.0, 1.5, 0.3], 0.5, { to: [0.02, 0.05, 0.01], pace: 0.8 + 1.4 * random(), phase: random() * 6.28, edge: 0.35 }) }
    }
    if (petals.length) put(weld(petals))
  }
}
