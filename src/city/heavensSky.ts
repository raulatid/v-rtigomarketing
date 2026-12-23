/** The stars that a city sees in December, and a storm far behind the sierras. */
import * as THREE from 'three'
import type { ExtraHost } from './extra'
import { BOLT_FRAGMENT, BOLT_VERTEX, RIM, STAR_FRAGMENT, STAR_VERTEX } from './heavensShader'
import { seeded } from './shape'

const RAD = Math.PI / 180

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

export function hangSky({ shared, materials, still }: ExtraHost) {
  const strike = new THREE.Vector4(0, 1, 0, 0)
  materials.sky.uniforms.uStrike = { value: strike }
  const moon = materials.sky.uniforms.uMoon!.value as THREE.Vector3
  const stars = new THREE.Points(starField(), new THREE.ShaderMaterial({
    ...ADDED, vertexShader: STAR_VERTEX, fragmentShader: STAR_FRAGMENT, uniforms: { ...shared, uMoon: { value: moon }, uTwinkle: { value: still ? 0 : 1 } },
  }))
  stars.frustumCulled = false
  stars.matrixAutoUpdate = false
  stars.renderOrder = 5.2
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
