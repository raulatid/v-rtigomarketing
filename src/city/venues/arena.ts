/**
 * The cases of success, in the bullring at night. The camera jumps over the
 * roof and comes down round the ring while the house goes dark; the lamps
 * strike one after another, and the clients come up out of the sand as slabs
 * of black stone. The ring turns in the hand, and whoever stops in front says
 * what was done for them.
 */
import * as THREE from 'three'
import type { CaseStudy } from '../../content/types'
import { buildDrift, buildLamps, buildSand, buildSlabs } from './arenaAir'
import { DOOR, RING } from './arenaBowl'
import { chartMaterial } from './arenaChart'
import { BACK, createLight, houseMaterial, LAMP, LAMPS, RISE, sandMaterial, SLAB, SLOTS } from './arenaLight'
import { createStage, paintPlate, PLATE, type Pose, printMaterial, tintOf } from './arenaStage'
import { writeShaders } from '../shaders'
import { Board, siteType } from './board'
import { thrown } from './stroke'
import { GATES, type OpenVenue, type Venue } from './venue'

/** Most slabs up at once. With more clients, one sinks behind while the next comes up. */
const MOST = 10
/** Seconds: the flight down, the way out, and when the first lamp strikes. */
const DOWN = 3.1, OUT = 1.15, STRIKE = 0.75
const FRONT = DOOR + Math.PI
/** The way down: angle round the ring from the gate, distance from its middle and height, at each share of the time. */
const PATH = [[0, 0, 98.8, 46], [0.2, 0.09, 70, 36], [0.4, 0.3, 43, 23], [0.6, 0.58, 27.5, 11.5], [0.8, 0.86, 26, 5], [1, 1, 28.75, 3.3]] as const

const smooth = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
/** The next frame; or a moment, in a tab nobody looks at, where frames do not come. */
const frame = (): Promise<void> => new Promise((resolve) => { const late = setTimeout(resolve, 50); requestAnimationFrame(() => { clearTimeout(late); resolve() }) })

/** A slab in its place of the ring. */
interface Place { item: number; born: number; tint: THREE.Color; hot: number; up: number; plates: THREE.Mesh[] }

