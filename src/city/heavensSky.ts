/** The moon as it is tonight, the stars that a city sees in December, and a storm far behind the sierras. */
import * as THREE from 'three'
import type { ExtraHost } from './extra'
import { BOLT_FRAGMENT, BOLT_VERTEX, RIM, STAR_FRAGMENT, STAR_VERTEX } from './heavensShader'
import { seeded } from './shape'

const RAD = Math.PI / 180
/** East, up, south, as the city has them. */
const towards = (bearing: number, height: number): THREE.Vector3 =>
  new THREE.Vector3(Math.sin(bearing * RAD) * Math.cos(height * RAD), Math.sin(height * RAD), -Math.cos(bearing * RAD) * Math.cos(height * RAD))

const NEW_MOON = Date.UTC(2000, 0, 6, 18, 14), MONTH = 29.530588 * 86_400_000
/** How far round its month the moon is: 0 new, 0.5 full. */
export const moonAge = (now: Date): number => (((now.getTime() - NEW_MOON) / MONTH) % 1 + 1) % 1

/** Plains of the near side: degrees east and north, and how wide. */
const SEAS: readonly (readonly [number, number, number])[] = [
  [-17, 33, 19], [-30, 40, 11], [18, 27, 11.5], [31, 9, 14], [22, 14, 9], [39, 1, 8], [59, 17, 7.5], [51, -5, 9], [54, -13, 6], [35, -15, 5.5],
  [-17, -20, 11], [-8, -13, 7], [-39, -24, 7], [-54, 24, 15], [-50, 8, 15], [-42, -6, 12], [-58, 40, 10], [-31, 8, 11], [-24, -9, 9], [4, 13, 5], [2, 2, 5],
  [-40, 55, 6], [-27, 58, 6], [-13, 59, 6], [1, 58, 6], [15, 56, 6], [28, 53, 6], [-68, -5, 3], [87, 13, 4],
]
/** Young craters, white: degrees, how wide, how bright. */
const SPLASHES: readonly (readonly [number, number, number, number])[] = [[-11, -43, 6, 0.3], [-20, 10, 4, 0.3], [-38, 8, 2.6, 0.26], [-47, 24, 2, 0.34], [47, 16, 2, 0.22]]

function paintMoon(size = 128): THREE.DataTexture {
  const on = (east: number, north: number): THREE.Vector3 => new THREE.Vector3(Math.sin(east * RAD) * Math.cos(north * RAD), Math.sin(north * RAD), Math.cos(east * RAD) * Math.cos(north * RAD))
  const seas = SEAS.map(([e, n, r]) => ({ at: on(e, n), r: r * RAD, edge: Math.cos(r * RAD * 1.68) })), splashes = SPLASHES.map(([e, n, r, k]) => ({ at: on(e, n), r: r * RAD, k }))
  const grid = Float32Array.from({ length: 4096 }, seeded(1969))
  const rough = (x: number, y: number, z: number): number => {
    const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = x - i, g = y - j, h = z - k
    const at = (a: number, b: number, c: number): number => grid[((i + a) * 31 + (j + b) * 57 + (k + c) * 113) & 4095]!
    const row = (b: number, c: number): number => at(0, b, c) + (at(1, b, c) - at(0, b, c)) * f
    const low = row(0, 0) + (row(1, 0) - row(0, 0)) * g, high = row(0, 1) + (row(1, 1) - row(0, 1)) * g
    return low + (high - low) * h - 0.5
  }
  const map = new Uint8Array(size * size), p = new THREE.Vector3()
  for (let j = 0; j < size; j += 1) for (let i = 0; i < size; i += 1) {
    let x = ((i + 0.5) / size) * 2 - 1, y = ((j + 0.5) / size) * 2 - 1
    const r = Math.hypot(x, y)
    // Past the edge it goes on, so that small copies of it do not darken there.
    if (r > 0.995) { x *= 0.995 / r; y *= 0.995 / r }
    p.set(x, y, Math.sqrt(1 - x * x - y * y))
    const wide = rough(p.x * 5 + 40, p.y * 5 + 40, p.z * 5 + 40), fine = rough(p.x * 15 + 90, p.y * 15 + 90, p.z * 15 + 90)
    // Lava ran from one into the next: their edges add up, and the relief breaks them.
    let sea = 0
    for (const { at, r: reach, edge } of seas) {
      const near = p.dot(at)
      if (near > edge) sea += Math.max(0, 1 - (Math.acos(Math.min(1, near)) / reach / 1.68) ** 2) ** 2
    }
    sea = Math.max(0, Math.min(1, (sea + wide * 0.75 + fine * 0.55 - 0.42) / 0.5))
    let light = 0.9 + wide * 0.14 + fine * 0.2 - sea * (0.4 + wide * 0.3)
    for (const { at, r: reach, k } of splashes) light += k * Math.exp(-((Math.acos(Math.min(1, p.dot(at))) / reach) ** 2) * 0.8)
    map[j * size + i] = Math.max(0, Math.min(255, light * 215))
  }
  const texture = new THREE.DataTexture(map, size, size, THREE.RedFormat)
  texture.magFilter = THREE.LinearFilter
  texture.minFilter = THREE.LinearMipmapLinearFilter
  texture.generateMipmaps = true
  texture.needsUpdate = true
  return texture
}

