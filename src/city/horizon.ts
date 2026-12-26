/**
 * What closes Murcia all round: Espuña, Ricote and La Pila far behind the plain, Orihuela and Callosa to the north east,
 * and in front of them the rock of Monteagudo and the sierra of the south, which have files of their own. Everything keeps
 * its own bearing, distance and height as seen from the cathedral; it is drawn nearer than it is, and as much smaller, so
 * that the camera reaches it.
 */
import * as THREE from 'three'
import { COMMON, OUTPUT } from './glsl'
import type { Shared } from './materials'
import { raiseMonteagudo } from './monteagudo'
import { dusky } from './nightSky'
import { ahead, inRuns } from './seen'
import { buildSierra, PLAIN_AIR, sierraLamps } from './sierra'
import { groundAt } from './sierraRelief'
import type { Turns } from './turns'

/** Bearing from the north in degrees, half its width, and metres over the city. */
type Peak = readonly [bearing: number, spread: number, height: number]
interface Range { distance: number; peaks: readonly Peak[]; rough: number }
const RANGES: readonly Range[] = [
  { distance: 31000, rough: 0.14, peaks: [[252, 9, 1540], [240, 9, 900], [266, 9, 880], [304, 9, 1080], [320, 10, 700], [344, 8, 1220], [2, 10, 640], [22, 10, 560], [37, 8, 800], [286, 9, 640]] },
  { distance: 21000, rough: 0.2, peaks: [[50.5, 5, 590], [46, 4, 380], [56.5, 3.2, 520], [62, 3, 250], [350, 7, 260], [330, 9, 230], [312, 8, 300]] },
]
/** Where they are drawn: inside what the camera reaches, past the last house. */
export const DRAWN_AT = 3700
const COLUMNS = 900
/** Of them, how many are asked for together: what the eye has at its back is not. */
const PIECE = 30

const wave = (x: number, seed: number): number => {
  const i = Math.floor(x), t = x - i, s = t * t * (3 - 2 * t)
  const at = (n: number): number => { const v = Math.sin((((n % 9973) + 9973) % 9973) * 127.1 + seed * 311.7) * 43758.5453; return v - Math.floor(v) }
  return at(i) + (at(i + 1) - at(i)) * s
}
/** The skyline of a range at a bearing. */
function heightAt({ peaks, rough }: Range, bearing: number, seed: number): number {
  let height = 0 // the cube of it, so that neighbours merge into one ridge
  for (const [at, spread, top] of peaks) {
    const away = Math.abs(((bearing - at + 540) % 360) - 180) / spread
    // Old, worn sierras: broad shoulders, no needles.
    height += (top * Math.exp(-away * away * 1.15)) ** 3
  }
  height = Math.max(0, Math.cbrt(height) - 24)
  const crags = (wave(bearing * 0.55, seed) - 0.5) * 0.9 + (wave(bearing * 1.7, seed + 3) - 0.5) * 0.42 + (wave(bearing * 5.9, seed + 5) - 0.5) * 0.2 + (wave(bearing * 19, seed + 7) - 0.5) * 0.09
  return height * (1 + crags * rough * 1.6)
}

/**
 * The breath of the plain lit by the moon, `d` being which way one looks. The sky has her light down to the very line of the horizon (`SKY_FRAGMENT`),
 * and from high up, with no sierra before it, that line was a cut: this goes on with the same light under it, and lets it go. Not from where the
 * city opens, that has the sierras before her.
 */
const MOONLIT = /* glsl */ `
uniform vec3 uMoon;
uniform vec4 uMoonSun;
vec3 moonlit(vec3 d) {
  float off = distance(d, uMoon);
  return vec3(0.78, 0.83, 0.95) * uMoonSun.w * (0.19 * exp(-off * 34.0) + 0.042 * exp(-off * 9.0)) * exp(min(d.y, 0.0) * 22.0) * smoothstep(170.0, 300.0, cameraPosition.y);
}
`

