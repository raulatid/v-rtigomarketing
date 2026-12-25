/**
 * What there is between a lookout and what is behind it: the snow that falls round whoever looks, lit by the floodlights it crosses, the
 * gust that hides the change from the city to here, and Murcia itself, which from out there is only its lights: every street lamp where it
 * is, some windows over them, and the tower of the cathedral among all.
 */
import * as THREE from 'three'
import type { CityData } from '../cityWorker'
import { COMMON, OUTPUT } from '../glsl'
import type { Materials, Shared } from '../materials'
import { GREAT_TREE } from '../season'
import { seeded } from '../shape'
import { outdoors } from './belfryBells'

/** Where a floodlight is and how strong: what the snow takes from it. */
/** How much of what is lit is on. All of it with the sky of a night; as the day comes (`../dayOver.ts`) it goes out when the street lamps do, and by then the sky gives many times more. Whoever uses it has `uSkyLight`. */
export const LAMPS_ON = /* glsl */ `
float lampsOn() { return 1.0 - smoothstep(0.25, 2.6, uSkyLight.g); }
`
export type Flare = readonly [x: number, y: number, z: number, power: number]
/** Of them, the most that are told to the snow. */
const FLARES = 8

const FLURRY_VERTEX = /* glsl */ `
uniform float uBox;
uniform vec3 uDrift;
uniform float uTime;
uniform float uHeight;
uniform vec4 uFlare[${FLARES}];
uniform vec3 uTint;
uniform vec3 uSkyLight;
attribute vec4 aSeed;
varying vec4 vLit;
${LAMPS_ON}
void main() {
  vec3 fall = uDrift * uTime * (0.7 + 0.6 * aSeed.w);
  fall.x += sin(uTime * (0.6 + aSeed.w) + aSeed.w * 40.0) * 0.30;
  fall.z += cos(uTime * (0.5 + aSeed.x) + aSeed.w * 60.0) * 0.30;
  vec3 p = mod(aSeed.xyz * uBox + fall - cameraPosition, uBox) - uBox * 0.5 + cameraPosition;
  vec4 mv = viewMatrix * vec4(p, 1.0);
  float far = -mv.z;
  float wanted = (0.012 + 0.014 * aSeed.w) * (1.0 + uBox * 0.012) * projectionMatrix[1][1] * 0.5 * uHeight / max(far, 0.4);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = clamp(wanted, 1.4, 13.0);
  vec3 lit = uSkyLight * vec3(0.95, 0.86, 0.77), lamps = vec3(0.0);
  for (int i = 0; i < ${FLARES}; i++) { vec3 to = uFlare[i].xyz - p; lamps += uTint * uFlare[i].w / (dot(to, to) + 1.5); }
  vLit = vec4(lit + min(lamps, vec3(1.2)) * lampsOn(), min(1.0, wanted / 1.4) * (1.0 - smoothstep(0.7, 1.0, length((p - cameraPosition) / uBox) * 2.0)) * smoothstep(0.5, 1.8, far) * 0.85);
}
`
const FLURRY_FRAGMENT = /* glsl */ `
varying vec4 vLit;
void main() {
  float a = smoothstep(1.0, 0.25, length(gl_PointCoord - 0.5) * 2.0) * vLit.a;
  if (a < 0.01) discard;
  gl_FragColor = vec4(vLit.rgb, a);
${OUTPUT}
}
`
/** Two boxes of flakes that go with the eye, one within reach and one round what is looked at. Whoever asked for less motion has them hung in the air. */
export function buildFlurry(shared: Shared, flares: readonly Flare[], tint: readonly [number, number, number], small: boolean): THREE.Group {
  const group = new THREE.Group()
  const told = Array.from({ length: FLARES }, (_, i) => new THREE.Vector4(...(flares[i] ?? [0, 0, 0, 0])))
  for (const [box, many] of [[14, small ? 700 : 1600], [70, small ? 1700 : 5200]] as const) {
    const geometry = new THREE.BufferGeometry(), random = seeded(box)
    geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(many * 3), 3))
    geometry.setAttribute('aSeed', new THREE.BufferAttribute(Float32Array.from({ length: many * 4 }, random), 4))
    const points = new THREE.Points(geometry, new THREE.ShaderMaterial({
      uniforms: { uTime: shared.uTime, uHeight: shared.uHeight, uSkyLight: shared.uSkyLight, uBox: { value: box }, uDrift: { value: new THREE.Vector3(0.42, -1.05, 0.16) }, uFlare: { value: told }, uTint: { value: new THREE.Vector3(...tint) } },
      vertexShader: FLURRY_VERTEX, fragmentShader: FLURRY_FRAGMENT, transparent: true, depthWrite: false,
    }))
    points.frustumCulled = false
    points.renderOrder = 20
    group.add(points)
  }
  return group
}

