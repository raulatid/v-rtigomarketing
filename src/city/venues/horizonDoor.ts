/**
 * Something on the horizon to press: too far and too small for a sign, so what tells it is its own light, that opens under the hand. A telephone has no
 * hand that hovers, so every few seconds, by itself, somebody seems to try the lamps. It answers to a press on the thing or as near as a finger can
 * get, if no roof stands before it. The Christ of Monteagudo and La Fuensanta are two of them; what is common to both is here.
 */
import * as THREE from 'three'
import type { Door, Extra, ExtraHost } from '../extra'
import { OUTPUT } from '../glsl'

/** Pixels it takes up at least, from its middle, for a finger and for a pointer. */
const LEAST = { finger: 30, mouse: 15 } as const
/** Seconds that the light of a call lasts. */
const GLOWS = 3
/** Where one leaves the city from: metres from the tower at the most, how high, and how far ahead of where one was. */
const GATE = { reach: 680, low: 130, high: 230, ahead: 110, look: 200 } as const
/** Metres a second at which one goes past there: the flight over the vega begins from it, and until everything is here it goes on by itself. */
export const DRIFT = 26

export type Point = { x: number; y: number; z: number }
/** Whether a house stands in the way of a line that goes far. `walls`: `wallList`, in `../cityWorker.ts`. */
export function behindRoofs(eye: Point, to: Point, walls: ArrayLike<number>): boolean {
  for (let i = 0; i < walls.length; i += 12) {
    const ax = walls[i]!, az = walls[i + 1]!, ex = walls[i + 2]! - ax, ez = walls[i + 3]! - az, d = to.x * ez - to.z * ex
    if (Math.abs(d) < 1e-9) continue
    const t = ((ax - eye.x) * ez - (az - eye.z) * ex) / d
    if (t < 2) continue
    const s = ((ax - eye.x) * to.z - (az - eye.z) * to.x) / d
    if (s >= 0 && s <= 1 && eye.y + to.y * t < walls[i + 7]!) return true
  }
  return false
}
/** Where a line of sight goes by it: metres to its side and over the square of the cathedral. Nothing, if it is behind. */
export function passes(place: { x: number; z: number }, eye: Point, to: Point): { aside: number; y: number } | null {
  const dx = place.x - eye.x, dz = place.z - eye.z, t = (dx * to.x + dz * to.z) / (to.x * to.x + to.z * to.z)
  return t > 0 ? { aside: Math.abs(dx * to.z - dz * to.x) / Math.hypot(to.x, to.z), y: eye.y + to.y * t } : null
}

export interface Far {
  id: Door['id']
  /** Its foot, in the city's metres; how high one looks at, on the way; what is lit for whoever arrives: how far round it and how high. */
  place: { x: number; z: number }
  look: number
  radius: number
  height: number
  /** Whether a line of sight is on it. `least`: metres out there that a finger takes up. */
  under(eye: Point, to: Point, least: number): boolean
  /** The sheet its light is on: half of its width, its foot and its top; and, in GLSL, `vec3 lit(vec2 at, float hot)`, in metres from its foot to its right and up. */
  sheet: readonly [half: number, low: number, high: number]
  lit: string
  /** Seconds from one call to the next, and how long it has been since the last when the city opens. */
  calls: number
  since: number
}

/** By the side one comes from: up over the roofs, already looking at it. */
export function farGate({ place, look, radius, height }: Pick<Far, 'place' | 'look' | 'radius' | 'height'>, eye: Point): ReturnType<Door['gate']> {
  const away = Math.hypot(place.x - eye.x, place.z - eye.z), x1 = eye.x + ((place.x - eye.x) / away) * GATE.ahead, z1 = eye.z + ((place.z - eye.z) / away) * GATE.ahead, share = Math.min(1, GATE.reach / Math.hypot(x1, z1))
  const x = x1 * share, z = z1 * share, y = Math.min(GATE.high, Math.max(GATE.low, eye.y + 25)), far = Math.hypot(place.x - x, place.z - z), dx = (place.x - x) / far, dz = (place.z - z) / far
  return {
    at: [x, y, z], look: [x + dx * GATE.look, y + ((look - y) / far) * GATE.look, z + dz * GATE.look], from: [-dx * 80, -14, -dz * 80],
    spot: { x: place.x, z: place.z, radius, height }, light: [1, 0.86, 0.62], sign: [1, 0.86, 0.62],
    // There is still all the vega to cross from there.
    within: 2.1, drift: DRIFT,
  }
}

