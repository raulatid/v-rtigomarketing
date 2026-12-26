/**
 * The stage: a black box with its rig, its velvet curtain and boards lacquered
 * like a piano, and on them one act per service: a single object, larger than
 * anybody, and the figure of a client in letters that stand. An act is changed
 * as in any theatre: the light goes, what is there leaves by its own machine
 * and the light comes back on the next.
 */
import * as THREE from 'three'
import { programsOf } from '../shaders'
import type { Type } from './board'
import { answer } from './theatreActAnswer'
import { type Builder, type City, createKit, ease, type Lamp, type Look, type Plan, type Prop } from './theatreActKit'
import { page } from './theatreActPage'
import { plain } from './theatreActPlain'
import { results } from './theatreActResults'
import { CLOTH_FRAGMENT, CLOTH_VERTEX, DUST_FRAGMENT, DUST_VERTEX, LACQUER_FRAGMENT, LACQUER_VERTEX, RAY_FRAGMENT, RAY_VERTEX, RIG } from './theatreActShader'
import { type Act, type SetName, readCue } from './theatreCue'
import { buildFigure, type Figure, STEP } from './theatreFigure'
import { ARCH, OPENING, PELMET } from './theatreHall'
import { CURTAIN_FRAGMENT, CURTAIN_VERTEX, FLOOR } from './theatreShader'

const SETS: Readonly<Record<SetName, Builder>> = { answer, results, page, plain }
/** Seconds that an act takes to leave and to come in: together, and with the dark between them, `CHANGE`. */
const OUT = 0.36, IN = 0.72
/** The back of the stage, and the plane on which the hand is followed. */
const BACK = -42.8
export const MARK = -36
/** What is seen in the boards has its own layer: the boards themselves are not in it. */
const SEEN = 1
/** And another, for each piece while the card meets it. */
const FIRST = 7
export const PLANS: { wide: Plan; tall: Plan } = { wide: { upright: false, x: 2.95, size: 1 }, tall: { upright: true, x: 0, size: 0.93 } }

export interface StageUniforms { uEye: { value: THREE.Vector3 }; uHouse: { value: number }; uStage: { value: THREE.Vector3 }; uTime: { value: number }; uRelief: { value: THREE.Texture }; uNoise: { value: THREE.Texture } }
interface Options { items: readonly Act[]; type: Type; renderer: THREE.WebGLRenderer; uniforms: StageUniforms; small: boolean; still: boolean; plan: Plan; city: City }
interface Player { index: number; prop: Prop | null; /** How far back its object stands. */ deep: number; figures: Figure[]; /** 0 out of sight, 1 in its place. */ place: number; since: number; ready: boolean }

