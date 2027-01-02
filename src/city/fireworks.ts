/** FELIZ 2027 in the sky of Murcia: where it goes up for whoever is looking, and what it leaves on the city. The show itself is `fireworksShow.ts`. */
import * as THREE from 'three'
import type { ExtraHost } from './extra'
import { SPARK_FRAGMENT, SPARK_VERTEX } from './fireworksShader'
import { type Burst, compose, gleam, LETS_GO, PARTS, Sparks, typeset } from './fireworksShow'
import type { Sight } from './heavensFlights'
import { ADDED } from './heavensSky'

const { MathUtils: M } = THREE
/** Metres away, over the north of the city. */
const AWAY = 660
/** Seconds of the show at which it is right in the middle, for an eye that goes on as it was going: halfway through the letters. */
const MIDWAY = 6.4
/** CSS pixels at the top of the picture that are the header's, on a phone and on a desk. */
const HEADER = { phone: 72, desk: 92 }
/** The most that the flight lifts its eyes for it, in radians. */
const LIFT = 0.225
/** How much smaller than it would be it may be written, before it is better left for later. */
const LEAST = 0.6
/** Seconds it takes to go out when it is in the way. */
const GOES = 0.5
/** What a burst adds to the light of the sky on the snow, on the roofs and on the river. */
const ON_THE_CITY = 0.075

/** What the picture is like, in tangents from its middle, and how much the eye looks up. */
export interface Picture { across: number; up: number; pitch: number; header: number }
/** Where the letters go in it: tangents over the horizon, and how much the eye has to be lifted for that. */
export interface Fit { lines: 1 | 2; letter: number; middle: number; low: number; high: number; lift: number }

/** One line, or two on an upright screen: over the signs and under the header, lifting the eye if it may be lifted. Nothing if it does not fit there. */
export function fit({ across, up, pitch, header }: Picture, free: boolean): Fit | null {
  const upright = across < up * 1.05, lines = upright ? 2 : 1, { wide, high } = typeset(lines)
  // Right over the sierras there are the signs and the moon.
  const floor = upright ? 0.125 : 0.103, edge = Math.atan((1 - 2 * header) * up)
  let letter = (2 * across * (upright ? 0.76 : 0.57)) / wide
  const wanted = Math.atan(floor + letter * high) - edge - pitch, lift = free ? M.clamp(wanted, 0, LIFT) : 0
  const roof = Math.tan(Math.min(1.2, edge + pitch + lift))
  const share = Math.min(1, (roof - floor) / (letter * high))
  if (share < LEAST) return null
  letter *= share
  const middle = roof - (letter * high) / 2
  return { lines, letter, middle, low: floor * 0.5, high: roof, lift }
}

/** A streak: a round end, seven stretches of tail, or those that fall would be seen to bend, and another end. */
function streak(): { corners: Float32Array; index: number[] } {
  const rows = [[0, -1], ...Array.from({ length: 8 }, (_, i) => [i / 7, 0] as const), [1, 1]] as const
  return {
    corners: new Float32Array(rows.flatMap(([down, end]) => [-1, down, end, 1, down, end])),
    index: rows.slice(1).flatMap((_, i) => { const a = i * 2; return [a, a + 1, a + 2, a + 1, a + 3, a + 2] }),
  }
}

