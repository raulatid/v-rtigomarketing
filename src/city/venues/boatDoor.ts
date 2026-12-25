/**
 * The sardine of the Segura seen from the city, and the boat tied by it. Under the hand the jet from its mouth goes up twice as high and
 * the lantern of the boat burns; and since a telephone has no hand that hovers, every few seconds the sardine blows by itself. It answers
 * to a press on either of the two. Whoever comes is taken down to the water behind the boat, and from there on it is `boatRide.ts`.
 */
import * as THREE from 'three'
import type { Door, Extra, ExtraHost } from '../extra'
import { WATER_LEVEL } from '../format'
import { COMMON, OUTPUT } from '../glsl'
import { seeded } from '../shape'
import { type At, Trace, traceMaterial } from '../trace'
import { beam, BERTH, HULL, sheer } from './boatPlan'
import { callingGlow, plainMaterial, Sheets } from './plainCraft'
import { buildSardine } from './sardine'
import { Skyline } from './skyline'

/** The sardine, from its mouth to its tail, and how thick the air is that answers for it. */
const FISH = { mouth: [-189.4, WATER_LEVEL + 1.95, 198.9], tail: [-166, WATER_LEVEL + 1.6, 202.1], thick: 3 } as const
/** Pixels it takes up at least, from its middle, for a finger and for a pointer. */
const LEAST = { finger: 28, mouse: 14 } as const
/** Seconds from one blow to the next, and how long it lasts: when neither the belfry nor the wheel calls. */
const CALLS = 8.5, BLOWS = 3
/** Which way the boat lies: up the river, towards the old bridge. */
export const LIES = Math.PI - 0.06

