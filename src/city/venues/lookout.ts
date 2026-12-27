/**
 * A lookout: something far from the streets worth seeing from right before it, and nothing else to do there. What is common to all of them is
 * here: the flight over the vega, in the city for as long as the thing is far and in a scene of its own from there on, the one melting into the
 * other in full flight (`lookoutVeil.ts`); the same sky and the same horizon as the city's, seen from the other side, with Murcia lit in it; the hand that walks round
 * the thing and gets closer (`vantage.ts`); and the way back, which is the flight in reverse, without turning one's back on it.
 *
 * From the city these things are drawn larger than they are, or nobody would see them. Whoever flies to one does not notice: at so many times
 * the size, they are seen from so many times as far, and at the change every point is in the same place of the picture.
 */
import * as THREE from 'three'
import { coast } from '../coast'
import { buildSky } from '../scenery'
import { writeShaders } from '../shaders'
import { facesSierra } from '../sierra'
import { buildFlurry, buildGust, buildTown, type Flare } from './lookoutAir'
import { layDown, type Print } from './formPack'
import { DRIFT } from './horizonDoor'
import { Veil } from './lookoutVeil'
import { type Sight, type Spot, swoop, Vantage, type View, whenAt } from './vantage'
import type { Venue, VenueHost } from './venue'

/** What each place brings, in the city's metres. */
export interface Stage {
  /** All there is but the sky, the horizon and the snow. */
  object: THREE.Object3D
  /** The large ones it wears: on the card before what wears them, a strip to each picture. */
  pictures: readonly Print[]
  view: View
  /** The one that is seen from the city: where its foot is, and how many times its size it has there. */
  afar: { foot: Spot; scale: number }
  /** Metres from what one looks at, of the real ones, at which this takes over from that one. */
  change: number
  /** What the horizon has there too, by name, and is not wanted twice. */
  instead: readonly string[]
  /** The floodlights that the snow crosses, and their colour. */
  flares: readonly Flare[]
  tint: readonly [number, number, number]
  /** For whoever does not see it. */
  says: string
  update?(seconds: number, elapsed: number, eye: THREE.Vector3): void
  dispose(): void
}

/** Seconds of flight, there and back; and, for whoever wanted no flight, what the snow takes to come and to go. */
const LEG = 4.4, BACK = 3, CUT = 0.28
/** Of the way back, where the city takes it over: still on the move, or it would stop at the gate to set off again. */
const HANDS = 0.96
/** And metres a second that it is given at the most, if the picture before that one was long ago. */
const MOST = 240
/** Seconds that the last picture of where one was takes to melt; and those before the change in which each one is kept, that are four of them on a slow telephone. */
const MELTS = 0.6, KEEPS = 0.13
/** How much of the snow goes by, and for how long before and after. */
const RUSH = { much: 0.24, long: 0.8 } as const

/** From the city's metres to the thing's own, where it has its size, and back. */
export const toOwn = ({ foot, scale }: Stage['afar'], p: Spot): Spot => ({ x: foot.x + (p.x - foot.x) / scale, y: foot.y + (p.y - foot.y) / scale, z: foot.z + (p.z - foot.z) / scale })
export const toCity = ({ foot, scale }: Stage['afar'], p: Spot): Spot => ({ x: foot.x + (p.x - foot.x) * scale, y: foot.y + (p.y - foot.y) * scale, z: foot.z + (p.z - foot.z) * scale })

const smooth = (t: number): number => { const s = Math.max(0, Math.min(1, t)); return s * s * (3 - 2 * s) }

/**
 * What of the city's own horizon is wanted here too: the same pieces, that the card has already. A copy forgets what its piece does each time it is drawn,
 * and that is where the ranges leave out what is not ahead: without it, they stayed as the city last saw them, and whoever turned round had none.
 */
function backdrop(city: THREE.Scene, instead: readonly string[]): THREE.Object3D[] {
  const horizon = [...(city.getObjectByName('horizon')?.children ?? [])], sierra = city.getObjectByName('sierra')
  if (sierra) horizon.push(sierra)
  return horizon.filter(({ name }) => !instead.includes(name)).map((one) => Object.assign(one.clone(), { visible: true, onBeforeRender: one.onBeforeRender, onAfterRender: one.onAfterRender }))
}