const VERTEX = /* glsl */ `
attribute vec4 aFar; // way east, way south, distance, metres over the city
attribute float aTop; // the skyline over this point
varying vec4 vFar;
varying vec2 vWay;
void main() {
  float k = ${DRAWN_AT.toFixed(1)} / aFar.z;
  // The ring goes with the eye, and its heights with how high the eye is.
  vec3 p = cameraPosition + vec3(aFar.x * ${DRAWN_AT.toFixed(1)}, (aFar.w - cameraPosition.y) * k, aFar.y * ${DRAWN_AT.toFixed(1)});
  vFar = vec4(aTop, aFar.w, aFar.z, 0.0);
  vWay = aFar.xy;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}
`
const FRAGMENT = /* glsl */ `
${COMMON}
varying vec4 vFar;
varying vec2 vWay;
${MOONLIT}
void main() {
  float top = vFar.x, y = vFar.y, far = vFar.z;
  float along = atan(vWay.x, -vWay.y) * far;
  // Gullies run down from the crest: one side of each takes the last light, the other the night.
  vec2 q0 = vec2(along + y * 0.55, y * 1.15) * 0.0021;
  float a = fbm(q0) * 0.7 + fbm(q0 * 3.1 + 5.0) * 0.3, b = fbm(q0 + vec2(0.16, 0.05)) * 0.7 + fbm(q0 * 3.1 + vec2(5.3, 5.1)) * 0.3;
  float side = clamp((a - b) * 5.0, -1.0, 1.0);
  vec3 rock = ${dusky(0.02, 0.027, 0.047)} * (1.0 + 0.5 * side);
  float white = smoothstep(150.0, 620.0, y + (a - 0.5) * 520.0) * uSnow;
  vec3 color = mix(rock, ${dusky(0.098, 0.122, 0.188)} * (1.0 + 0.4 * side), white * 0.75);
  float haze = 1.0 - exp(-far / 15000.0);
  // The foot is lost in the breath of the plain.
  float foot = exp(-max(y, 0.0) * 0.014);
  haze = mix(haze, 1.0, foot);
  gl_FragColor = vec4(mix(color, uFogFar, haze) + moonlit(normalize(vec3(vWay.x, (y - cameraPosition.y) / far, vWay.y))) * foot, 1.0);
${OUTPUT}
}
`

const PLAIN_VERTEX = /* glsl */ `
varying vec3 vRay;
void main() {
  vRay = position;
  gl_Position = projectionMatrix * viewMatrix * vec4(cameraPosition + position * ${DRAWN_AT.toFixed(1)}, 1.0);
}
`
const PLAIN_FRAGMENT = /* glsl */ `
${COMMON}
uniform sampler2D uTowns;
varying vec3 vRay;
${MOONLIT}
void main() {
  vec3 d = normalize(vRay);
  d.y = min(d.y, -0.0004);
  vec2 p = cameraPosition.xz + d.xz * (cameraPosition.y / -d.y);
  float far = length(p), away = distance(p, cameraPosition.xz);
  float town = texture2D(uTowns, p / ${(2 * 14000).toFixed(1)} + 0.5).r * step(far, 13500.0);
  // Orchards, and fields under the snow between them.
  vec3 field = mix(${dusky(0.03, 0.038, 0.048)}, ${dusky(0.084, 0.105, 0.158)}, smoothstep(0.40, 0.60, fbm(p * 0.005) * 0.4 + fbm(p * 0.023) * 0.6) * uSnow);
  vec3 color = mix(field, uFogFar, 1.0 - exp(-away * ${PLAIN_AIR}));
  color += vec3(0.050, 0.030, 0.016) * town * exp(-away * 0.00016) + moonlit(d);
  gl_FragColor = vec4(color, 1.0);
${OUTPUT}
}
`
/** The towns of the vega: kilometres east and south of the cathedral, and how far each spreads. */
const TOWNS: readonly (readonly [number, number, number])[] = [
  [2.2, -0.9, 0.7], [2.7, -3.7, 0.55], [0.65, -4.2, 0.7], [-0.9, -3.7, 0.6], [1, -2.7, 0.55], [-2.3, -2.6, 0.8], [-4.3, -1.9, 0.6], [-5.8, -1.2, 0.5],
  [-7.8, 1.6, 1.1], [-7.3, -7.8, 1.3], [-2.9, 5, 0.9], [-0.88, 4.75, 0.8], [0.04, 4.7, 0.5], [1.55, 4.4, 0.55], [3.35, 3.1, 0.6], [5.1, 1, 0.8], [7.3, 0.4, 0.6],
  [8.2, -3.2, 0.6], [7, -8.7, 0.8], [-1.6, 2.4, 0.6], [0.5, 2.1, 0.7], [3.6, 1.6, 0.5], [2.4, 2.9, 0.4], [-4.4, 2.6, 0.5], [5.2, -2.2, 0.45], [12.4, -8.8, 1.2],
]
function townMap(): THREE.DataTexture {
  const n = 256, map = new Uint8Array(n * n), at = (i: number): number => ((i + 0.5) / n - 0.5) * 28
  // The glow of a town is what it is across times what it is down: two short lists for each, instead of a power in every point of the map.
  const glow = TOWNS.map(([x, z, r]) => [x, z].map((middle) => Float64Array.from({ length: n }, (_, i) => Math.exp(-((at(i) - middle) ** 2 / (r * r)) * 1.6))) as [Float64Array, Float64Array])
  for (let j = 0; j < n; j += 1) for (let i = 0; i < n; i += 1) {
    const x = at(i), z = at(j)
    let sum = 0
    for (const [across, down] of glow) sum += across[i]! * down[j]!
    // Between them the huerta is never quite dark: a lane, a house, a lane.
    sum = Math.min(1, sum + 0.07 * Math.max(0, 1 - Math.hypot(x, z) / 9))
    map[j * n + i] = Math.round(sum * 255)
  }
  const texture = new THREE.DataTexture(map, n, n, THREE.RedFormat)
  texture.minFilter = texture.magFilter = THREE.LinearFilter
  texture.needsUpdate = true
  return texture
}