const JET_VERTEX = /* glsl */ `
${COMMON}
uniform float uHeight;
uniform float uBlow; // how much harder than always
uniform float uLively;
attribute vec4 aDrop; // when it leaves, how fast, how far aside, how large
varying vec2 vAt;
varying vec4 vLight;
void main() {
  // A mouthful of water that breaks up as it goes: near the mouth a rope, and past the top a fan of drops.
  float life = 1.62, at = fract(aDrop.x + uTime * uLively / life), t = at * life, blow = 0.92 + 0.42 * uBlow, wild = smoothstep(0.06, 0.55, t);
  vec3 v = vec3(-5.4, 5.75, -0.7) * blow * (0.90 + 0.17 * aDrop.y);
  v.xz += vec2(0.35, 1.0) * (aDrop.z - 0.5) * 1.35;
  v.y += (aDrop.y - 0.5) * 0.55;
  vec3 p = vec3(${FISH.mouth.join(', ')}) + v * t - vec3(0.0, 4.9 * t * t, 0.0);
  p += (vec3(noise(aDrop.xy * 90.0 + t * 1.3), noise(aDrop.yz * 70.0 + t * 1.1), noise(aDrop.zx * 80.0 - t * 1.2)) - 0.5) * 0.55 * wild;
  vec3 way = normalize(v - vec3(0.0, 9.8 * t, 0.0)), V = normalize(p - cameraPosition), aside = normalize(cross(way, V));
  bool mist = aDrop.w > 0.9;
  float wide = mist ? 0.10 + 0.55 * wild : mix(0.030, 0.011 + 0.020 * aDrop.w, wild), long_ = mist ? wide : mix(0.30, 0.055 + 0.10 * aDrop.w, wild);
  float need = distance(p, cameraPosition) * 1.3 / (uHeight * projectionMatrix[1][1]), given = min(1.0, wide / need);
  if (mist) { way = normalize(cross(aside, V)); }
  p += aside * position.x * max(wide, need) + way * position.y * max(long_, need);
  vAt = position.xy;
  vec4 m = streetLight(p.xz);
  vLight = vec4(uSkyLight * 1.5 + m.rgb * 0.75 + vec3(0.05, 0.065, 0.09) + vec3(0.42, 0.24, 0.09) * uBlow, (mist ? 0.050 : 0.55) * given * smoothstep(1.0, 0.92, at) * smoothstep(${WATER_LEVEL.toFixed(2)} - 0.1, ${WATER_LEVEL.toFixed(2)} + 0.15, p.y));
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}
`
const JET_FRAGMENT = /* glsl */ `
varying vec2 vAt;
varying vec4 vLight;
void main() {
  float r = dot(vAt, vAt);
  if (r >= 1.0) discard;
  float body = (1.0 - r) * (1.0 - r), a = vLight.a * body;
  gl_FragColor = vec4(vLight.rgb * (1.0 + 0.9 * body), a);
${OUTPUT}
  gl_FragColor.rgb *= a;
}
`
/** The boat as it is seen from the city: her hull, her deck and her benches. */
function moored(): THREE.BufferGeometry {
  const sheets = new Sheets(), { half } = HULL, x = (v: number): number => -half + v * (half * 2 - 0.02)
  for (const s of [-1, 1]) {
    const skin = (u0: number, u1: number, off: number) => (u: number, v: number): readonly [number, number, number] => { const k = u0 + (u1 - u0) * u, a = x(v), w = beam(a); return [a, -0.25 + (sheer(a) + 0.25) * k, s * (w * (0.55 + 0.45 * k ** 0.6) + off)] }
    sheets.net(3, 22, [0.035, 0.125, 0.30, 0], skin(0, 0.84, 0))
    sheets.net(1, 22, [0.70, 0.70, 0.66, 0], skin(0.84, 1, 0.006))
    sheets.net(1, 22, [0.46, 0.19, 0.075, 1], (u, v) => { const a = x(v); return [a, sheer(a) + 0.03, s * (beam(a) + 0.02 - u * 0.09)] })
    sheets.net(1, 14, [0.55, 0.54, 0.50, 0], (u, v) => { const a = -half + 0.02 + v * 3.7; return [a, 0.12 + (sheer(a) - 0.1) * u, s * (beam(a) - 0.09 - 0.1 * (1 - u))] })
  }
  sheets.net(2, 10, [0.62, 0.28, 0.11, 1], (u, v) => { const a = 1.12 + v * (half - 1.16); return [a, sheer(a) + 0.03 + 0.05 * (1 - (2 * u - 1) ** 2), (2 * u - 1) * beam(a)] })
  sheets.net(1, 6, [0.42, 0.29, 0.17, 0.6], (u, v) => [-half + 0.05 + v * 3.7, 0.09, (2 * u - 1) * 0.66])
  sheets.net(1, 1, [0.035, 0.125, 0.30, 0], (u, v) => [-half, -0.2 + 0.78 * v, (2 * u - 1) * beam(-half)])
  for (const [a, b, y] of [[-0.88, -0.5, 0.42], [-2.38, -1.86, 0.46], [0.45, 0.70, 0.95]] as const) {
    const w = y > 0.9 ? 0.29 : beam(a) - 0.06
    sheets.net(1, 1, [0.48, 0.24, 0.11, 1], (u, v) => [a + (b - a) * v, y, (2 * u - 1) * w])
    sheets.net(1, 1, [0.30, 0.13, 0.06, 0], (u, v) => [a, y * v, (2 * u - 1) * w * 0.6])
  }
  return sheets.build()
}

/** How the ride finds it, and has it out of the way. */
export interface BoatHand { yieldTo(on: boolean): void }