const VERTEX = /* glsl */ `
uniform vec3 uFoot;
varying vec2 vAt;
void main() {
  vAt = position.xy;
  vec2 d = uFoot.xz - cameraPosition.xz;
  float far = length(d);
  // As far as it is it would be past the camera's reach: the same point of the picture, nearer, and as deep as the horizon it stands on.
  vec3 p = uFoot + vec3(-d.y / far * position.x, position.y, d.x / far * position.x);
  gl_Position = projectionMatrix * viewMatrix * vec4(cameraPosition + (p - cameraPosition) * (3600.0 / far), 1.0);
  gl_Position.z = projectionMatrix[3][2] * 3600.0 / 3625.0 - projectionMatrix[2][2] * gl_Position.w;
}
`

export function buildFarDoor(far: Far, { data, still }: Pick<ExtraHost, 'data' | 'still'>): Extra & { door: Door } {
  const { place, sheet: [half, low, high] } = far, geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute([-half, low, 0, half, low, 0, half, high, 0, -half, high, 0], 3))
  geometry.setIndex([0, 1, 2, 0, 2, 3])
  const uHot = { value: 0 }, object = new THREE.Mesh(geometry, new THREE.ShaderMaterial({
    uniforms: { uHot, uFoot: { value: new THREE.Vector3(place.x, 0, place.z) } }, vertexShader: VERTEX,
    fragmentShader: /* glsl */ `
uniform float uHot;
varying vec2 vAt;
/** A beam from a floodlight up into the snow. */
float beam(vec2 at, vec2 foot, float lean, float wide) {
  vec2 p = at - foot;
  float along = p.y / max(uHot, 0.05), across = p.x - p.y * lean, width = wide + p.y * 0.045;
  return step(0.0, p.y) * exp(-across * across / (width * width)) * wide / width * smoothstep(118.0, 0.0, along);
}
${far.lit}
void main() {
  gl_FragColor = vec4(lit(vAt, uHot) * uHot, 1.0);
${OUTPUT}
}
`,
    transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
  }))
  object.name = `${far.id}-door`
  // Over the horizon and its lamps, and under everything of the city.
  object.renderOrder = 7.2
  object.frustumCulled = false
  object.matrixAutoUpdate = false
  let hot = false, since = far.since
  const to = new THREE.Vector3()
  const door: Door = {
    id: far.id,
    under(right, up, camera, tall, finger) {
      const { position, fov } = camera
      to.set(right, up, 0.5).unproject(camera).sub(position).normalize()
      const least = ((finger ? LEAST.finger : LEAST.mouse) * 2 * Math.tan((fov * Math.PI) / 360) * Math.hypot(place.x - position.x, place.z - position.z)) / tall
      return far.under(position, to, least) && !behindRoofs(position, to, data.wallList)
    },
    point(on) { hot = on },
    gate: (eye) => farGate(far, eye),
  }
  return {
    object, door,
    update(_seconds, elapsed) {
      if (!hot && (since += elapsed) > far.calls) since = 0
      const call = since < GLOWS ? 0.55 * Math.sin((since / GLOWS) * Math.PI) ** 2 : 0
      uHot.value += ((hot ? 1 : call) - uHot.value) * (still ? 1 : Math.min(1, elapsed * 5))
      object.visible = uHot.value > 0.004
    },
  }
}