const LAMPS_VERTEX = /* glsl */ `
attribute vec3 aLamp; // how strong, which kind, and 1 if it is the red light of an aerial
uniform float uRatio;
varying vec4 vLamp;
void main() {
  vec3 d = position - cameraPosition;
  float far = length(d);
  gl_Position = projectionMatrix * viewMatrix * vec4(cameraPosition + d * (${(DRAWN_AT - 55).toFixed(1)} / far), 1.0);
  float size = clamp(3800.0 / far, 0.55, 1.5);
  gl_PointSize = (size * 0.8 + 0.7 + aLamp.z) * uRatio;
  vLamp = vec4(mix(mix(vec3(1.0, 0.47, 0.15), vec3(0.85, 0.74, 0.58), step(0.82, aLamp.y)), vec3(1.0, 0.07, 0.04), aLamp.z), aLamp.x * size * exp(-far * 0.00013));
}
`
const LAMPS_FRAGMENT = /* glsl */ `
varying vec4 vLamp;
void main() {
  float r = length(gl_PointCoord - 0.5) * 2.0;
  gl_FragColor = vec4(vLamp.rgb, vLamp.a * smoothstep(1.0, 0.25, r));
${OUTPUT}
}
`
/** The lamps of the vega: streets in every town, a string along each road between two of them, a farm here and there. */
function* lampField(): Turns<THREE.BufferGeometry> {
  let seed = 7
  const random = (): number => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }
  const at: number[] = [], light: number[] = []
  const lamp = (x: number, z: number, strength: number): void => {
    // Where the city is modelled it has its own.
    if (x > -1700 && x < 1500 && z > -1560 && z < 1640) return
    const y = z > 2600 ? groundAt(x, z) : 0
    // Nobody lives up there.
    if (y > 90) return
    at.push(x, y + 5, z)
    light.push(strength * (0.55 + random() * 0.6), random(), 0)
  }
  const string = (ax: number, az: number, bx: number, bz: number, gap: number, strength: number): void => {
    const long = Math.hypot(bx - ax, bz - az), n = Math.floor(long / gap), bow = (random() - 0.5) * Math.min(long * 0.05, 90), bends = 2 + random() * 3
    for (let i = 0; i <= n; i += 1) {
      const t = i / Math.max(n, 1), off = Math.sin(t * Math.PI * bends) * bow + (random() - 0.5) * 6
      // Trees, houses and dead bulbs break every string.
      if (random() < 0.3) continue
      lamp(ax + (bx - ax) * t - ((bz - az) / long) * off, az + (bz - az) * t + ((bx - ax) / long) * off, strength)
    }
  }
  for (const [x, z, r] of TOWNS) {
    const turn = random() * Math.PI
    for (let i = 0; i < 14 + r * 26; i += 1) {
      const a = turn + (i % 2) * Math.PI * 0.5 + (random() - 0.5) * 0.3, long = (0.35 + random() * 0.9) * r * 620
      const g = Math.sqrt(random()) * r * 620, b = random() * Math.PI * 2, cx = x * 1000 + Math.cos(b) * g, cz = z * 1000 + Math.sin(b) * g
      string(cx - Math.cos(a) * long * 0.5, cz - Math.sin(a) * long * 0.5, cx + Math.cos(a) * long * 0.5, cz + Math.sin(a) * long * 0.5, 30, 0.62)
    }
    // To the city, and to its nearest neighbour.
    string(x * 1000, z * 1000, 0, 0, 85, 0.34)
    const near = TOWNS.filter((town) => town[0] !== x).sort((p, q) => Math.hypot(p[0] - x, p[1] - z) - Math.hypot(q[0] - x, q[1] - z))[0]!
    string(x * 1000, z * 1000, near[0] * 1000, near[1] * 1000, 85, 0.3)
    yield
  }
  for (let i = 0; i < 1500; i += 1) {
    const a = random() * Math.PI * 2, far = 1700 + random() * 7000
    lamp(Math.cos(a) * far, Math.sin(a) * far, 0.34)
  }
  yield
  for (const [x, y, z, strength, red] of sierraLamps()) {
    at.push(x, y, z)
    light.push(strength, 0, red)
  }
  const field = new THREE.BufferGeometry()
  field.setAttribute('position', new THREE.Float32BufferAttribute(at, 3))
  field.setAttribute('aLamp', new THREE.Float32BufferAttribute(light, 3))
  return field
}

