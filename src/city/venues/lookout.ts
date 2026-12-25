/**
 * A lookout: something far from the streets worth seeing from right before it, and nothing else to do there. What is common to all of them is
 * here: the flight over the vega, in the city for as long as the thing is far and in a scene of its own from there on, with the change hidden by
 * a gust of snow; the same sky and the same horizon as the city's, seen from the other side, with Murcia lit in it; the hand that walks round
 * the thing and gets closer (`vantage.ts`); and the way back, which is the flight in reverse, without turning one's back on it.
 *
 * From the city these things are drawn larger than they are, or nobody would see them. Whoever flies to one does not notice: at so many times
 * the size, they are seen from so many times as far, and at the change every point is in the same place of the picture.
 */
import * as THREE from 'three'
import { buildSky } from '../scenery'
import { writeShaders } from '../shaders'
import { buildFlurry, buildGust, buildTown, type Flare } from './lookoutAir'
import { type Sight, type Spot, swoop, Vantage, type View, whenAt } from './vantage'
import type { Venue, VenueHost } from './venue'

/** What each place brings, in the city's metres. */
export interface Stage {
  /** All there is but the sky, the horizon and the snow. */
  object: THREE.Object3D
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

/** Seconds of flight, there and back; and what the gust takes to come and to go, there and for whoever wanted no flight. */
const LEG = 3.6, BACK = 2.8, GUST = { comes: 0.42, goes: 0.7, cut: 0.28 } as const

/** From the city's metres to the thing's own, where it has its size, and back. */
export const toOwn = ({ foot, scale }: Stage['afar'], p: Spot): Spot => ({ x: foot.x + (p.x - foot.x) / scale, y: foot.y + (p.y - foot.y) / scale, z: foot.z + (p.z - foot.z) / scale })
export const toCity = ({ foot, scale }: Stage['afar'], p: Spot): Spot => ({ x: foot.x + (p.x - foot.x) * scale, y: foot.y + (p.y - foot.y) * scale, z: foot.z + (p.z - foot.z) * scale })

/** What of the city's own horizon is wanted here too: the same pieces, that the card has already. */
function backdrop(city: THREE.Scene, instead: readonly string[]): THREE.Object3D[] {
  const horizon = [...(city.getObjectByName('horizon')?.children ?? [])], sierra = city.getObjectByName('sierra')
  if (sierra) horizon.push(sierra)
  return horizon.filter(({ name }) => !instead.includes(name)).map((one) => one.clone())
}

export async function openLookout(host: VenueHost<never>, make: () => Promise<Stage>): Promise<Venue> {
  const { scene: city, camera, renderer, materials, shared, still, small, rest } = host, stage = await make()
  await rest()
  const scene = new THREE.Scene(), gust = buildGust(shared, still), flurry = buildFlurry(shared, stage.flares, stage.tint, small), town = buildTown(host.data, materials, small)
  scene.name = 'lookout'
  flurry.visible = shared.uSnow.value > 0
  scene.add(buildSky(materials), ...backdrop(city, stage.instead), town, stage.object, flurry)
  await rest()
  gust.visible = true
  scene.add(gust)
  await writeShaders({ renderer, camera, rest, together: host.together }, scene, scene)
  await host.warm(scene)
  gust.visible = false

  const vantage = new Vantage(stage.view, still), inverse = materials.sky.uniforms.uInverse!.value as THREE.Matrix4, strike = materials.sky.uniforms.uStrike?.value as THREE.Vector4 | undefined
  type Phase = 'gate' | 'coming' | 'here' | 'going'
  let phase: Phase = 'gate', clock = 0, inside = false, left = false, told = false
  let gate: Sight = { eye: { x: 0, y: 0, z: 0 }, at: { x: 0, y: 0, z: 0 } }, last = gate, blown = 0

  const look = ({ eye, at }: Sight): void => { camera.position.set(eye.x, eye.y, eye.z); camera.lookAt(at.x, at.y, at.z) }
  /** In its own scene, or before the one that is seen from the city. */
  const place = (own: boolean, sight: Sight): void => {
    if (own !== inside) { inside = own; (own ? scene : city).add(gust) }
    look(own ? sight : { eye: toCity(stage.afar, sight.eye), at: toCity(stage.afar, sight.at) })
  }
  /** `since` the change, in seconds: under zero, until it. */
  const blow = (since: number, comes: number = GUST.comes, goes: number = GUST.goes): void => {
    const much = since < 0 ? 1 + since / comes : 1 - since / goes
    blown = Math.max(0, Math.min(1, much))
    gust.visible = blown > 0.001
    gust.material.uniforms.uGust!.value = blown * blown * (3 - 2 * blown)
  }
  /** One way or the other. Answers whether it is over. */
  const fly = (elapsed: number, to: Sight, length: number, back: boolean): boolean => {
    clock += elapsed
    if (still) {
      const { cut } = GUST
      place(clock >= cut !== back, clock >= cut !== back ? to : gate)
      blow(clock - cut, cut, cut)
      return clock >= cut * 2
    }
    const change = whenAt(gate, to, stage.change), t = Math.min(1, clock / length), gone = back ? 1 - t : t
    place(gone >= change, swoop(gate, to, gone))
    blow(clock - (back ? 1 - change : change) * length)
    return clock >= length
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
        gate = { eye: toOwn(stage.afar, { x, y, z }), at: vantage.sight(camera.aspect).at }
      }
      if (phase === 'coming' || phase === 'here') { vantage.step(elapsed); last = vantage.sight(camera.aspect) }
      if (phase === 'coming') { if (fly(elapsed, last, LEG, false)) { phase = 'here'; blow(Infinity) } }
      else if (phase === 'going') { if (fly(elapsed, last, BACK, true)) { left = true; blow(Infinity) } }
      else place(true, last)
      if (!told && phase === 'here') { told = true; host.onSay?.(stage.says) }
      if (!inside) return
      camera.updateMatrixWorld()
      // The city does this for its sky, and there is no city now; and no lightning is left lit from it.
      inverse.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).invert()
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
      const whole = still ? GUST.cut * 2 : LEG, done = phase === 'coming' ? Math.min(1, clock / whole) : phase === 'here' ? 1 : 0
      phase = 'going'
      clock = (1 - done) * (still ? whole : BACK)
      if (!done) left = true
    },
    get left() { return left },
    dispose() {
      gust.removeFromParent()
      for (const one of [gust, ...flurry.children, ...town.children] as THREE.Mesh[]) { one.geometry.dispose(); (one.material as THREE.Material).dispose() }
      stage.dispose()
    },
  }
}
