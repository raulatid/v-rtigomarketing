/**
 * The lady of the tenth floor and her company as whoever goes up to them finds them (`closeups.ts`): `hispaniaCast.ts` is
 * what the street sees, and this is laid over the same place from nearer. What is seen was worked out from where that visit
 * ends (`filmed.ts`), and here it is put back on a sheet with the depth of the two of them, so that it holds when the hand
 * leans the eye to a side. It wraps the whole flat (`hispania.ts`), to put the plain ones away meanwhile.
 */
import * as THREE from 'three'
import type { Extra, ExtraHost } from './extra'
import { createFilmed, FILMED } from './filmed'
import { COMMON } from './glsl'
import { buildHispania } from './hispania'
import { corners } from './hispaniaCast'
import { rim, SILL, spot, TENTH } from './landmarks/hispaniaPlan'
import type { Turns } from './turns'

const FLOOR = rim(TENTH) - SILL
/** Where they were looked at from: along the wall, up, and metres out of where they stand. And where they stand. */
const EYE = [4.36, FLOOR + 1.58, 3.08] as const, STAND = 20.42
/** What of that look was kept, in metres at one metre from the eye: left, right, low and high. */
const WIDE = Math.tan((23 * Math.PI) / 180), KEPT = [(0.235 - 0.5) * 2 * WIDE * 1.6, (0.715 - 0.5) * 2 * WIDE * 1.6, -0.2632 + 0.0027, (0.668 - 0.5) * 2 * WIDE] as const
/** Metres from which they are these, and from which they move. */
const NEAR = 34, LIVE = 13
/** How dark what they lean over gets, right under each of them: along the rail, half as wide, and how much. */
const SHADES = [[3.86, 0.4, 0.85], [4.68, 0.34, 0.72]] as const

const VERTEX = /* glsl */ `
attribute vec2 aAt;
varying vec2 vAt;
varying vec3 vP;
void main() {
  vAt = aAt;
  vec4 p = modelMatrix * vec4(position, 1.0);
  vP = p.xyz;
  gl_Position = projectionMatrix * viewMatrix * p;
}
`
const FRAGMENT = /* glsl */ `
${COMMON}
${FILMED}
uniform float uThere;
varying vec2 vAt;
varying vec3 vP;
void main() {
  // Colour above and how much they cover below. Its own rim is never theirs.
  vec2 rim_ = min(vAt, 1.0 - vAt);
  float cover = filmed(vec2(vAt.x, 0.5 + 0.5 * vAt.y)).g * smoothstep(0.0, 0.012, min(rim_.x, rim_.y)) * uThere;
  if (cover < 0.004) discard;
  vec3 c = toLight(filmed(vec2(vAt.x, 0.5 * vAt.y)));
  // It was developed when it was worked out: the city's own film is not laid over it again.
  gl_FragColor = vec4(air(c, vP) * cover, cover);
  #include <colorspace_fragment>
}
`
const SHADE = /* glsl */ `
uniform float uThere;
varying vec2 vAt;
varying vec3 vP;
void main() {
  float a = 0.0;
  ${SHADES.map(([u, wide, much]) => `{ vec2 q = vec2((vP_.x - ${u.toFixed(3)}) / ${wide.toFixed(3)}, vP_.y); a = max(a, ${much.toFixed(3)} * exp(-pow(abs(q.x), 3.0) * 1.6) * smoothstep(0.0, 0.35, q.y) * (1.0 - 0.65 * q.y)); }`).join('\n  ')}
  gl_FragColor = vec4(0.0, 0.0, 0.0, a * uThere);
}
`.replaceAll('vP_', 'vAt')