export function buildFireworks(host: ExtraHost, sight: Sight) {
  const { corners, index } = streak(), sparks = new Sparks(), geometry = new THREE.InstancedBufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(corners, 3))
  geometry.setIndex(index)
  const parts = PARTS.map((name, i) => {
    const one = new THREE.InstancedBufferAttribute(sparks.parts[i]!, 4).setUsage(THREE.DynamicDrawUsage)
    geometry.setAttribute(name, one)
    return one
  })
  geometry.instanceCount = 0
  const now = { value: 0 }, shown = { value: 1 }, light = { value: new THREE.Vector3() }, { uHeight, uNoise, uSkyLight } = host.shared
  const mesh = new THREE.Mesh(geometry, new THREE.ShaderMaterial({
    ...ADDED, transparent: true, side: THREE.DoubleSide, vertexShader: SPARK_VERTEX, fragmentShader: SPARK_FRAGMENT, uniforms: { uNow: now, uShown: shown, uGleam: light, uHeight, uNoise },
  }))
  mesh.name = 'fireworks'
  mesh.frustumCulled = false
  mesh.matrixAutoUpdate = false
  mesh.visible = false
  mesh.renderOrder = 8.5
  const ahead = new THREE.Vector3(), aside = new THREE.Vector3(), above = new THREE.Vector3(), night = new THREE.Vector3(), given: [number, number, number] = [0, 0, 0]
  let bursts: Burst[] = [], up = false, lift = 0
  /** Where the eye was a picture ago, and which way it was going and turning, a second. */
  const was = new THREE.Vector3(), going = new THREE.Vector3()
  let faced = NaN, turning = 0
  const dark = (): void => { uSkyLight.value.copy(night); up = mesh.visible = false; lift = 0 }
  return {
    objects: [mesh],
    get up(): boolean { return up },
    /** How much the eye looks up now, in radians: it goes up with the first rockets, and comes back while the last of it falls. */
    get gaze(): number { return lift * M.smootherstep(now.value, 0, 2.5) * (1 - M.smootherstep(now.value, LETS_GO + 1.8, LETS_GO + 6.5)) },
    /** In each picture before it is set off: how the eye is moving. */
    follow(elapsed: number, eye: THREE.Vector3): void {
      const { x, z } = sight.through(0, 0, eye, ahead), faces = Math.atan2(z, x)
      if (!Number.isNaN(faced)) {
        going.subVectors(eye, was).divideScalar(elapsed).clampLength(0, 30)
        turning = M.clamp(Math.atan2(Math.sin(faces - faced), Math.cos(faces - faced)) / elapsed, -0.05, 0.05)
      }
      was.copy(eye)
      faced = faces
    },
    /** Sets it off where it is best seen from there. `free`: nobody has the city in hand, and its eye may be lifted. False if there is no sky in the picture. */
    launch(eye: THREE.Vector3, free: boolean): boolean {
      sight.through(0, 0, eye, ahead)
      sight.through(1, 0, eye, aside).divideScalar(aside.dot(ahead)).sub(ahead)
      sight.through(0, 1, eye, above).divideScalar(above.dot(ahead)).sub(ahead)
      // Upright or on its side.
      const phone = innerWidth < 700 || innerHeight < 500, across = aside.length(), flat = Math.hypot(ahead.x, ahead.z)
      if (flat < 0.2) return false
      const place = fit({ across, up: above.length(), pitch: Math.asin(M.clamp(ahead.y, -1, 1)), header: (phone ? HEADER.phone : HEADER.desk) / innerHeight }, free)
      if (!place) return false
      // For where the eye will be by then, or a city that turns would leave it at one side.
      const way = Math.atan2(ahead.z, ahead.x) + turning * MIDWAY, x = Math.cos(way), z = Math.sin(way), from = going.multiplyScalar(MIDWAY).add(eye), height = (tangent: number): number => from.y + AWAY * tangent
      bursts = compose({
        x: from.x + x * AWAY, y: height(place.middle), z: from.z + z * AWAY, right: [-z, x],
        letter: place.letter * AWAY, lines: place.lines, room: across * AWAY * 0.97, low: height(place.low), high: height(place.high), few: host.small || phone,
      }, sparks)
      for (const one of parts) {
        one.clearUpdateRanges()
        one.addUpdateRange(0, sparks.count * 4)
        one.needsUpdate = true
      }
      geometry.instanceCount = sparks.count
      night.copy(uSkyLight.value)
      lift = place.lift
      now.value = 0
      shown.value = 1
      faced = NaN
      up = mesh.visible = true
      return true
    },
    /** `hush`: it is in the way of something that has to be read. */
    update(elapsed: number, hush: boolean): void {
      if (!up) return
      now.value += elapsed
      if (hush) shown.value -= elapsed / GOES
      // The eye is still on its way down when the last spark is out.
      if (now.value > Math.max(sparks.ends, LETS_GO + 6.5) || shown.value <= 0) { dark(); return }
      light.value.fromArray(gleam(bursts, now.value, given))
      uSkyLight.value.copy(night).addScaledVector(light.value, ON_THE_CITY * shown.value)
    },
  }
}