export function buildStage({ items, type, renderer, uniforms, small, still, plan, city }: Options) {
  const group = new THREE.Group(), count = items.length, kit = createKit(renderer, uniforms.uNoise, type, city), { air, own, keep } = kit
  const rise = { value: 0 }, sway = { value: 0 }, foot = { value: new THREE.Vector3() }
  const put = (mesh: THREE.Object3D): void => { mesh.frustumCulled = false; group.add(mesh) }
  const FIGURE = plan.upright ? { x: 0, z: -32.3, centred: true, wide: 5.6 } : { x: -5.3, z: -32.9, centred: false, wide: 6.5 }

  // --- The boards, and what is seen in them ---------------------------------------------------------------
  const mirror = keep(new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true })), below = new THREE.PerspectiveCamera(), uMirror = { value: new THREE.Matrix4() }
  below.layers.set(SEEN)
  // A shader is written anew for whatever keeps its colours another way than the screen. This one says that it keeps them the same, so what is drawn in it is drawn with those of the stage; and each of them (`BOTH`) leaves its light as it is.
  Object.assign(mirror, { isXRRenderTarget: true })
  mirror.texture.colorSpace = renderer.outputColorSpace
  {
    const floor = keep(new THREE.BufferGeometry()), at: number[] = [], index: number[] = [], n = 32
    // They reach the bowed lip of the apron.
    for (let i = 0; i <= n; i += 1) { const t = (i / n) * 2 - 1, x = t * 6.64; at.push(x, FLOOR, -31.25 - 1.3 * t * t, x * 1.95, FLOOR, -43) }
    for (let i = 0; i < n; i += 1) index.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3)
    floor.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)).setIndex(index)
    put(new THREE.Mesh(floor, own(LACQUER_VERTEX, LACQUER_FRAGMENT, { uReflection: { value: mirror.texture }, uMirror, uHouse: uniforms.uHouse }, { side: THREE.DoubleSide })))
  }
  const back = new THREE.Mesh(keep(new THREE.PlaneGeometry(30, 14).translate(0, FLOOR + 7, BACK)), own(CLOTH_VERTEX, CLOTH_FRAGMENT, {}))
  put(back)
  const dull = kit.solid({ colour: 0x070608, rough: 1 }), iron = kit.solid({ colour: 0x1a1b1e, rough: 0.42, metal: 0.6 })
  // Black legs and borders, with their fullness.
  put(kit.carve(dull, (form) => {
    const drape = (x0: number, x1: number, y0: number, y1: number, z: number): void => {
      const n = Math.round(Math.abs(x1 - x0) * 14), from = form.corners
      for (const y of [y0, y1]) for (let i = 0; i <= n; i += 1) { const x = x0 + ((x1 - x0) * i) / n, a = x * 11 + 1.4 * Math.sin(x * 2.3), slope = -0.77 * Math.cos(a), l = Math.hypot(slope, 1); form.vertex(x, y, z + 0.07 * Math.sin(a), slope / l, 0, 1 / l, x, y) }
      for (let i = 0; i < n; i += 1) { const k = from + i; form.face(k, k + 1, k + n + 2); form.face(k, k + n + 2, k + n + 1) }
    }
    for (const [x, z] of [[OPENING + 0.12, ARCH - 0.95], [7.05, -37.2], [8.3, -41.2]] as const) { drape(x, 13, FLOOR, 12, z); drape(-13, -x, FLOOR, 12, z) }
    for (const [y, z] of [[PELMET + 0.3, ARCH - 0.98], [9.75, -37.3]] as const) drape(-9, 9, y, 14, z)
  }))

  // What the figures stand on goes down with the last of them.
  const step = kit.carve(kit.solid({ colour: 0x08080a, rough: 0.34 }), (form) => form.box(plan.upright ? -3.1 : -5.62, plan.upright ? 3.1 : 1.32, 0, STEP, FIGURE.z - 0.3, FIGURE.z + 0.72, 0.03))
  step.position.y = FLOOR - 1
  put(step)

  // --- The rig: a truss across the back, and four heads that turn ---------------------------------------------
  put(kit.carve(iron, (form) => {
    const bar = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, r: number): void => {
      const a = new THREE.Vector3(x0, y0, z0), b = new THREE.Vector3(x1, y1, z1), d = b.clone().sub(a), l = d.length()
      form.add(new THREE.CylinderGeometry(r, r, l, 8, 1), new THREE.Matrix4().compose(a.add(b).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), new THREE.Vector3(1, 1, 1)))
    }
    for (const y of [9.55, 9.95]) for (const z of [-39.8, -39.4]) bar(-8, y, z, 8, y, z, 0.028)
    for (let i = 0; i < 40; i += 1) { const x = -8 + i * 0.4, up = i % 2 ? 9.95 : 9.55; bar(x, up, -39.4, x + 0.4, i % 2 ? 9.55 : 9.95, -39.4, 0.013) }
  }))
  const heads = Array.from({ length: 4 }, () => {
    const head = new THREE.Group(), glass = kit.solid({ colour: 0xffffff, rough: 0.1, glow: 1 })
    head.add(kit.carve(iron, (form) => {
      form.add(new THREE.LatheGeometry([[0.001, 0.34], [0.15, 0.33], [0.2, 0.22], [0.21, 0], [0.19, -0.2], [0.165, -0.26], [0.15, -0.26], [0.14, -0.2]].map(([r, y]) => new THREE.Vector2(r, y)), 24))
    }), kit.carve(glass, (form) => form.add(new THREE.CylinderGeometry(0.142, 0.142, 0.02, 24), new THREE.Matrix4().makeTranslation(0, -0.215, 0))))
    put(head)
    return { head, shine: glass.uniforms.uColour!.value as THREE.Vector3 }
  })

  // --- What hangs in the air ------------------------------------------------------------------------------------
  {
    const rays = keep(new THREE.BufferGeometry()), at: number[] = [], index: number[] = [], n = 6
    for (let i = 1; i < RIG; i += 1) for (let k = 0; k <= n; k += 1) {
      const from = at.length / 3
      at.push(i, -1, k / n, i, 1, k / n)
      if (k < n) index.push(from, from + 1, from + 2, from + 2, from + 1, from + 3)
    }
    rays.setAttribute('aRay', new THREE.Float32BufferAttribute(at, 3)).setAttribute('position', new THREE.Float32BufferAttribute(at, 3)).setIndex(index)
    const light: THREE.ShaderMaterialParameters = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }
    const beams = new THREE.Mesh(rays, own(RAY_VERTEX, RAY_FRAGMENT, {}, { ...light, side: THREE.DoubleSide }))
    beams.renderOrder = 5
    put(beams)
    const motes = keep(new THREE.BufferGeometry()), many = small ? 140 : 320, dust = Float32Array.from({ length: many * 4 }, () => Math.random())
    motes.setAttribute('aMote', new THREE.BufferAttribute(dust, 4)).setAttribute('position', new THREE.BufferAttribute(new Float32Array(many * 3), 3))
    const points = new THREE.Points(motes, own(DUST_VERTEX, DUST_FRAGMENT, {}, light))
    points.renderOrder = 6
    put(points)
    group.userData.air = [beams, points]
  }
  const velvet = keep(new THREE.PlaneGeometry(12.6, 8.4, small ? 120 : 210, 10).translate(0, FLOOR + 4.18, 0))
  const curtain = new THREE.Mesh(velvet, keep(new THREE.ShaderMaterial({ uniforms: { ...uniforms, uRise: rise, uSway: sway, uFoot: foot, uBelow: air.uBelow }, vertexShader: CURTAIN_VERTEX, fragmentShader: CURTAIN_FRAGMENT, side: THREE.DoubleSide })))
  put(curtain)
  group.traverse((one) => { if (one !== group.children[0] && !(one as THREE.Points).isPoints) one.layers.enable(SEEN) })

  // --- The acts: all of them built before the curtain, a piece at a time ------------------------------------
  const players = new Map<number, Player>()
  async function build(index: number, breathe: () => Promise<void>): Promise<void> {
    const act = items[index]!, player: Player = { index, prop: null, deep: 0, figures: [], place: 0, since: 0, ready: false }
    players.set(index, player)
    // Without its picture the act would be nothing: the sober one takes its place.
    const prop = await SETS[act.set](kit, act, plan, breathe).catch((error: unknown) => { console.error('[romea] the set did not come', error); return plain(kit, act, plan, breathe) })
    const add = (one: THREE.Object3D): void => { one.traverse((part) => { if (!part.userData.alone) part.layers.enable(SEEN) }); group.add(one) }
    prop.enter(0)
    prop.step({ seconds: 0, elapsed: 1, since: 0, hand: { x: 0, y: 0, on: 0 } })
    prop.group.visible = false
    add(prop.group)
    player.prop = prop
    player.deep = prop.group.position.z
    for (const win of act.wins) {
      const figure = buildFigure(kit, win, FIGURE)
      await figure.carve(breathe)
      add(figure.group)
      player.figures.push(figure)
    }
    player.ready = true
  }

  // --- The light -------------------------------------------------------------------------------------------------
  const DARK: Look = { top: [0, 0, 0], left: [0, 0, 0], right: [0, 0, 0], hall: [0, 0, 0], key: [0, 0, 0], aim: [plan.x, 4, MARK], behind: [0, 1, 2, 3].map((i): Lamp => ({ at: [plan.x + (i - 1.5) * 2.4, 9.2, -39.6], to: [plan.x, FLOOR, -34], colour: [0, 0, 0], open: 5, ray: 0 })) as unknown as Look['behind'], wash: [0, 0, 0], washAt: [plan.x, 4.5, 5, 5], house: [0, 0, 0] }
  let look = DARK
  const lerp3 = (to: THREE.Vector3, from: readonly [number, number, number], by: number, k: number): void => { to.x += (from[0] * by - to.x) * k; to.y += (from[1] * by - to.y) * k; to.z += (from[2] * by - to.z) * k }
  const hand = { x: 0, y: 0, on: 0, wanted: 0 }, aims = Array.from({ length: RIG }, () => new THREE.Vector3(plan.x, 3, MARK)), at = new THREE.Vector3()
  const setCone = (i: number, degrees: number, soft: number): void => { air.uLampCone.value[i]!.set(Math.cos(((degrees * (1 - soft)) * Math.PI) / 180), Math.cos((degrees * Math.PI) / 180)) }
  let current = 0, dim = 1, clock = 0

  const lighting = (elapsed: number, power: number, now: Player): void => {
    const k = Math.min(1, elapsed * 9), { air: u } = kit
    lerp3(u.uTop.value, look.top, power, k)
    lerp3(u.uLeft.value, look.left, power, k)
    lerp3(u.uRight.value, look.right, power, k)
    lerp3(u.uHall.value, look.hall, 0.3 + 0.7 * power, k)
    lerp3(u.uWash.value, look.wash, power, k)
    u.uWashAt.value.lerp(new THREE.Vector4(...look.washAt), k)
    // The key, from over the stalls.
    u.uLampAt.value[0]!.set(-2.6, 12.6, -21)
    lerp3(u.uLampColour.value[0]!, look.key, power, k)
    aims[0]!.lerp(at.set(...look.aim), k)
    setCone(0, 17, 0.45)
    // The one in the gallery goes along the letters as they come up; then it is the hand's.
    const letters = now.figures.map((figure) => figure.passing).find((x) => x !== null) ?? null, over = hand.on * (0.25 + 0.75 * ease((hand.x + 0.6) / 1.6))
    u.uLampAt.value[1]!.set(1.2, 13, -15)
    if (letters !== null) aims[1]!.set(letters, FLOOR + STEP + 0.7, FIGURE.z)
    else if (hand.on > 0.02) aims[1]!.lerp(at.set(hand.x, hand.y + FLOOR, MARK), Math.min(1, elapsed * 7))
    lerp3(u.uLampColour.value[1]!, [1.5, 1.42, 1.28], this_.lights * (letters !== null ? 0.8 : over * 0.75), Math.min(1, elapsed * 12))
    setCone(1, letters !== null ? 4.2 : 5.4, 0.4)
    u.uRayShape.value[1]!.set(0.12, Math.tan((4.6 * Math.PI) / 180), 26, 0.0022)
    look.behind.forEach((lamp, j) => {
      const i = j + 2, pull = (lamp.follows ?? 0) * hand.on, drift = still ? 0 : 0.35 * Math.sin(clock * (0.21 + j * 0.043) + j * 1.7)
      u.uLampAt.value[i]!.lerp(at.set(...lamp.at), k)
      aims[i]!.lerp(at.set(lamp.to[0] + drift + (hand.x - lamp.to[0]) * 0.42 * pull, lamp.to[1], lamp.to[2] + drift * 0.5), Math.min(1, elapsed * 5))
      lerp3(u.uLampColour.value[i]!, lamp.colour, power, k)
      setCone(i, lamp.open, 0.35)
      u.uRayShape.value[i]!.set(0.14, Math.tan((lamp.open * Math.PI) / 180), 15, lamp.ray * 10)
    })
    for (let i = 0; i < RIG; i += 1) u.uLampTo.value[i]!.copy(aims[i]!).sub(u.uLampAt.value[i]!).normalize()
    heads.forEach(({ head, shine }, j) => {
      const to = u.uLampTo.value[j + 2]!, colour = u.uLampColour.value[j + 2]!
      head.position.copy(u.uLampAt.value[j + 2]!)
      head.quaternion.setFromUnitVectors(at.set(0, -1, 0), to)
      shine.copy(colour).multiplyScalar(6)
    })
  }

  const this_ = {
    group, mirror, curtain: rise, sway,
    /** What the card has to be given before the curtain goes up. */
    prints: kit.prints,
    /** 0 dark, 1 lit: the whole of the stage, as the show wants it. */
    lights: 0,
    get index(): number { return current },
    /** Puts an act on the boards. Nothing is made for it: it was waiting. */
    show(index: number): void { current = index },
    /** Every act, and one of them in its place, before anybody looks. */
    async prepare(index: number, breathe: () => Promise<void>): Promise<void> {
      current = index
      for (let i = 0; i < count; i += 1) await build((index + i) % count, breathe)
      const now = players.get(index)!
      now.place = 1
      look = now.prop!.look
      now.prop!.enter(1)
      now.prop!.group.visible = true
      this_.step(1, 0)
      now.since = 0
    },
    /** Where the hand is over the stage, in its own metres from the boards; null when it is not. */
    point(where: { x: number; y: number } | null): void { hand.wanted = where ? 1 : 0; if (where) { hand.x = where.x; hand.y = where.y } },
    /** A press on the object: it plays its part again. */
    poke(): void { const now = players.get(current); if (now && now.place === 1) now.since = 0 },
    step(elapsed: number, seconds: number): void {
      clock += elapsed
      const now = players.get(current)!, busy = [...players.values()].some((one) => one !== now && one.place > (still ? 0 : 0.12)), { win } = readCue()
      hand.on += (hand.wanted - hand.on) * Math.min(1, elapsed * 6)
      for (const one of players.values()) {
        const { prop } = one
        if (!prop) continue
        const mine = one === now
        // Its neighbours' machines stop before its own starts. With less motion they change places in the dark.
        if (mine) { if (one.ready && !busy && (!still || dim < 0.05 || one.place > 0)) one.place = still ? 1 : Math.min(1, one.place + elapsed / IN) }
        else if (!still || dim < 0.05) one.place = still ? 0 : Math.max(0, one.place - elapsed / OUT)
        if (one.ready) prop.group.visible = one.place > 0
        if (mine && one.place > 0 && look !== prop.look) look = prop.look
        const staged = mine && one.place > 0.6 && rise.value > 0.55
        if (one.place > 0) {
          if (mine && one.place === 1 && rise.value > 0.55) one.since += still ? 99 : elapsed
          else if (!mine) one.since = 0
          // The widest of them turns a corner past where the curtain falls: as that comes down, they stand back from it.
          prop.group.position.z = one.deep - 0.55 * (1 - ease((rise.value - 0.15) / 0.25))
          prop.enter(one.place)
          prop.step({ seconds: clock, elapsed, since: one.since, hand: { x: Math.max(-1.6, Math.min(1.6, (hand.x - plan.x) / 2.4)), y: Math.max(-1, Math.min(1, (hand.y - 3) / 3)), on: mine ? hand.on : 0 } })
        }
        if (one.ready) one.figures.forEach((figure, i) => {
          figure.group.position.y = step.position.y + STEP // what they stand on takes them down with it
          const others = one.figures.some((other) => other !== figure && other.up > 0.15)
          figure.step(elapsed, staged && i === win % one.figures.length && !(others && figure.up === 0), still)
        })
      }
      const up = !now.ready || now.figures.length ? FLOOR : FLOOR - STEP - 0.05
      step.position.y = still ? up : step.position.y + (up - step.position.y) * Math.min(1, elapsed * 8)
      // It reaches farther out than the curtain falls: while that is down, it waits under the boards.
      step.position.y = Math.min(step.position.y, FLOOR - (STEP + 0.05) * (1 - ease((rise.value - 0.12) / 0.33)))
      step.visible = step.position.y > FLOOR - STEP
      const lit = now.place > 0 && !busy ? ease(now.place * 1.15 - 0.1) : 0, wanted = still ? (now.place === 1 && !busy ? 1 : 0) : Math.max(0.035, lit)
      dim += (wanted - dim) * Math.min(1, elapsed * (still ? 9 : wanted < dim ? 22 : 13))
      const power = this_.lights * dim
      lighting(elapsed, power, now)

      // What shines on the stage reaches no further than the curtain: as it comes down it shuts that light in.
      const pane = now.place > 0 ? now.prop?.pane : undefined
      if (pane) { air.uPaneAt.value.copy(pane.at); air.uPaneTo.value.copy(pane.to); air.uPaneHalf.value.copy(pane.half); air.uPaneColour.value.copy(pane.colour).multiplyScalar(this_.lights * ease(rise.value / 0.32)) } else air.uPaneColour.value.setScalar(0)
      air.uTime.value = still ? 0 : seconds
      air.uHeight.value = renderer.domElement.height
      const glow = air.uPaneColour.value
      uniforms.uStage.value.set(look.house[0], look.house[1], look.house[2]).multiplyScalar(0.16 * power).add(at.copy(glow).multiplyScalar(0.05)).multiplyScalar(0.3 + 0.7 * rise.value)
      foot.value.set(1.25, 0.62, 0.3).multiplyScalar(0.25 + 1.1 * this_.lights * (1 - rise.value))
      curtain.visible = rise.value < 0.995
    },
    /** The stage as its own boards see it. Before the picture, with the camera already in its place. */
    reflect(camera: THREE.PerspectiveCamera, scene: THREE.Scene): void {
      const width = Math.min(1024, renderer.domElement.width >> 1), height = Math.max(4, Math.round((width * renderer.domElement.height) / renderer.domElement.width))
      if (mirror.width !== width || mirror.height !== height) mirror.setSize(width, height)
      const flip = (v: THREE.Vector3): THREE.Vector3 => v.setY(2 * FLOOR - v.y)
      below.projectionMatrix.copy(camera.projectionMatrix)
      below.projectionMatrixInverse.copy(camera.projectionMatrixInverse)
      flip(below.position.setFromMatrixPosition(camera.matrixWorld))
      below.lookAt(flip(at.set(0, 0, -1).applyMatrix4(camera.matrixWorld)))
      below.updateMatrixWorld()
      uMirror.value.multiplyMatrices(below.projectionMatrix, below.matrixWorldInverse)
      const before = renderer.getRenderTarget(), ground = scene.background
      scene.background = null
      air.uBelow.value = 1
      renderer.setRenderTarget(mirror)
      renderer.clear()
      renderer.render(scene, below)
      air.uBelow.value = 0
      renderer.setRenderTarget(before)
      scene.background = ground
    },
    /** Every act seen once in the boards, before anybody comes: the first time is the slow one. */
    async rehearse(camera: THREE.PerspectiveCamera, scene: THREE.Scene, rest: () => Promise<void>): Promise<void> {
      // One shader in each picture, and then whole: all of an act's together stood the camera still.
      const met = new Set<unknown>(), alone: THREE.Mesh[] = []
      group.traverse((one) => {
        const mesh = one as THREE.Mesh
        if (!mesh.material || !mesh.layers.isEnabled(SEEN) || programsOf(renderer, mesh).every((program) => met.has(program))) return
        for (const program of programsOf(renderer, mesh)) met.add(program)
        alone.push(mesh)
      })
      try {
        for (const mesh of alone) {
          const above: THREE.Object3D[] = []
          for (let one: THREE.Object3D | null = mesh; one; one = one.parent) if (!one.visible) { one.visible = true; above.push(one) }
          mesh.layers.enable(FIRST)
          below.layers.set(FIRST)
          this_.reflect(camera, scene)
          mesh.layers.disable(FIRST)
          for (const one of above) one.visible = false
          await rest()
        }
      } finally { below.layers.set(SEEN) }
      for (const { prop, figures } of players.values()) {
        const all = [prop!.group, ...figures.map(({ group: letters }) => letters)], shown = all.map(({ visible }) => visible)
        for (const one of all) one.visible = true
        this_.reflect(camera, scene)
        all.forEach((one, i) => { one.visible = shown[i]! })
        await rest()
      }
    },
    /** One of each of what a later act may bring, for its shaders to be ready. */
    trial(): THREE.Object3D {
      const samples = new THREE.Group(), one = keep(new THREE.BufferGeometry())
      for (const material of [kit.solid({ colour: 0, rough: 1 }, undefined, { brushed: true }), kit.solid({ colour: 0, rough: 1 }, undefined, { uRise: { value: new THREE.Vector2() }, uSweep: { value: new THREE.Vector4() } })]) samples.add(new THREE.Mesh(one, material))
      return samples
    },
    dispose(): void { for (const { prop } of players.values()) prop?.dispose(); kit.dispose() },
  }
  return this_
}
export type Stage = ReturnType<typeof buildStage>