/** The snow that comes at whoever flies into it, and goes by at the sides. For whoever wanted no flight it is a sheet, and at one there is nothing else to see. */
export function buildGust(shared: Shared, still: boolean): THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial> {
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3))
  const gust = new THREE.Mesh(geometry, new THREE.ShaderMaterial({
    uniforms: { ...shared, uGust: { value: 0 }, uCalm: { value: still ? 1 : 0 } },
    vertexShader: 'varying vec2 vAt; void main() { vAt = position.xy; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: /* glsl */ `
${COMMON}
uniform float uGust;
uniform float uCalm;
varying vec2 vAt;
void main() {
  float r = length(vAt), round = atan(vAt.y, vAt.x) * 5.09296; // the texture comes back to its beginning every 32
  float near = noise(vec2(round * 2.0, 1.6 / (r + 0.12) + uTime * 9.0)), far = noise(vec2(round * 5.0 + 3.0, 2.6 / (r + 0.2) + uTime * 6.0));
  float n = mix(0.6 * near + 0.4 * far, 0.5, uCalm);
  vec3 color = mix(uFogFar * 1.5, uSkyLight * vec3(2.38, 2.07, 1.75), 0.25 + 0.55 * n);
  gl_FragColor = vec4(color, smoothstep(0.0, 0.5, uGust * 1.5 - (1.0 - n) * 0.5) * mix(smoothstep(0.25, 1.3, r), 1.0, uCalm));
${OUTPUT}
}`,
    transparent: true, depthTest: false, depthWrite: false,
  }))
  gust.name = 'gust'
  gust.frustumCulled = false
  gust.renderOrder = 98
  gust.visible = false
  return gust
}

// --- Murcia, from out there -------------------------------------------------------------------
/** Of each light: where it is, how strong, and which colour: 0 sodium, 1 the white of a house. */
export function townLights({ lamps, wallList }: Pick<CityData, 'lamps' | 'wallList'>, most: number): { at: Float32Array; light: Float32Array } {
  const at: number[] = [], light: number[] = [], random = seeded(3000), streets = lamps.length / 5, walls = wallList.length / 12
  // Lamps first, all of them if there is room; windows in what is left.
  const every = Math.max(1, streets / (most * 0.6))
  for (let k = 0; k < streets; k += every) {
    const i = Math.floor(k) * 5
    at.push(lamps[i]!, 6, lamps[i + 1]!)
    light.push((0.5 + 0.5 * random()) * Math.min(every, 2), 0.35 * random())
  }
  const left = most - at.length / 3
  for (let k = 0; k < left && walls > 0; k += 1) {
    const i = Math.floor(random() * walls) * 12, t = random(), base = wallList[i + 6]!, top = wallList[i + 7]!
    // Nothing on the ground floors, and more of them the higher the house.
    if (top - base < 7 || random() * 30 > top - base) continue
    at.push(wallList[i]! + (wallList[i + 2]! - wallList[i]!) * t, base + 4 + (top - base - 5) * random(), wallList[i + 1]! + (wallList[i + 3]! - wallList[i + 1]!) * t)
    light.push(0.12 + 0.4 * random() ** 3, 0.3 + 0.7 * random())
  }
  // The great tree of the Circular, on its cone.
  for (let k = 0; k < 70; k += 1) {
    const up = random() ** 1.6, a = random() * Math.PI * 2, r = (1 - up) * GREAT_TREE.radius
    at.push(GREAT_TREE.x + Math.cos(a) * r, 2 + up * GREAT_TREE.height, GREAT_TREE.z + Math.sin(a) * r)
    light.push(0.8, 0.5)
  }
  return { at: new Float32Array(at), light: new Float32Array(light) }
}

/** Nearer than where the horizon is drawn (`../horizon.ts`), so that nothing of it goes over them. */
const DRAWN_AT = 3560
const TOWN_VERTEX = /* glsl */ `
attribute vec2 aLight;
uniform float uRatio;
uniform vec3 uSkyLight;
varying vec4 vLight;
${LAMPS_ON}
void main() {
  vec3 d = position - cameraPosition;
  float far = length(d), size = clamp(4300.0 / far, 0.6, 1.4);
  gl_Position = projectionMatrix * viewMatrix * vec4(cameraPosition + d * (${DRAWN_AT.toFixed(1)} / far), 1.0);
  gl_PointSize = (size * 0.8 + 0.6) * uRatio;
  vLight = vec4(mix(vec3(1.0, 0.50, 0.17), vec3(0.95, 0.80, 0.58), aLight.y), aLight.x * size * exp(-far * 0.00012) * 0.62 * lampsOn());
}
`
const TOWN_FRAGMENT = /* glsl */ `
varying vec4 vLight;
void main() {
  gl_FragColor = vec4(vLight.rgb, vLight.a * smoothstep(1.0, 0.25, length(gl_PointCoord - 0.5) * 2.0));
${OUTPUT}
}
`
/** The tower of the cathedral, by storeys: half of what each is across, and from where to where. The belfry looks like a lantern at that distance. */
const TOWER = [[9.4, 0, 28, 0.55], [8.2, 28, 46, 0.8], [6.8, 46, 60, 1], [5.7, 60, 73, 1.25], [4.4, 73, 82, 0.8], [2.6, 82, 88, 0.7], [1.1, 88, 95, 0.6]] as const
const TOWER_VERTEX = /* glsl */ `
attribute vec2 aGlow;
varying vec2 vGlow;
void main() {
  vGlow = aGlow;
  vec3 d = position - cameraPosition;
  gl_Position = projectionMatrix * viewMatrix * vec4(cameraPosition + d * (${(DRAWN_AT - 20).toFixed(1)} / length(d)), 1.0);
}
`
const TOWER_FRAGMENT = /* glsl */ `
uniform vec3 uFogFar;
uniform vec3 uSkyLight;
varying vec2 vGlow;
${LAMPS_ON}
void main() {
  // Lit from its foot storey by storey, each brighter below than above; by day, stone.
  gl_FragColor = vec4(mix(mix(uSkyLight * vec3(0.62, 0.52, 0.40), vec3(0.92, 0.60, 0.27) * vGlow.x * (1.0 - 0.45 * vGlow.y), lampsOn()), uFogFar, 0.28), 1.0);
${OUTPUT}
}
`
export function buildTown(data: CityData, { sky }: Materials, small: boolean): THREE.Group {
  const group = new THREE.Group(), { at, light } = townLights(data, small ? 5200 : 11000), { uFogFar, uSkyLight } = sky.uniforms as Record<string, THREE.IUniform>
  const lamps = new THREE.BufferGeometry()
  lamps.setAttribute('position', new THREE.BufferAttribute(at, 3))
  lamps.setAttribute('aLight', new THREE.BufferAttribute(light, 2))
  const uRatio = { value: 1 }, points = new THREE.Points(lamps, new THREE.ShaderMaterial({ uniforms: { uRatio, uSkyLight: uSkyLight! }, vertexShader: TOWN_VERTEX, fragmentShader: TOWN_FRAGMENT, transparent: true, depthWrite: false }))
  points.onBeforeRender = (renderer) => { uRatio.value = renderer.getPixelRatio() }
  const position: number[] = [], glow: number[] = [], index: number[] = []
  for (const [half, low, high, power] of TOWER) for (const [u0, v0, u1, v1, side] of [[-1, 1, 1, 1, 1], [1, 1, 1, -1, 0.7], [1, -1, -1, -1, 0.95], [-1, -1, -1, 1, 0.8]] as const) {
    const from = position.length / 3
    for (const [u, v, y, t] of [[u0, v0, low, 0], [u1, v1, low, 0], [u1, v1, high, 1], [u0, v0, high, 1]] as const) {
      const [x, z] = outdoors(u * half, v * half)
      position.push(x, y, z)
      glow.push(power * side, t)
    }
    index.push(from, from + 1, from + 2, from, from + 2, from + 3)
  }
  const tower = new THREE.BufferGeometry()
  tower.setAttribute('position', new THREE.Float32BufferAttribute(position, 3))
  tower.setAttribute('aGlow', new THREE.Float32BufferAttribute(glow, 2))
  tower.setIndex(index)
  const cathedral = new THREE.Mesh(tower, new THREE.ShaderMaterial({ uniforms: { uFogFar: uFogFar!, uSkyLight: uSkyLight! }, vertexShader: TOWER_VERTEX, fragmentShader: TOWER_FRAGMENT, transparent: true, depthWrite: false }))
  for (const one of [points, cathedral]) {
    one.frustumCulled = false
    // Over the plain and its lamps (`../horizon.ts`).
    one.renderOrder = one === points ? 6.8 : 6.85
    group.add(one)
  }
  return group
}