export async function openLookout(host: VenueHost<never>, make: () => Promise<Stage>): Promise<Venue> {
  const { scene: city, camera, renderer, materials, shared, still, small, rest } = host, stage = await make()
  await rest()
  const scene = new THREE.Scene(), gust = buildGust(shared, still), veil = new Veil(), flurry = buildFlurry(shared, stage.flares, stage.tint, small), town = buildTown(host.data, materials, small), around = backdrop(city, stage.instead), sierra = around.find(({ name }) => name === 'sierra')
  scene.name = 'lookout'
  flurry.visible = shared.uSnow.value > 0
  scene.add(buildSky(materials), ...around, town, stage.object, flurry)
  await rest()
  gust.visible = veil.mesh.visible = true
  scene.add(gust, veil.mesh)
  // Meanwhile, and not after: whoever comes straight here is already on the way.
  const laid = layDown(stage.pictures, host)
  laid.catch(() => {})
  await writeShaders({ renderer, camera, rest, together: host.together }, scene, scene)
  try {
    await laid
    await host.warm(scene)
  } catch (error) { stage.dispose(); throw error }
  gust.visible = veil.mesh.visible = false

  const vantage = new Vantage(stage.view, still), inverse = materials.sky.uniforms.uInverse!.value as THREE.Matrix4, strike = materials.sky.uniforms.uStrike?.value as THREE.Vector4 | undefined
  type Phase = 'gate' | 'coming' | 'here' | 'going'
  let phase: Phase = 'gate', clock = 0, inside = false, left = false, told = false
  let gate: Sight = { eye: { x: 0, y: 0, z: 0 }, at: { x: 0, y: 0, z: 0 } }, last = gate, seen = gate, turned = gate, keeps = false
  const onward = new THREE.Vector3(), before = new THREE.Vector3(), pace = new THREE.Vector3()

  const look = ({ eye, at }: Sight): void => { camera.position.set(eye.x, eye.y, eye.z); camera.lookAt(at.x, at.y, at.z) }
  /** In its own scene, or before the one that is seen from the city. */
  const place = (own: boolean, sight: Sight): void => {
    if (own !== inside) { inside = own; (own ? scene : city).add(gust, veil.mesh) }
    look(own ? sight : { eye: toCity(stage.afar, sight.eye), at: toCity(stage.afar, sight.at) })
  }
  const blow = (much: number): void => {
    gust.visible = much > 0.001
    gust.material.uniforms.uGust!.value = much
  }
  const reach = ({ eye, at }: Sight): number => Math.hypot(eye.x - at.x, eye.y - at.y, eye.z - at.z)
  const landed = (): void => { blow(0); keeps = false; veil.drop() }
  /** One way or the other. Answers whether it is over. */
  const fly = (elapsed: number, to: Sight, length: number, back: boolean): boolean => {
    clock += elapsed
    if (still) {
      place(clock >= CUT !== back, clock >= CUT !== back ? to : gate)
      blow(smooth(1 - Math.abs(clock - CUT) / CUT))
      return clock >= CUT * 2
    }
    // It goes on at the pace it came with while the flight gathers its own.
    const more = back ? 0 : coast(DRIFT / stage.afar.scale, clock), from = { eye: { x: gate.eye.x + onward.x * more, y: gate.eye.y + onward.y * more, z: gate.eye.z + onward.z * more }, at: gate.at }
    const change = whenAt(from, to, stage.change), t = Math.min(1, clock / length), gone = back ? 1 - t : t, since = clock - (back ? 1 - change : change) * length
    seen = swoop(from, to, gone)
    place(gone >= change, seen)
    keeps = since < 0 && since > -KEEPS
    if (since >= 0) veil.show(1 - smooth(since / MELTS), reach(seen))
    if (since > MELTS) veil.drop()
    blow(RUSH.much * smooth(1 - Math.abs(since) / RUSH.long))
    if (!back) turned = from
    return clock >= length * (back ? HANDS : 1)
  }

  return {
    get indoors() { return inside ? scene : null },
    get boarding() { return phase === 'coming' || phase === 'going' },
    step(elapsed, seconds) {
      if (left) return
      if (phase === 'gate') {
        const { x, y, z } = camera.position
        phase = 'coming'
        clock = 0
        // It goes on looking where it was looking: what one comes to is there, but not to the pixel.
        const eye = toOwn(stage.afar, { x, y, z }), far = reach({ eye, at: vantage.sight(camera.aspect).at })
        camera.getWorldDirection(onward)
        gate = turned = { eye, at: { x: eye.x + onward.x * far, y: eye.y + onward.y * far, z: eye.z + onward.z * far } }
      }
      if (phase === 'coming' || phase === 'here') { vantage.step(elapsed); last = vantage.sight(camera.aspect) }
      if (phase === 'coming') { if (fly(elapsed, last, LEG, false)) { phase = 'here'; landed() } }
      else if (phase === 'going') {
        const outside = !inside
        before.copy(camera.position)
        if (fly(elapsed, last, BACK, true)) {
          if (outside && !still && elapsed > 0) pace.subVectors(camera.position, before).divideScalar(elapsed).clampLength(0, MOST)
          left = true
          landed()
        }
      }
      else place(true, last)
      if (!told && phase === 'here') { told = true; host.onSay?.(stage.says) }
      if (!inside) return
      camera.updateMatrixWorld()
      // The city does this for its sky, and there is no city now; and no lightning is left lit from it.
      inverse.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).invert()
      if (sierra) sierra.visible = facesSierra(camera)
      if (strike) strike.z = 0
      stage.update?.(seconds, elapsed, camera.position)
    },
    go() { /* There is only one thing to see. */ },
    turn(right, down) { vantage.turn(right, down) },
    release() { vantage.release() },
    zoom(times) { vantage.zoom(times) },
    press() { if (phase === 'here') vantage.nearer() },
    over: () => false,
    key: (name) => vantage.key(name),
    leave() {
      if (phase === 'going') return
      // Whoever turns back halfway goes back from there.
      const whole = still ? CUT * 2 : LEG, done = phase === 'coming' ? Math.min(1, clock / whole) : phase === 'here' ? 1 : 0
      phase = 'going'
      keeps = false
      veil.drop()
      gate = turned
      clock = (1 - done) * (still ? whole : BACK)
      if (!done) left = true
    },
    drawn() { if (keeps) veil.take(renderer, reach(seen)) },
    get left() { return left },
    pace,
    dispose() {
      gust.removeFromParent()
      veil.dispose()
      for (const one of [gust, ...flurry.children, ...town.children] as THREE.Mesh[]) { one.geometry.dispose(); (one.material as THREE.Material).dispose() }
      stage.dispose()
    },
  }
}