/** Hours, degrees and magnitude of the ones that anybody could name. */
const NAMED = [
  5.9, 7, 0.5, 5.2, -8, 0.1, 5.4, 6, 1.6, 5.7, -2, 1.8, 5.6, -1.2, 1.7, 5.5, -0.3, 2.2, 5.8, -10, 2.1, 4.6, 16, 0.9, 5.4, 29, 1.6, 3.79, 24, 2.2,
  5.3, 46, 0.1, 6, 45, 1.9, 6, 37, 2.6, 7.6, 32, 1.5, 7.8, 28, 1.1, 6.6, 16, 1.9, 3.4, 50, 1.8, 3.1, 41, 2.1,
  0.7, 56, 2.2, 0.1, 59, 2.3, 0.9, 61, 2.2, 1.4, 60, 2.7, 1.9, 64, 3.3, 0.1, 29, 2.1, 1.2, 36, 2.1, 2.1, 42, 2.1, 23.1, 15, 2.5, 23.1, 28, 2.4, 0.2, 15, 2.8,
  11.1, 62, 1.8, 11, 56, 2.4, 11.9, 54, 2.4, 12.3, 57, 3.3, 12.9, 56, 1.8, 13.4, 55, 2.2, 13.8, 49, 1.9, 2.5, 89, 2, 14.8, 74, 2.1,
  20.7, 45, 1.2, 20.4, 40, 2.2, 20.8, 34, 2.5, 18.6, 39, 0, 19.8, 9, 0.8, 2.1, 23, 2,
]
/** Half past seven on a night of Christmas: the Twins coming up in the north east, where the moon is these days. */
const SIDEREAL = 0.6, LATITUDE = 37.98 * RAD

function starField(): THREE.BufferGeometry {
  const random = seeded(1225), at: number[] = [], look: number[] = []
  const star = (x: number, y: number, z: number, magnitude: number): void => {
    if (y < 0.012) return
    const bright = 1.5 * 10 ** (-0.2 * magnitude), warm = random()
    at.push(x, y, z)
    look.push(bright * (0.86 + 0.14 * warm), bright * 0.93, bright * (1.06 - 0.24 * warm), random())
  }
  for (let i = 0; i < NAMED.length; i += 3) {
    const turn = (SIDEREAL - NAMED[i]!) * 15 * RAD, height = NAMED[i + 1]! * RAD
    const s = Math.sin(height), c = Math.cos(height)
    star(-c * Math.sin(turn), Math.sin(LATITUDE) * s + Math.cos(LATITUDE) * c * Math.cos(turn), -(Math.cos(LATITUDE) * s - Math.sin(LATITUDE) * c * Math.cos(turn)), NAMED[i + 2]!)
  }
  for (let i = 0; i < 620; i += 1) {
    const y = random(), a = random() * Math.PI * 2, r = Math.sqrt(1 - y * y)
    star(Math.cos(a) * r, y, Math.sin(a) * r, 3 + 1.7 * Math.sqrt(random()))
  }
  const field = new THREE.BufferGeometry()
  field.setAttribute('position', new THREE.Float32BufferAttribute(at, 3))
  field.setAttribute('aStar', new THREE.Float32BufferAttribute(look, 4))
  return field
}

/** Light added over what is there. With no `transparent`, so that it is drawn with the sky and the sierras hide it. */
export const ADDED = { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, depthWrite: false } as const