/** Metres towards the street from where they stand: what they hold out is nearer than they are. */
const relief = (u: number, y: number): number => {
  const middle = Math.exp(-(((u + 0.06) / 0.2) ** 2)) * Math.exp(-(((y - 1.3) / 0.5) ** 4)), waved = Math.exp(-(((u + 0.9) / 0.2) ** 2)), chest = Math.exp(-(((u + 0.5) / 0.3) ** 2)) + Math.exp(-(((u - 0.34) / 0.3) ** 2))
  return 0.02 + 0.07 * chest + 0.26 * middle + 0.17 * waved
}
function sheet(across: number, down: number): THREE.BufferGeometry {
  const at: number[] = [], uv: number[] = [], index: number[] = []
  for (let j = 0; j <= down; j += 1) for (let i = 0; i <= across; i += 1) {
    const s = i / across, t = j / down, right = KEPT[0] + (KEPT[1] - KEPT[0]) * s, up = KEPT[3] + (KEPT[2] - KEPT[3]) * t
    // Along that look until it meets them. Three steps are enough for something this smooth.
    let far = EYE[2]
    for (let k = 0; k < 3; k += 1) far = EYE[2] - relief(right * far, 1.36 + up * far)
    const [x, z] = spot([EYE[0] + right * far, STAND + EYE[2] - far])
    at.push(x, EYE[1] + up * far, z)
    uv.push(s, t)
    if (i < across && j < down) { const k = j * (across + 1) + i; index.push(k, k + across + 1, k + 1, k + 1, k + across + 1, k + across + 2) }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(at, 3))
  geometry.setAttribute('aAt', new THREE.Float32BufferAttribute(uv, 2))
  geometry.setIndex(index)
  geometry.computeBoundingSphere()
  return geometry
}
/** On the snow of the hand rail (`hispaniaBalcony.ts`), darkest a little out of its inner edge. */
const RAIL = { y: rim(TENTH) + 0.115, from: 20.71, to: 20.885 } as const
function shade(): THREE.BufferGeometry {
  const at: number[] = [], uv: number[] = []
  for (const [u, v, out] of [[3.1, RAIL.from, 0], [5.4, RAIL.from, 0], [5.4, RAIL.to, 1], [3.1, RAIL.to, 1]] as const) { const [x, z] = spot([u, v]); at.push(x, RAIL.y, z); uv.push(u, out) }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(at, 3))
  geometry.setAttribute('aAt', new THREE.Float32BufferAttribute(uv, 2))
  geometry.setIndex([0, 2, 1, 0, 3, 2])
  geometry.computeBoundingSphere()
  return geometry
}

export function* buildCompany(host: ExtraHost): Turns<Extra> {
  const flat = yield* buildHispania(host), { festive, shared, still, small } = host, filmed = createFilmed('terrace', { still, small, live: LIVE }), there = { value: 0 }
  // The plain ones are the first corners of the flat's mesh.
  const plain = (flat.object.children[0] as THREE.Mesh).geometry, theirs = corners()
  const over = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor } as const
  const them = new THREE.Mesh(sheet(48, 30), new THREE.ShaderMaterial({ ...over, uniforms: { ...shared, ...filmed.uniforms, uThere: there }, vertexShader: VERTEX, fragmentShader: FRAGMENT }))
  const under = new THREE.Mesh(shade(), new THREE.ShaderMaterial({ ...over, depthTest: false, uniforms: { uThere: there }, vertexShader: VERTEX, fragmentShader: SHADE }))
  under.renderOrder = -2
  them.renderOrder = -1
  const near = new THREE.Group()
  near.name = 'company'
  near.add(under, them)
  for (const one of [near, under, them]) one.matrixAutoUpdate = false
  near.visible = false
  flat.object.add(near)
  const [x, z] = spot([EYE[0], STAND]), middle = new THREE.Vector3(x, EYE[1], z)
  return {
    object: flat.object,
    update(seconds, elapsed, eye) {
      const far = eye.distanceTo(middle)
      filmed.step(far, elapsed)
      const here = filmed.ready && far < NEAR
      there.value = still ? Number(here) : Math.min(1, Math.max(0, there.value + (here ? elapsed : -elapsed) / 0.35))
      near.visible = there.value > 0
      // It lies on uneven snow, so it asks nobody whether it may: out of season, or from under the rail, there is no snow to be seen.
      under.visible = festive && far < 12 && eye.y > RAIL.y + 0.05
      plain.drawRange.start = there.value > 0.5 ? theirs : 0
      flat.update?.(seconds, elapsed, eye)
    },
  }
}