export const openArena: OpenVenue<CaseStudy> = async (host) => {
  const { items, scene, camera, renderer, shared, still, small } = host, n = items.length
  const bull = scene.getObjectByName('toros') as THREE.Mesh | undefined, daylight = bull?.material, daily = renderer.toneMappingExposure
  const light = createLight(shared), type = await siteType()
  const group = new THREE.Group()
  group.visible = false

  // --- What it is made of, a little at a time: the flight is still on -------------------------------------------------
  const house = houseMaterial(light), sandy = sandMaterial(light)
  const sand = buildSand(sandy), slabs = buildSlabs(light)
  await frame()
  const lamps = buildLamps(light), drift = buildDrift(light, small)
  group.add(sand, slabs, ...lamps, ...drift)
  for (const one of [...lamps, ...drift, sand]) one.frustumCulled = false
  await frame()
  const stage = createStage(light, renderer, type, small)
  stage.group.position.set(RING.x, 0, RING.z)
  stage.group.rotation.y = Math.PI / 2 - FRONT
  stage.group.updateMatrixWorld(true)
  group.add(stage.group)
  light.uFront.value.set(Math.cos(FRONT), Math.sin(FRONT))
  await frame()
  // One plate for each client; its logo comes when it comes.
  const width = small || n > MOST ? 512 : 768, plates = items.map(() => new Board(width, Math.round((width * PLATE.h) / PLATE.w), renderer))
  const logos: Awaited<ReturnType<typeof paintPlate>>[] = []
  for (const [i, one] of items.entries()) { logos.push(await paintPlate(plates[i]!, one, type)); if (i % 2) await frame() }
  const sheet = new THREE.PlaneGeometry(PLATE.w, PLATE.h)
  const places: Place[] = Array.from({ length: SLOTS }, () => ({
    item: -1, born: -100, tint: new THREE.Color(), hot: 0, up: 0,
    plates: [0, 1].map(() => { const mesh = new THREE.Mesh(sheet, printMaterial(null)); mesh.matrixAutoUpdate = false; mesh.frustumCulled = false; mesh.renderOrder = 2; group.add(mesh); return mesh }),
  }))
  const foot = slabs.geometry.getAttribute('aFoot') as THREE.InstancedBufferAttribute
  const curtain = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'uniform float uDark; void main() { gl_FragColor = vec4(0.004, 0.006, 0.012, uDark); }',
    uniforms: { uDark: { value: 0 } }, transparent: true, depthTest: false, depthWrite: false,
  }))
  curtain.frustumCulled = false
  curtain.renderOrder = 99
  curtain.visible = false
  group.add(curtain)
  // Every shader and every texture on the card before anybody sees them.
  const twin = new THREE.Mesh(sheet, house), glass = new THREE.Mesh(sheet, chartMaterial(light))
  // Always the one that stands there: its detail may come while this waits, and the plain one goes with it.
  if (bull) Object.defineProperty(twin, 'geometry', { get: () => bull.geometry })
  const trial = new THREE.Group()
  trial.add(twin, glass)
  for (const one of [group, trial]) await writeShaders({ renderer, camera, rest: frame, together: host.together }, one, scene)
  await host.warm(group)
  await host.warm(trial)
  glass.material.dispose()
  for (const texture of [...plates.map((board) => board.texture), ...stage.textures]) { renderer.initTexture(texture); await frame() }
  scene.add(group)

  // --- The ring ------------------------------------------------------------------------------------------------------------
  const closed = n <= MOST, gap = (Math.PI * 2) / (closed ? Math.max(n, n === 1 ? 3 : 2) : MOST)
  /** Where the ring is, in clients: 2 when the third is in front. */
  let at = 0, speed = 0, goal = 0, held = false, flung = 0, grabbed = 0
  let now = 0, index = 0, pointed = -1, front = -1, leaving = -1, left = false, born = false, dark = 1
  const wrap = (d: number): number => { const m = ((d % n) + n) % n; return m > n / 2 ? m - n : m }
  const around = (i: number): number => ((i % n) + n) % n
  const reach = closed ? n / 2 + 1 : MOST / 2
  const show = (i: number): void => { if (i !== index) { index = i; host.onShow(i) } }
  const aim = (to: number): void => { goal = to; show(around(Math.round(to))) }

  // Lamps: one over each place but the front, which gets two, from both sides.
  const spots = Array.from({ length: Math.max(1, Math.min(n, MOST)) - 1 }, (_, k) => (k + 1) * gap).concat(n < 3 ? [2.1, -2.1] : []).slice(0, BACK - 2)
  const beams: { a: number; key: boolean; slot: number }[] = [...spots.map((a, slot) => ({ a, key: false, slot })), { a: 0.4, key: true, slot: spots.length }, { a: -0.4, key: true, slot: spots.length + 1 }, { a: Math.PI - 0.42, key: true, slot: BACK }, { a: Math.PI + 0.42, key: true, slot: BACK + 1 }]
  const pause = Math.min(0.15, 1.1 / beams.length)
  for (let i = 0; i < LAMPS; i += 1) { light.uLampAt.value[i]!.set(0, -90, 0, 0); light.uLampTo.value[i]!.set(0, -1, 0, 0) }
  beams.forEach(({ a, key, slot }) => {
    const angle = FRONT - a, from = new THREE.Vector3(RING.x + Math.cos(angle) * LAMP.r, LAMP.y, RING.z + Math.sin(angle) * LAMP.r)
    const on = key ? FRONT : angle, r = key || n > 2 ? SLAB.ring + 0.6 : 4
    const to = new THREE.Vector3(RING.x + Math.cos(on) * r, slot >= BACK ? 6.2 : key ? 3.9 : 1.8, RING.z + Math.sin(on) * r).sub(from).normalize()
    light.uLampAt.value[slot]!.set(from.x, from.y, from.z, 0)
    light.uLampTo.value[slot]!.set(to.x, to.y, to.z, 0)
  })

  const matrix = new THREE.Matrix4(), turned = new THREE.Matrix4(), moved = new THREE.Matrix4(), foes = new THREE.Vector3()
  const rise = (t: number): number => { const x = 1 - Math.min(1, Math.max(0, t / RISE)); return 1 - x * x * x }
  /** Seconds after the gate at which the client that stands `d` places from the front comes up: the farthest first. */
  const turnOf = (d: number): number => STRIKE + 0.2 + (1 - Math.abs(d) / Math.max(1, Math.min(n, MOST) / 2)) * 0.95 + (d < 0 ? 0.07 : 0)

  const stand = (elapsed: number): void => {
    const taken = new Set<number>()
    for (let i = 0; i < n; i += 1) {
      const d = wrap(i - at)
      if (Math.abs(d) > reach) continue
      taken.add(i)
      if (places.some((place) => place.item === i)) continue
      const free = places.find((place) => place.item < 0)
      if (!free) continue
      Object.assign(free, { item: i, born: born ? now : turnOf(d), hot: 0, up: 0 })
      free.tint.copy(tintOf(items[i]!.brandColor))
      for (const plate of free.plates) {
        const { uMap, uTrue } = (plate.material as THREE.ShaderMaterial).uniforms
        uMap!.value = plates[i]!.texture
        uTrue!.value = logos[i]!.logo ? 1 : 0
      }
    }
    born = true
    const sink = leaving >= 0 ? smooth(0, 0.5, leaving) : 0
    places.forEach((place, k) => {
      const { item, tint } = place, slab = light.uSlab.value[k]!, up = light.uSlabUp.value[k]!
      if (item >= 0 && !taken.has(item)) { place.item = -1; light.uBorn.value[k] = -100 }
      if (place.item < 0) {
        slabs.setMatrixAt(k, matrix.makeTranslation(0, -200, 0))
        slab.set(0, -900, 1, 0)
        up.set(0, 0, 0, -20)
        for (const plate of place.plates) plate.visible = false
        return
      }
      const d = wrap(item - at), angle = FRONT - d * gap, cos = Math.cos(angle), sin = Math.sin(angle)
      // Behind, where one goes down and another comes up.
      const edge = closed ? 1 : 1 - smooth(MOST / 2 - 0.85, MOST / 2 - 0.1, Math.abs(d))
      const climbed = still ? 1 : rise(now - place.born), h = climbed * edge * (1 - sink)
      if (h > 0.02 && place.up <= 0.02) light.uBorn.value[k] = still ? -100 : now
      place.up = h
      const near = item === pointed ? 1 : 0, ahead = Math.max(0, 1 - Math.abs(d) * 1.6)
      place.hot += (near - place.hot) * Math.min(1, elapsed * 10)
      const x = RING.x + cos * SLAB.ring, z = RING.z + sin * SLAB.ring, top = RING.sand - 0.12 + (SLAB.h + 0.12) * h
      matrix.makeRotationY(Math.PI / 2 - angle).setPosition(x, top - SLAB.h / 2, z)
      slabs.setMatrixAt(k, matrix)
      slab.set(x, z, cos, sin)
      const glow = smooth(0, 0.25, h) * (0.75 + 0.5 * place.hot + 0.35 * ahead) * (1 + 1.6 * Math.exp(-Math.max(0, now - place.born) * 3)) * (1 - sink)
      up.set(tint.r * glow, tint.g * glow, tint.b * glow, top)
      foot.setXYZW(k, tint.r * glow, tint.g * glow, tint.b * glow, place.hot)
      // Its name lights up once it is out; not behind the figures of the one in front, on a phone on its side.
      const lit = smooth(0.55, 1, h) * (2.1 + 1.2 * ahead + 1.6 * place.hot) * (1 - sink) * (pose.aside ? 1 - smooth(0.3, 0.6, Math.abs(d)) : 1)
      place.plates.forEach((plate, side) => {
        plate.visible = lit > 0.01
        plate.matrix.multiplyMatrices(matrix, turned.makeRotationY(side * Math.PI).multiply(moved.makeTranslation(0, PLATE.y - RING.sand - SLAB.h / 2, SLAB.t / 2 + 0.012)))
        ;(plate.material as THREE.ShaderMaterial).uniforms.uPower!.value = lit
      })
    })
    slabs.instanceMatrix.needsUpdate = true
    foot.needsUpdate = true
    light.uTurn.value = at * gap
    light.uJoint.value = still ? 1 : smooth(0.6, 1.4, now)
  }

  const shine = (): void => {
    const out = leaving >= 0 ? 1 - smooth(0, 0.3, leaving) : 1
    let all = 0
    beams.forEach(({ key, slot }, i) => {
      const t = now - STRIKE - i * pause
      // An arc strikes: over the top, a stumble, and steady.
      const strike = still ? 1 : t < 0 ? 0 : t < 0.05 ? 1.9 : t < 0.09 ? 0.5 : 1 + 1.5 * Math.exp(-(t - 0.09) * 6)
      const hush = slot >= BACK ? 0.95 : key ? 0.8 : 0.72 - 0.34 * smooth(2.4, 3.4, now)
      const power = strike * hush * out
      all += power
      // The slab nearest to where it points is the one that may stand in its way.
      const lamp = light.uLampAt.value[slot]!, to = light.uLampTo.value[slot]!
      lamp.w = power
      const s = key ? Math.hypot(RING.x + Math.cos(FRONT) * SLAB.ring - lamp.x, RING.z + Math.sin(FRONT) * SLAB.ring - lamp.z) : lamp.y / -to.y, x = lamp.x + to.x * s, z = lamp.z + to.z * s
      let best = 0, least = Infinity
      light.uSlab.value.forEach((slab, k) => { const d = Math.hypot(slab.x - x, slab.y - z); if (d < least) { least = d; best = k } })
      to.w = best
    })
    const front_ = places.find((place) => place.item === index), glow = (all / beams.length) * 0.15
    light.uBounce.value.set(1, 0.72, 0.44).multiplyScalar(glow)
    if (front_) light.uBounce.value.add(foes.set(front_.tint.r, front_.tint.g, front_.tint.b).multiplyScalar(0.035 * out))
    const down = (still ? 1 : smooth(0.15, 1.0, now)) * (leaving >= 0 ? 1 - smooth(0.05, 0.6, leaving) : 1)
    light.uHouse.value.set(0.05, down * 1.3)
    // The eye closes a little with the dark: the night over the roof is deeper, and the lamps bite.
    renderer.toneMappingExposure = daily * (1 - 0.42 * down)
  }

  // --- The eye --------------------------------------------------------------------------------------------------------------
  const spots3 = PATH.map(([, turn, r, y]) => new THREE.Vector3(turn, r, y)), way = new THREE.CatmullRomCurve3(spots3, false, 'catmullrom', 0.5)
  const gate = new THREE.Vector3(...GATES.cases.at), first = new THREE.Vector3(...GATES.cases.look), look = new THREE.Vector3(), eye = new THREE.Vector3(), last = new THREE.Vector3(), lastLook = new THREE.Vector3()
  const start = Math.atan2(gate.z - RING.z, gate.x - RING.x), sweep = ((FRONT - start) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2)
  const lean = new THREE.Vector2(), leaned = new THREE.Vector2()
  let slope = 0, pose: Pose = stage.pose
  /** The narrowest picture that still sees a whole slab from the sand; a narrower one opens its angle instead of stepping back behind the boards. */
  const NARROW = 0.45, outside = (): number => camera.aspect < 1 ? 62 : 46
  const angleHere = (): number => camera.aspect >= NARROW ? outside() : (Math.atan((Math.tan((outside() * Math.PI) / 360) * NARROW) / camera.aspect) * 360) / Math.PI
  const open = (share: number): void => {
    const fov = outside() + (angleHere() - outside()) * share
    if (Math.abs(camera.fov - fov) > 0.001) { camera.fov = fov; camera.updateProjectionMatrix() }
  }
  const home = (to: THREE.Vector3): THREE.Vector3 => {
    const drift = still ? 0 : 1, right = pose.aside + (leaned.x * 0.55 + Math.sin(now * 0.31) * 0.12) * drift, up = (leaned.y * 0.16 + Math.sin(now * 0.23) * 0.04) * drift
    const cos = Math.cos(FRONT), sin = Math.sin(FRONT)
    return to.set(RING.x + cos * pose.away + sin * right, pose.eye + up, RING.z + sin * pose.away - cos * right)
  }
  const see = (elapsed: number): void => {
    leaned.lerp(lean, Math.min(1, elapsed * 3))
    slope = Math.tan((angleHere() * Math.PI) / 360)
    const { canvas } = renderer.getContext()
    pose = stage.layout(camera.aspect, (canvas as HTMLCanvasElement).height / renderer.getPixelRatio(), slope)
    const settled = foes.set(RING.x + Math.cos(FRONT) * 12 + Math.sin(FRONT) * pose.aside, pose.eye, RING.z + Math.sin(FRONT) * 12 - Math.cos(FRONT) * pose.aside)
    if (leaving >= 0) {
      const t = Math.min(1, leaving / OUT), e = t * t * (3 - 2 * t)
      open(1 - e)
      // Straight up out of the ring, then back to the gate.
      const a = (1 - e) ** 3, b = 3 * (1 - e) ** 2 * e, c = 3 * (1 - e) * e * e, d = e ** 3
      camera.position.set(last.x * a + last.x * b + (gate.x * 0.4 + RING.x * 0.6) * c + gate.x * d, last.y * a + (last.y + 34) * b + 66 * c + gate.y * d, last.z * a + last.z * b + (gate.z * 0.4 + RING.z * 0.6) * c + gate.z * d)
      camera.lookAt(look.lerpVectors(lastLook, first, smooth(0, 0.7, t)))
      return
    }
    home(eye)
    look.copy(settled)
    const t = Math.min(1, now / DOWN)
    open(still ? 1 : smooth(0.3, 1, t))
    if (still || t >= 1) { camera.position.copy(eye); camera.lookAt(look); return }
    // Off at once, long to settle.
    const e = 1 - (1 - t) ** 2.3 * (1 - 0.35 * t * (1 - t)), p = way.getPoint(Math.min(1, smooth(0, 0.35, t) * e)), angle = start + sweep * p.x
    camera.position.set(RING.x + Math.cos(angle) * p.y, p.z, RING.z + Math.sin(angle) * p.y)
    const into = smooth(0.72, 1, t)
    camera.position.lerp(eye, into)
    camera.lookAt(look.lerpVectors(first, settled, smooth(0.1, 0.9, t)))
    camera.rotateZ(Math.sin(Math.PI * smooth(0.05, 0.95, t)) * 0.13)
  }

  // --- The hand ---------------------------------------------------------------------------------------------------------------
  const ray = new THREE.Ray(), local = new THREE.Ray(), back = new THREE.Matrix4(), hit = new THREE.Vector3()
  const block = new THREE.Box3(new THREE.Vector3(-SLAB.w / 2, -SLAB.h / 2, -SLAB.t / 2), new THREE.Vector3(SLAB.w / 2, SLAB.h / 2, SLAB.t / 2))
  /** The client under a point of the picture. What the one in front has before it is also theirs. */
  const under = (right: number, up: number): number => {
    ray.origin.copy(camera.position)
    ray.direction.set(right, up, 0.5).unproject(camera).sub(camera.position).normalize()
    if (front >= 0 && stage.group.visible) {
      for (const mesh of stage.group.children.concat(stage.slate.children)) {
        const { geometry } = mesh as THREE.Mesh
        if (!mesh.visible || !geometry || mesh === stage.slate) continue
        geometry.boundingBox ?? geometry.computeBoundingBox()
        if (geometry.boundingBox && !geometry.boundingBox.isEmpty() && local.copy(ray).applyMatrix4(back.copy(mesh.matrixWorld).invert()).intersectBox(geometry.boundingBox, hit)) return front
      }
    }
    let found = -1, nearest = Infinity
    places.forEach(({ item, up: height }, k) => {
      if (item < 0 || height < 0.3) return
      slabs.getMatrixAt(k, matrix)
      if (!local.copy(ray).applyMatrix4(back.copy(matrix).invert()).intersectBox(block, hit)) return
      const away = hit.applyMatrix4(matrix).distanceTo(camera.position)
      if (away < nearest) { nearest = away; found = item }
    })
    return found
  }

  const go = (wanted: number): void => {
    if (n < 2 || leaving >= 0) return
    const from = around(Math.round(goal))
    let d = wrap(wanted - from)
    // Half way round both ways are the same length: the one that was asked for.
    if (Math.abs(d) * 2 === n) d = wanted > from ? Math.abs(d) : -Math.abs(d)
    held = false
    aim(Math.round(goal) + d)
  }
  const revolve = (elapsed: number): void => {
    if (held) { flung += (0 - flung) * Math.min(1, elapsed * 3); return }
    if (still) {
      // No turning: the picture goes, and comes back with the other one in front.
      const change = Math.abs(goal - at) > 0.001 || leaving >= 0
      dark = Math.min(1, Math.max(0, dark + elapsed * (change ? 6 : -4)))
      if (dark >= 1 && leaving < 0) at = goal
      return
    }
    for (let k = 0; k < 2; k += 1) {
      const dt = elapsed / 2
      speed += ((goal - at) * 46 - speed * 12.6) * dt
      at += speed * dt
    }
    if (Math.abs(goal - at) < 0.0004 && Math.abs(speed) < 0.002) { at = goal; speed = 0 }
  }

  host.onShow(0)
  const venue: Venue = {
    indoors: null,
    step(elapsed) {
      if (!group.visible) { group.visible = true; if (bull) bull.material = house }
      now += elapsed
      light.uNow.value = now
      if (leaving >= 0) leaving += elapsed
      revolve(elapsed)
      see(elapsed)
      stand(elapsed)
      shine()
      // The one in front speaks once it has all but stopped.
      const close = Math.abs(wrap(index - at)) < 0.24 && leaving < 0 && !held, ready = still || now > turnOf(0) + RISE * 0.6
      if (close && ready && front !== index && stage.gone) { front = index; stage.set(items[front]!, logos[front]!.foot) }
      stage.step(elapsed, close && ready && front === index, front < 0 ? 0 : wrap(front - at) * gap, still, pointed >= 0 && pointed === front)
      if (still) {
        ;(curtain.material as THREE.ShaderMaterial).uniforms.uDark!.value = dark
        curtain.visible = dark > 0.002
      }
      if (leaving >= (still ? 0.3 : OUT)) {
        camera.position.copy(gate)
        camera.lookAt(first)
        open(0)
        left = true
      }
    },
    go,
    turn(right) {
      if (n < 2 || leaving >= 0) return
      // On an upright picture a slab is most of it, and goes as far as the finger does.
      const by = (-right * 1.25) / gap / Math.min(1, camera.aspect)
      if (!held) { held = true; flung = 0; grabbed = Math.round(goal) }
      at += by
      flung = flung * 0.6 + by * 0.4 * 60
      speed = 0
      goal = at
      if (still) aim(Math.round(at))
    },
    release() {
      if (!held) return
      held = false
      speed = Math.max(-9, Math.min(9, flung))
      aim(thrown(grabbed, at, flung, camera.aspect < 1))
      flung = 0
    },
    press(right, up) {
      const item = under(right, up)
      if (item < 0) return
      if (item !== index) go(item)
    },
    over(right, up) {
      lean.set(right, up)
      pointed = under(right, up)
      return pointed >= 0 && pointed !== index
    },
    leave() {
      if (leaving >= 0) return
      last.copy(camera.position)
      camera.getWorldDirection(lastLook).multiplyScalar(20).add(last)
      leaving = 0
      pointed = -1
    },
    get left() { return left },
    dispose() {
      if (bull && daylight) bull.material = daylight
      renderer.toneMappingExposure = daily
      open(0)
      scene.remove(group)
      stage.dispose()
      for (const board of plates) board.texture.dispose()
      for (const place of places) for (const plate of place.plates) (plate.material as THREE.Material).dispose()
      for (const one of [sand, slabs, curtain, ...lamps, ...drift] as THREE.Mesh[]) { one.geometry.dispose(); (one.material as THREE.Material).dispose() }
      for (const one of [sheet, house, slabs]) one.dispose()
    },
  }
  return venue
}