/** Which way the moon is and how much she lights, as the sky has them. */
export type Moon = Record<'uMoon' | 'uMoonSun', THREE.IUniform>

/** `sierra`: the one of the south, behind the visitor when the city opens. */
export function* buildHorizon(shared: Shared, { uMoon, uMoonSun }: Moon, small = false): Turns<{ group: THREE.Group; sierra: () => Turns<THREE.Group> }> {
  const group = new THREE.Group()
  group.name = 'horizon'
  const far: number[] = [], top: number[] = [], index: number[] = [], pieces: { from: number; to: number; ways: number[] }[] = []
  for (const [r, range] of RANGES.entries()) {
    for (let i = 0; i <= COLUMNS; i += 1) {
      if (i % 100 === 99) yield
      const bearing = (i / COLUMNS) * 360, a = (bearing * Math.PI) / 180, height = heightAt(range, bearing % 360, r * 13)
      const at = far.length / 4
      for (const y of [0, height * 0.4, height]) { far.push(Math.sin(a), -Math.cos(a), range.distance, y); top.push(height) }
      if (i % PIECE === 0) pieces.push({ from: index.length, to: index.length, ways: [] })
      const piece = pieces[pieces.length - 1]!
      for (const one of i % PIECE || !i ? [piece] : [piece, pieces[pieces.length - 2]!]) one.ways.push(Math.sin(a), -0.05, -Math.cos(a), Math.sin(a), height / range.distance, -Math.cos(a))
      if (i === COLUMNS || height < 2) continue
      index.push(at, at + 3, at + 4, at, at + 4, at + 1, at + 1, at + 4, at + 5, at + 1, at + 5, at + 2)
      piece.to = index.length
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(top.length * 3), 3))
  geometry.setAttribute('aFar', new THREE.Float32BufferAttribute(far, 4))
  geometry.setAttribute('aTop', new THREE.Float32BufferAttribute(top, 1))
  geometry.setIndex(new THREE.Uint32BufferAttribute(index, 1))
  // After the sky and before anything transparent; it hides behind every house without hiding any.
  const add = (shape: THREE.BufferGeometry, vertexShader: string, fragmentShader: string, order: number, own: Record<string, THREE.IUniform> = {}): THREE.Mesh => {
    const mesh = new THREE.Mesh(shape, new THREE.ShaderMaterial({ uniforms: { ...shared, ...own }, vertexShader, fragmentShader, side: THREE.DoubleSide, depthWrite: false }))
    mesh.frustumCulled = false
    mesh.matrixAutoUpdate = false
    mesh.renderOrder = order
    group.add(mesh)
    return mesh
  }
  const ring: number[] = [], seam: number[] = []
  for (let i = 0; i <= 72; i += 1) {
    const a = (i / 72) * Math.PI * 2
    ring.push(Math.sin(a), 0, -Math.cos(a), Math.sin(a), -0.5, -Math.cos(a))
    if (i < 72) seam.push(i * 2, i * 2 + 1, i * 2 + 3, i * 2, i * 2 + 3, i * 2 + 2)
  }
  const plain = new THREE.BufferGeometry()
  plain.setAttribute('position', new THREE.Float32BufferAttribute(ring, 3))
  plain.setIndex(seam)
  yield
  const uTowns = { value: townMap() }
  yield
  add(plain, PLAIN_VERTEX, PLAIN_FRAGMENT, 6, { uTowns, uMoon, uMoonSun })
  inRuns(add(geometry, VERTEX, FRAGMENT, 6.5, { uMoon, uMoonSun }), (renderer, camera, runs) => {
    let used = 0
    for (const { from, to, ways } of pieces) {
      if (from === to || !ahead(renderer, camera, ways)) continue
      if (used && runs[used - 1] === from) runs[used - 1] = to
      else { runs[used] = from; runs[used + 1] = to; used += 2 }
    }
    return used
  })
  const lamps = new THREE.Points(yield* lampField(), new THREE.ShaderMaterial({ uniforms: { uRatio: { value: 1 } }, vertexShader: LAMPS_VERTEX, fragmentShader: LAMPS_FRAGMENT, transparent: true, depthWrite: false }))
  lamps.frustumCulled = false
  lamps.renderOrder = 6.7
  lamps.name = 'lamps'
  // A lamp is as big on a phone's fine screen as on any other.
  lamps.onBeforeRender = (renderer) => { (lamps.material as THREE.ShaderMaterial).uniforms['uRatio']!.value = renderer.getPixelRatio() }
  group.add(lamps)
  group.add(yield* raiseMonteagudo(shared, small))
  return { group, sierra: () => buildSierra(shared, uTowns) }
}