export function buildBoatDoor({ data, shared, festive, still, small }: Pick<ExtraHost, 'data' | 'shared' | 'festive' | 'still'> & { small?: boolean }): Extra & { door: Door } {
  const object = new THREE.Group(), own = { uBlow: { value: 0 }, uLively: { value: still ? 0 : 1 } }, uniforms = { ...shared, ...own } as unknown as Record<string, THREE.IUniform>, random = seeded(904)
  object.name = 'boat-door'
  const drops = new THREE.InstancedBufferGeometry()
  drops.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3))
  drops.setIndex([0, 1, 2, 0, 2, 3])
  drops.setAttribute('aDrop', new THREE.InstancedBufferAttribute(Float32Array.from({ length: 520 * 4 }, () => random()), 4))
  drops.instanceCount = 520
  const jet = new THREE.Mesh(drops, new THREE.ShaderMaterial({ uniforms, vertexShader: JET_VERTEX, fragmentShader: JET_FRAGMENT, side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }))
  drops.boundingSphere = new THREE.Sphere(new THREE.Vector3(-195, WATER_LEVEL + 2, 198), 11)
  drops.boundingBox = new THREE.Box3(new THREE.Vector3(-206, WATER_LEVEL, 192), new THREE.Vector3(-188, WATER_LEVEL + 7, 204))
  jet.renderOrder = 7
  jet.userData.mirrored = true

  const sardine = buildSardine(shared, own, small), boat = new THREE.Group()
  boat.position.set(BERTH.x, WATER_LEVEL, BERTH.z)
  boat.rotation.y = -LIES
  boat.add(Object.assign(new THREE.Mesh(moored(), plainMaterial(shared, { uCalls: own.uBlow, uLively: own.uLively }, festive ? [0.28, 0.165, 0.066, 0] : [0, 0, 0, 0], true)), { userData: { mirrored: true } }))
  if (festive) {
    // Her string of lamps, and the lantern at the prow.
    const trace = new Trace(Infinity), at = (x: number, s: number): At => [x, sheer(x) - 0.05, s * (beam(x) - 0.05)]
    for (const s of [-1, 1]) for (let k = 0; k < 20; k += 1) trace.dot(at(-2.45 + k * 0.25, s), [0.95, 0.52, 0.18], 0.13)
    trace.dot([2.36, 1.09, 0], [1.7, 1.0, 0.45], 0.45)
    boat.add(...trace.build(traceMaterial(shared)).children.map((one) => { one.userData.mirrored = true; return one }))
  }
  const glow = callingGlow(own.uBlow, 4.5, [1, 0.6, 0.26], [0.012, 0.18])
  glow.position.set(-172, WATER_LEVEL + 1.4, 203.5)
  object.add(sardine.object, jet, boat, glow)
  object.userData.hand = { yieldTo(on) { boat.visible = !on } } satisfies BoatHand

  // From behind the houses of either bank neither is seen.
  const roofs = new Skyline(data.wallList, -172, WATER_LEVEL + 1.5, 203, 24)
  let over = false, since = 2
  const eye = new THREE.Vector3(), to = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), near = new THREE.Vector3(), ray = new THREE.Ray()
  const door: Door = {
    id: 'boat',
    under(right, up, camera, tall, finger) {
      eye.copy(camera.position)
      to.set(right, up, 0.5).unproject(camera).sub(eye).normalize()
      ray.set(eye, to)
      const least = (far: number): number => ((finger ? LEAST.finger : LEAST.mouse) * 2 * Math.tan((camera.fov * Math.PI) / 360) * far) / tall
      const reach = (thick: number): boolean => { const off = Math.sqrt(ray.distanceSqToSegment(a, b, near)), far = near.distanceTo(eye); return off < Math.max(thick, least(far)) && near.clone().sub(eye).dot(to) > 0 }
      a.set(...FISH.mouth)
      b.set(...FISH.tail)
      if (reach(FISH.thick)) return !roofs.hides(eye)
      a.set(BERTH.x - 2, WATER_LEVEL + 0.5, BERTH.z)
      b.set(BERTH.x + 2, WATER_LEVEL + 0.5, BERTH.z)
      return reach(2.2) && !roofs.hides(eye)
    },
    point(on) { over = on },
    gate() {
      over = false
      // Behind the boat and over her, looking up the river past the sardine.
      return { at: [BERTH.x + 9.5, WATER_LEVEL + 4.6, BERTH.z + 1.6], look: [BERTH.x - 30, WATER_LEVEL + 1.2, BERTH.z - 6], from: [64, 40, 18], spot: { x: -170, z: 203, radius: 14, height: 0 }, light: [1, 0.6, 0.28], sign: [1, 0.6, 0.28] }
    },
  }
  return {
    object, door,
    update(_seconds, elapsed, { x, z }) {
      glow.visible = boat.visible
      if (!over && (since += elapsed) > CALLS) since = 0
      const call = boat.visible && since < BLOWS ? 0.7 * Math.sin((since / BLOWS) * Math.PI) ** 2 : 0
      own.uBlow.value += ((over ? 1 : call) - own.uBlow.value) * Math.min(1, elapsed * 3.5)
      const far = Math.hypot(x + 185, z - 199)
      jet.visible = far < 1300
      sardine.choose(far)
    },
  }
}
