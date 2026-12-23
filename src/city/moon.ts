/** The moon as it is tonight. The loading screen has her too, so she hangs before the curtain goes up; the rest of the sky comes later. */
import * as THREE from 'three'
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

/** Hangs her in the sky's material and answers which way she is. An upright picture is `tall`. */
export function hangMoon(sky: THREE.ShaderMaterial, tall: boolean): THREE.Vector3 {
  // Where the full moon of late December is a while after coming up, and where no word of the town crosses it in the whole flight.
  // An upright picture has more sky and has it higher, and shows less of it to the sides.
  const moon = tall ? towards(54, 6.2) : towards(62, 3.45), right = new THREE.Vector3().crossVectors(moon, new THREE.Vector3(0, 1, 0)).normalize(), north = new THREE.Vector3().crossVectors(right, moon)
  // Coming up it still lies on its side.
  const lean = 46 * RAD, east = right.clone().multiplyScalar(Math.cos(lean)).addScaledVector(north, Math.sin(lean))
  north.multiplyScalar(Math.cos(lean)).addScaledVector(right, -Math.sin(lean))
  // Tonight's phase; on the nights that would leave the sky without it, it stays at its half.
  const age = Math.max(0.24, Math.min(0.76, moonAge(new Date()))) * Math.PI * 2, map = paintMoon()
  Object.assign(sky.uniforms, {
    uMoon: { value: moon }, uMoonEast: { value: east }, uMoonNorth: { value: north }, uMoonMap: { value: map },
    uMoonSun: { value: new THREE.Vector4(Math.sin(age), 0, -Math.cos(age), 0.35 + 0.65 * (0.5 - 0.5 * Math.cos(age))) },
  })
  sky.addEventListener('dispose', () => map.dispose())
  return moon
}