export function hangSky({ shared, materials, still, tall }: ExtraHost) {
  // Where the full moon of late December is a while after coming up, and where no word of the town crosses it in the whole flight.
  // An upright picture has more sky, and has it higher.
  const moon = towards(62, tall ? 6.2 : 3.45), right = new THREE.Vector3().crossVectors(moon, new THREE.Vector3(0, 1, 0)).normalize(), north = new THREE.Vector3().crossVectors(right, moon)
  // Coming up it still lies on its side.
  const lean = 46 * RAD, east = right.clone().multiplyScalar(Math.cos(lean)).addScaledVector(north, Math.sin(lean))
  north.multiplyScalar(Math.cos(lean)).addScaledVector(right, -Math.sin(lean))
  // Tonight's phase; on the nights that would leave the sky without it, it stays at its half.
  const age = Math.max(0.24, Math.min(0.76, moonAge(new Date()))) * Math.PI * 2, map = paintMoon()
  const strike = new THREE.Vector4(0, 1, 0, 0)
  Object.assign(materials.sky.uniforms, {
    uMoon: { value: moon }, uMoonEast: { value: east }, uMoonNorth: { value: north }, uMoonMap: { value: map },
    uMoonSun: { value: new THREE.Vector4(Math.sin(age), 0, -Math.cos(age), 0.35 + 0.65 * (0.5 - 0.5 * Math.cos(age))) },
    uStrike: { value: strike },
  })
  const stars = new THREE.Points(starField(), new THREE.ShaderMaterial({
    ...ADDED, vertexShader: STAR_VERTEX, fragmentShader: STAR_FRAGMENT, uniforms: { ...shared, uMoon: { value: moon }, uTwinkle: { value: still ? 0 : 1 } },
  }))
  stars.frustumCulled = false
  stars.matrixAutoUpdate = false
  stars.renderOrder = 5.2
  // The city throws away the geometry it finds in the scene; the map goes with it.
  stars.geometry.addEventListener('dispose', () => map.dispose())
  return { moon, stars, strike }
}

/** What the lightning gives off `t` seconds after it starts: two strokes, never three, and never closer than half a second. */
export function flash(t: number, gap: number, second: number): number {
  const stroke = (s: number): number => (s < 0 ? 0 : Math.min(1, s / 0.045) * (0.8 * Math.exp(-s * 9) + 0.2 * Math.exp(-s * 2.4)))
  return stroke(t) + second * stroke(t - Math.max(0.55, gap))
}

const MOST = 220
/** A bolt drawn anew each time: a channel that breaks in two again and again, and its branches. */
export function buildBolt() {
  const geometry = new THREE.BufferGeometry(), position = new Float32Array(MOST * 18), edge = new Float32Array(MOST * 12)
  geometry.setAttribute('position', new THREE.BufferAttribute(position, 3).setUsage(THREE.DynamicDrawUsage))
  geometry.setAttribute('aEdge', new THREE.BufferAttribute(edge, 2).setUsage(THREE.DynamicDrawUsage))
  const power = { value: 0 }
  const mesh = new THREE.Mesh(geometry, new THREE.ShaderMaterial({ ...ADDED, side: THREE.DoubleSide, vertexShader: BOLT_VERTEX, fragmentShader: BOLT_FRAGMENT, uniforms: { uPower: power } }))
  mesh.frustumCulled = false
  mesh.matrixAutoUpdate = false
  mesh.visible = false
  mesh.renderOrder = 5.4
  type Spot = readonly [number, number]
  return {
    mesh, power,
    /** From the clouds to behind the sierras, `way` round the horizon (radians from the north). */
    draw(way: number, random: () => number): void {
      const top = 0.085 + random() * 0.06
      let used = 0
      const segment = (a: Spot, b: Spot, wide: number, strength: number): void => {
        if (used >= MOST) return
        const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, ox = (-dy / l) * wide, oy = (dx / l) * wide
        const corner = ([x, y]: Spot, s: number, k: number): void => {
          const angle = way + x + ox * s, i = used * 6 + k
          position.set([Math.sin(angle) * RIM, (y + oy * s) * RIM, -Math.cos(angle) * RIM], i * 3)
          edge.set([s, strength * Math.min(1, 0.1 + (top - y) * 45)], i * 2)
        }
        ;([[a, -1], [a, 1], [b, 1], [a, -1], [b, 1], [b, -1]] as const).forEach(([p, s], k) => corner(p, s, k))
        used += 1
      }
      const crack = (a: Spot, b: Spot, depth: number, wide: number, strength: number, forks: number): void => {
        if (depth === 0) { segment(a, b, wide, strength); return }
        const long = Math.hypot(b[0] - a[0], b[1] - a[1]), t = 0.35 + random() * 0.3
        const middle: Spot = [a[0] + (b[0] - a[0]) * t + (random() - 0.5) * long * 0.36, a[1] + (b[1] - a[1]) * t + (random() - 0.5) * long * 0.12]
        crack(a, middle, depth - 1, wide, strength, forks)
        if (forks > 0 && depth > 1 && random() < 0.62) {
          const s = random() < 0.5 ? -1 : 1, reach = long * (0.35 + random() * 0.4)
          crack(middle, [middle[0] + s * reach * (0.5 + random() * 0.4), middle[1] - reach * (0.5 + random() * 0.5)], Math.min(3, depth), wide * 0.6, strength * 0.42, forks - 1)
        }
        crack(middle, b, depth - 1, wide * 0.94, strength, forks)
      }
      crack([(random() - 0.5) * 0.05, top], [(random() - 0.5) * 0.06, -0.03], 5, 0.0032, 1, 2)
      geometry.setDrawRange(0, used * 6)
      geometry.getAttribute('position').needsUpdate = true
      geometry.getAttribute('aEdge').needsUpdate = true
    },
  }
}
