/**
 * The two towers again, stone for stone, with their lights in hand: the offices, the blue wash of the pylons
 * and the neon can be put out and brought back. At rest they are the city's own, and nobody sees the change.
 */
import * as THREE from 'three'
import { BULB_FRAGMENT, BULB_VERTEX, MONUMENT_FRAGMENT, MONUMENT_VERTEX } from '../glsl'
import { Mason } from '../landmarks/mason'
import { raise } from '../landmarks/raise'
import { fronts, neon } from '../landmarks/towersPlan'
import { twinTowers } from '../landmarks/twinTowers'
import type { VenueHost } from './venue'

/** Where along its run each piece of neon comes on: from the tip of the spire down, along the roof's edge and down the glass. */
const RUN = /* glsl */ `
uniform vec4 uFins;
uniform float uNeon;
float neonAt(vec3 p) {
  float along = min(1.0, min(distance(p.xz, uFins.xy), distance(p.xz, uFins.zw)) / 25.0);
  float order = p.y > 83.0 ? (98.0 - p.y) / 15.0 * 0.3 : p.y > 76.5 ? 0.3 + 0.3 * along : 0.6 + 0.4 * (77.3 - p.y) / 73.3;
  float past = uNeon * 1.05 - order;
  // The head of the run burns harder than what it leaves behind.
  return smoothstep(0.0, 0.015, past) * (1.0 + 1.6 * exp(-past * 22.0) * step(uNeon, 0.999));
}
`
const HANDS = /* glsl */ `
uniform float uDark; // offices under this height have gone home
uniform float uFlood;
uniform float uMirror;
uniform float uGloom; // what the night leaves of them once every light is out
uniform vec2 uCharge; // how high the charge is, and how strong
uniform float uFilled; // the pylons are blue again up to here
`

type Change = readonly [from: string, to: string]
/** Changes a shader of the city by its own words. Without the first of them it is left as it is; any other that is no longer there is passed over, and the tests say so. */
export function reword(source: string, changes: readonly Change[]): string {
  if (!source.includes(changes[0]![0])) return source
  return changes.reduce((text, [from, to]) => text.replace(from, () => to), source)
}
export const BODY_CHANGES: readonly Change[] = [
  ['void main() {', `${RUN}${HANDS}void main() {`],
  ['step(0.5, mod(pane.y, 2.0));', 'step(0.5, mod(pane.y, 2.0)) * step(uDark + hash2(pane.yy) * 5.0, vP.y);'],
  ['min(1.0, vPaint.a * 2.0)', 'min(1.0, vPaint.a * 2.0) * uMirror'],
  ['glow = vPaint.rgb * 1.5;', 'glow = vPaint.rgb * 1.5 * (vPaint.r < 0.5 ? neonAt(vP) : min(1.0, uFlood * 1.2));'],
  ['vec3 wash = vWash.rgb * vWash.rgb * 2.0;', `vec3 wash = vWash.rgb * vWash.rgb * 2.0;
  float flooded = smoothstep(0.01, 0.06, wash.b), above = vP.y - uCharge.x;
  wash *= max(uFlood, 1.0 - smoothstep(uFilled - 2.0, uFilled + 1.0, vP.y));
  // White hot at its head and a long blue tail under it.
  wash += flooded * uCharge.y * (vec3(0.24, 0.52, 1.9) * exp(-abs(above) * (above > 0.0 ? 1.1 : 0.34)) + vec3(0.01, 0.06, 0.95) * exp(-abs(above) * (above > 0.0 ? 1.1 : 0.06)));`],
  ['* vWash.a + beam(', '* vWash.a * uGloom + beam('],
]
export const GLARE_CHANGES: readonly Change[] = [
  ['void main() {', `${RUN}void main() {`],
  ['vColor = aBulb.rgb *', 'vColor = neonAt(position) * aBulb.rgb *'],
]

export type Body = ReturnType<typeof createBody>

