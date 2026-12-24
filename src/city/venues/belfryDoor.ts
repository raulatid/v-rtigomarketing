/**
 * The belfry seen from the city: a lantern is lit in it, and under the hand its great bells sway and its openings warm. A telephone has
 * no hand that hovers, so every few seconds, by itself, somebody up there seems to give the bells a push: they sway, and the light grows
 * and dies. It answers to a press on the bell stage of the tower, or as near as a finger can get, and says by which side one goes in. It
 * comes once the city is open, and is not drawn while somebody is inside (`belfry.ts`).
 */
import * as THREE from 'three'
import { OUTPUT } from '../glsl'
import type { ExtraHost } from '../extra'
import { AXIS, across, FRONTS, type Front, HUNG, indoors, OPENINGS, outdoors, ROOM } from './belfryBells'
import type { Gate } from './venue'

/** Its bell stage: a post of air round it, for the press. */
const STAGE = { low: 57.2, high: 72.4, radius: 5.7 } as const
/** Pixels it takes up at least, from its middle, for a finger and for a pointer. */
const LEAST = { finger: 26, mouse: 13 } as const
/** Where the way in begins, from the axis: the same as in `belfry.ts`. */
const DOORSTEP = 13, EYES = ROOM.floor + 1.8
/** Seconds from one push to the next, and how long its light lasts. */
const CALLS = 8.5, GLOWS = 2.8

const VERTEX = /* glsl */ `
uniform float uSway;
attribute vec4 aLook; // what it is, how far across, how far up, which front
varying vec3 vLook;
void main() {
  vec3 p = position;
  int k = int(aLook.w + 0.5);
  if (aLook.x > 0.5) {
    // Round its pin, in and out of the tower.
    vec2 o = k == 0 ? vec2(0.0, 1.0) : k == 1 ? vec2(1.0, 0.0) : k == 2 ? vec2(0.0, -1.0) : vec2(-1.0, 0.0);
    float a = uSway * (k == 1 ? 1.0 : -0.8), y = p.y - 63.0, w = dot(p.xz, o) - 4.75;
    vec2 to = vec2(w * cos(a) - y * sin(a), w * sin(a) + y * cos(a));
    p = vec3(p.x + o.x * (to.x - w), 63.0 + to.y, p.z + o.y * (to.x - w));
  }
  vLook = aLook.xyz;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}
`
const FRAGMENT = /* glsl */ `
uniform float uHot;
uniform float uTime;
varying vec3 vLook;
void main() {
  // Embers when nobody looks at it; a fire lit when somebody does.
  float fire = (0.30 + 0.035 * sin(uTime * 7.3) * sin(uTime * 2.9)) * (1.0 + 2.1 * uHot);
  vec3 c;
  if (vLook.x < 0.5) c = vec3(1.0, 0.50, 0.18) * fire * (0.10 + 0.75 * exp(-dot(vLook.yz, vLook.yz) * 1.6));
  else c = mix(vec3(0.030, 0.024, 0.016), vec3(0.42, 0.20, 0.065), 0.10 + 0.75 * uHot * (0.35 + 0.65 * vLook.y * vLook.y));
  gl_FragColor = vec4(c, 1.0);
${OUTPUT}
}
`

/** What the light does to the air and the snow round it: a glow that always faces whoever looks. */
const GLOW_VERTEX = /* glsl */ `
varying vec2 vAt;
void main() {
  vAt = position.xy;
  vec4 p = modelViewMatrix * vec4(0.0, 62.6, 0.0, 1.0);
  // Before the tower, not in it; and no smaller than what can be seen.
  float wide = max(9.0, -p.z * 0.020);
  p.xyz *= 1.0 - 6.5 / max(length(p.xyz), 7.0);
  gl_Position = projectionMatrix * (p + vec4(position.xy * wide, 0.0, 0.0));
}
`
const GLOW_FRAGMENT = /* glsl */ `
uniform float uHot;
varying vec2 vAt;
void main() {
  float d = dot(vAt, vAt);
  gl_FragColor = vec4(vec3(1.0, 0.56, 0.22) * (0.04 + 0.16 * uHot) * (exp(-d * 4.0) - 0.0183) * step(d, 1.0), 1.0);
${OUTPUT}
}
`