export function createBody({ scene, shared, materials }: Pick<VenueHost<never>, 'scene' | 'shared' | 'materials'>) {
  const [west, south] = fronts().map(({ curve }) => curve(0)) as [readonly [number, number], readonly [number, number]]
  const light = {
    uFins: { value: new THREE.Vector4(west[0], west[1], south[0], south[1]) },
    uNeon: { value: 1 }, uDark: { value: -10 }, uFlood: { value: 1 }, uMirror: { value: 1 }, uGloom: { value: 1 }, uCharge: { value: new THREE.Vector2(0, 0) }, uFilled: { value: -10 },
  }
  const uniforms = { ...shared, ...light }
  const stone = new THREE.ShaderMaterial({ uniforms, vertexShader: MONUMENT_VERTEX, fragmentShader: reword(MONUMENT_FRAGMENT, BODY_CHANGES), side: THREE.DoubleSide })
  const mason = new Mason()
  twinTowers(mason)
  const mesh = raise(mason.carve(), stone)

  // The glare of the neon hangs with the street lamps' in the city: here it goes on and off with its tubes.
  const at: number[] = [], bulb: number[] = []
  for (const [a, b] of neon()) {
    const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / 1.5))
    for (let i = 0; i < n; i += 1) {
      const t = (i + 0.5) / n
      at.push(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t)
      bulb.push(0.1, 0.16, 1.1, 2.8)
    }
  }
  const dots = new THREE.BufferGeometry()
  dots.setAttribute('position', new THREE.BufferAttribute(new Float32Array(at), 3))
  dots.setAttribute('aBulb', new THREE.BufferAttribute(new Float32Array(bulb), 4))
  dots.setAttribute('aBlink', new THREE.BufferAttribute(new Float32Array((at.length / 3) * 2), 2))
  const { blendSrc, blendDst } = materials.bulb
  const glare = new THREE.ShaderMaterial({
    uniforms, vertexShader: reword(BULB_VERTEX, GLARE_CHANGES), fragmentShader: BULB_FRAGMENT, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc, blendDst,
  })
  const points = new THREE.Points(dots, glare)
  points.matrixAutoUpdate = false
  points.renderOrder = 10
  const group = new THREE.Group()
  group.add(mesh, points)

  const own = scene.getObjectByName('fuertes'), hushed: { buffer: THREE.InterleavedBuffer; from: number; size: number }[] = []
  /** Puts out the city's glare round the neon, and remembers it. */
  const hush = (): void => {
    const places = new Set<string>()
    const { array: mine } = dots.getAttribute('position')
    for (let i = 0; i < mine.length; i += 3) places.add(`${mine[i]},${mine[i + 1]},${mine[i + 2]}`)
    scene.traverse((object) => {
      const { isPoints, geometry, material } = object as THREE.Points
      if (!isPoints || material !== materials.bulb) return
      const position = geometry.getAttribute('position')
      // Headlights hang from the same material, and move.
      if (!(position as THREE.InterleavedBufferAttribute).isInterleavedBufferAttribute) return
      const { data: buffer } = position as THREE.InterleavedBufferAttribute, { array, stride } = buffer
      let some = false
      for (let i = 0; i < array.length; i += stride) {
        if (!places.has(`${array[i]},${array[i + 1]},${array[i + 2]}`)) continue
        hushed.push({ buffer, from: i + 6, size: array[i + 6]! })
        array[i + 6] = 0
        some = true
      }
      if (some) buffer.needsUpdate = true
    })
  }

  return {
    group, light,
    /** Takes the place of the city's towers. */
    stand(): void { scene.add(group); hush(); if (own) own.visible = false },
    dispose(): void {
      scene.remove(group)
      for (const { buffer, from, size } of hushed) { buffer.array[from] = size; buffer.needsUpdate = true }
      if (own) own.visible = true
      mesh.geometry.dispose()
      dots.dispose()
      stone.dispose()
      glare.dispose()
    },
  }
}