export function buildBelfryDoor({ shared, still }: Pick<ExtraHost, 'shared' | 'still'>) {
  const position: number[] = [], look: number[] = [], put = (front: Front, u: number, y: number, w: number, sort: number, a: number, b: number): void => { const [x, z] = across(front, u, w); position.push(x, y, z); look.push(sort, a, b, front) }
  const index: number[] = []
  FRONTS.forEach((_, i) => {
    const front = i as Front
    // What burns behind each opening, just before the black pane the city has there.
    for (const [u, half, y0, spring, w] of [[0, OPENINGS.great.half, OPENINGS.great.y0, OPENINGS.great.spring, 4.36], ...[-1, 1].map((k) => [k * OPENINGS.low.u, OPENINGS.low.half, OPENINGS.low.y0, OPENINGS.low.spring, 4.66])] as [number, number, number, number, number][]) {
      const from = position.length / 3, arch = 8, middle = 61.7, points: [number, number][] = [[-half, y0], [half, y0], ...Array.from({ length: arch + 1 }, (_, k): [number, number] => [Math.cos((k / arch) * Math.PI) * half, spring + Math.sin((k / arch) * Math.PI) * half])]
      for (const [a, y] of points) put(front, u + a, y, w, 0, a / 1.7, (y - middle) / 3.4)
      for (let k = 1; k + 1 < points.length; k += 1) index.push(from, from + k, from + k + 1)
    }
    // Its great bell and its yoke, over the ones of stone that stand there.
    const { bell } = HUNG[i]!, r = Math.max(1.12, bell.wide / 2), sides = 14, shape = [[1, 60.12], [0.86, 60.5], [0.72, 61.2], [0.64, 62.1], [0.5, 62.56], [0, 62.62]] as const, from = position.length / 3
    for (const [far, y] of shape) for (let k = 0; k <= sides; k += 1) { const a = (k / sides) * Math.PI * 2; put(front, Math.sin(a) * far * r, y, 4.75 + Math.cos(a) * far * r, 1, Math.cos(a), 0) }
    for (let j = 0; j + 1 < shape.length; j += 1) for (let k = 0; k < sides; k += 1) { const a = from + j * (sides + 1) + k; index.push(a, a + 1, a + sides + 2, a, a + sides + 2, a + sides + 1) }
    for (const [half, y0, y1] of [[1.02, 62.55, 63.95], [0.52, 63.95, 64.78]] as const) for (const w of [4.42, 5.05]) { const b = position.length / 3; for (const [u, y] of [[-half, y0], [half, y0], [half, y1], [-half, y1]] as const) put(front, u, y, w, 2, 0.4, 0); index.push(b, b + 1, b + 2, b, b + 2, b + 3) }
  })
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(position), 3))
  geometry.setAttribute('aLook', new THREE.BufferAttribute(new Float32Array(look), 4))
  geometry.setIndex(new THREE.BufferAttribute(new Uint16Array(index), 1))
  geometry.computeBoundingSphere()
  const own = { uHot: { value: 0 }, uSway: { value: 0 } }
  const object = new THREE.Mesh(geometry, new THREE.ShaderMaterial({ uniforms: { uTime: shared.uTime, ...own }, vertexShader: VERTEX, fragmentShader: FRAGMENT, side: THREE.DoubleSide }))
  object.name = 'belfry-door'
  object.position.set(AXIS.x, 0, AXIS.z)
  object.rotation.y = AXIS.turn
  object.updateMatrix()
  object.matrixAutoUpdate = false
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: own, vertexShader: GLOW_VERTEX, fragmentShader: GLOW_FRAGMENT, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor }))
  glow.renderOrder = 9
  glow.frustumCulled = false
  glow.matrixAutoUpdate = false
  object.add(glow)
  let hot = false, sway = 0, speed = 0, since = 3
  const eye = new THREE.Vector3(), to = new THREE.Vector3()

  return {
    object,
    /** Whether a point of the picture is on it. `tall`: of the picture, in CSS pixels. */
    under(right: number, up: number, camera: THREE.PerspectiveCamera, tall: number, finger: boolean): boolean {
      eye.copy(camera.position)
      to.set(right, up, 0.5).unproject(camera).sub(eye).normalize()
      const far = Math.hypot(eye.x - AXIS.x, eye.z - AXIS.z), least = ((finger ? LEAST.finger : LEAST.mouse) * 2 * Math.tan((camera.fov * Math.PI) / 360) * far) / tall
      // Where the line goes by the axis of the tower, on the plan and in height.
      const flat = to.x * to.x + to.z * to.z, t = ((AXIS.x - eye.x) * to.x + (AXIS.z - eye.z) * to.z) / flat
      if (t <= 0) return false
      const aside = Math.hypot(eye.x + to.x * t - AXIS.x, eye.z + to.z * t - AXIS.z), y = eye.y + to.y * t, middle = (STAGE.low + STAGE.high) / 2
      return aside < Math.max(STAGE.radius, least) && Math.abs(y - middle) < Math.max((STAGE.high - STAGE.low) / 2, least)
    },
    /** A hand is over it, or not any more. */
    point(on: boolean): void { if (on && !hot && !still) speed += 0.62; hot = on },
    /** By the front one sees it from. */
    gate({ x, z }: { x: number; z: number }): Gate {
      const [a, b] = indoors(x, z), { out } = FRONTS[Math.abs(b) >= Math.abs(a) ? (b >= 0 ? 0 : 2) : a >= 0 ? 1 : 3]!, [gx, gz] = outdoors(out[0] * DOORSTEP, out[1] * DOORSTEP), away = [gx - AXIS.x, gz - AXIS.z] as const
      return { at: [gx, EYES, gz], look: [AXIS.x, EYES, AXIS.z], from: [away[0] * 4.6, 13, away[1] * 4.6], spot: { x: AXIS.x, z: AXIS.z, radius: STAGE.radius, height: STAGE.high }, light: [1, 0.6, 0.28], sign: [1, 0.6, 0.28] }
    },
    update(_seconds: number, elapsed: number): void {
      const { uHot, uSway } = own
      object.visible = !object.parent?.userData.climbed
      if (!hot && (since += elapsed) > CALLS) { since = 0; if (!still) speed += 0.5 }
      // With less motion asked for there is only the light, coming and going.
      const call = since < GLOWS ? 0.62 * Math.sin((since / GLOWS) * Math.PI) ** 2 : 0
      uHot.value += ((hot ? 1 : call) - uHot.value) * Math.min(1, elapsed * 5)
      // Heavy: a push, and it goes on by itself; while the hand is on it, it is kept going.
      speed += (-3.4 * sway - (hot ? 0.1 : 0.7) * speed) * elapsed
      sway += speed * elapsed
      uSway.value = sway
    },
  }
}
export type BelfryDoor = ReturnType<typeof buildBelfryDoor>
