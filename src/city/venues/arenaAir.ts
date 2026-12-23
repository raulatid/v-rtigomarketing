/** What is in the air of the arena: the lamps with their beams, the snow that crosses them, and the sand and the dust a slab throws as it comes out. */
import * as THREE from 'three'
import { COMMON, OUTPUT } from '../glsl'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { ball, box, part, rod, seeded, weld } from '../shape'
import { RING } from './arenaBowl'
import { DISC, LAMPS, type Light, RAILINGS, RISE, SHOW, SLAB, slabMaterial, SLOTS } from './arenaLight'

const over: THREE.ShaderMaterialParameters = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, side: THREE.DoubleSide }

const BEAM_VERTEX = /* glsl */ `
${COMMON}
${SHOW}
varying vec2 vAt;
varying float vPower;
varying vec3 vP;
flat varying vec4 vWall;
flat varying float vUp;
void main() {
  vec3 from = uLampAt[gl_InstanceID].xyz, axis = uLampTo[gl_InstanceID].xyz;
  int k = int(uLampTo[gl_InstanceID].w);
  bool behind = gl_InstanceID >= BACK;
  // Down to the sand; those behind the slab in front stop at its back.
  float reach = behind ? distance(from.xz, uSlab[k].xy) : (from.y - SAND) / max(-axis.y, 0.05), along = position.y;
  vec3 mid = from + axis * reach * along;
  vec3 side = normalize(cross(axis, cameraPosition - mid));
  vP = mid + side * position.x * mix(0.34, reach * 0.098, along);
  vAt = position.xy;
  // From beside its lamp a beam is only a veil over everything: not drawn at all.
  float beside = smoothstep(20.0, 30.0, distance(cameraPosition, from));
  vPower = uLampAt[gl_InstanceID].w * beside * smoothstep(5.0, 24.0, distance(cameraPosition, mid));
  // It ends on the face of the slab it lights, once there is one.
  vWall = vec4(uSlab[k].xy + uSlab[k].zw * HALF.z, uSlab[k].zw);
  vUp = behind ? -50.0 : uSlabUp[k].w;
  gl_Position = beside * uLampAt[gl_InstanceID].w > 0.002 ? projectionMatrix * viewMatrix * vec4(vP, 1.0) : vec4(2.0, 2.0, 2.0, 1.0);
}
`
const BEAM_FRAGMENT = /* glsl */ `
${COMMON}
varying vec2 vAt;
varying float vPower;
varying vec3 vP;
flat varying vec4 vWall;
flat varying float vUp;
void main() {
  float across = 1.0 - vAt.x * vAt.x;
  // Breath, frost and snow drifting through it: that is all one sees of a beam.
  float haze = 0.55 + 0.9 * noise(vec2(vP.x + vP.z, vP.y * 1.4 + uTime * 0.35) * 0.55) * noise(vec2(vP.x - vP.z + uTime * 0.2, vP.y) * 0.23);
  float along = mix(1.0, 0.16, pow(vAt.y, 0.55)) * smoothstep(1.0, 0.86, vAt.y);
  float before = smoothstep(0.0, 4.5, dot(vP.xz - vWall.xy, vWall.zw));
  along *= mix(1.0, before, smoothstep(0.0, 0.8, vUp - vP.y));
  along *= smoothstep(0.0, 1.6, vP.y - ${RING.sand.toFixed(2)});
  vec3 c = vec3(1.0, 0.90, 0.75) * vPower * across * sqrt(across) * along * haze * 0.19;
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}
`
const HEAD_VERTEX = /* glsl */ `
${SHOW}
attribute vec4 aColor;
varying vec3 vN;
varying vec4 vColor;
varying float vPower;
void main() {
  // The head turns towards what it lights; its bracket stays.
  vec3 to = uLampTo[gl_InstanceID].xyz, right = normalize(cross(to, vec3(0.0, 1.0, 0.0))), up = cross(right, to);
  mat3 turn = mat3(right, up, -to);
  vN = turn * normal;
  vColor = aColor;
  vPower = uLampAt[gl_InstanceID].w;
  gl_Position = projectionMatrix * viewMatrix * vec4(uLampAt[gl_InstanceID].xyz + turn * position, 1.0);
}
`
const HEAD_FRAGMENT = /* glsl */ `
varying vec3 vN;
varying vec4 vColor;
varying float vPower;
void main() {
  gl_FragColor = vec4(vColor.rgb * (0.10 + 0.12 * max(normalize(vN).y, 0.0)) + vColor.a * vec3(1.0, 0.92, 0.80) * vPower * 5.0, 1.0);
${OUTPUT}
}
`
/** The lamps all round the edge of the roof, and what is seen of their light. */
export function buildLamps(light: Light): THREE.Object3D[] {
  const strip = new THREE.PlaneGeometry(2, 1, 6, 14).translate(0, 0.5, 0), beams = new THREE.InstancedBufferGeometry()
  beams.index = strip.index
  beams.setAttribute('position', strip.getAttribute('position')!)
  beams.instanceCount = LAMPS
  const beam = new THREE.Mesh(beams, new THREE.ShaderMaterial({ ...over, uniforms: light, vertexShader: BEAM_VERTEX, fragmentShader: BEAM_FRAGMENT }))
  beam.renderOrder = 6
  const steel = [0.5, 0.5, 0.55] as const, black = [0.2, 0.2, 0.22] as const
  const head = weld([
    part(rod(0.36, 0.36, 0.5, 18), black, { at: [0, 0, 0.25], turn: [Math.PI / 2, 0, 0] }), part(rod(0.4, 0.4, 0.07, 18), steel, { at: [0, 0, 0], turn: [Math.PI / 2, 0, 0] }),
    part(ball(0.3, 14, 6), black, { at: [0, 0, 0.5], scale: [1, 1, 0.7] }), part(new THREE.CircleGeometry(0.34, 22), { colour: [1, 1, 1], burn: 1 }, { at: [0, 0, -0.04], turn: [0, Math.PI, 0] }),
    part(box(0.06, 0.9, 0.1), steel, { at: [-0.44, 0.2, 0.2] }), part(box(0.06, 0.9, 0.1), steel, { at: [0.44, 0.2, 0.2] }), part(box(0.94, 0.06, 0.1), steel, { at: [0, 0.64, 0.2] }),
  ])
  const heads = new THREE.InstancedBufferGeometry()
  for (const name of ['position', 'normal', 'aColor']) heads.setAttribute(name, head.getAttribute(name)!)
  heads.instanceCount = LAMPS
  return [beam, new THREE.Mesh(heads, new THREE.ShaderMaterial({ uniforms: light, vertexShader: HEAD_VERTEX, fragmentShader: HEAD_FRAGMENT, side: THREE.DoubleSide }))]
}

const FLAKE_VERTEX = /* glsl */ `
${COMMON}
${SHOW}
uniform float uHeight;
uniform vec2 uFront;
attribute vec4 aSeed;
varying float vAlpha;
varying vec3 vLit;
void main() {
  float r = sqrt(aSeed.x) * 30.0, a = aSeed.y * 6.283185;
  vec3 p = vec3(RING.x + cos(a) * r, 0.0, RING.y + sin(a) * r);
  p.x += sin(uTime * (0.5 + aSeed.w) + aSeed.w * 40.0) * 0.5;
  p.z += cos(uTime * (0.4 + aSeed.x) + aSeed.w * 60.0) * 0.5;
  p.y = SAND + mod(aSeed.z * 17.0 - uTime * (0.75 + 0.7 * aSeed.w), 17.0);
  float lit = 0.0;
  for (int i = 0; i < LAMPS; i++) if (uLampAt[i].w > 0.004) lit += uLampAt[i].w * inside(i, normalize(uLampAt[i].xyz - p));
  // None over what is being read.
  vec2 q = p.xz - RING;
  lit *= smoothstep(1.9, 2.6, max(abs(dot(q, vec2(-uFront.y, uFront.x))), 18.6 - dot(q, uFront) + 1.9));
  vec4 mv = viewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  float wanted = (0.022 + 0.026 * aSeed.w) * projectionMatrix[1][1] * 0.5 * uHeight / max(-mv.z, 0.5);
  gl_PointSize = clamp(wanted, 1.5, 9.0);
  vLit = vec3(1.0, 0.93, 0.80) * lit * 1.5;
  vAlpha = min(1.0, lit * 1.2) * min(1.0, wanted / 1.5) * smoothstep(1.2, 4.0, -mv.z);
  if (vAlpha < 0.01) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
}
`
const POINT_FRAGMENT = /* glsl */ `
varying float vAlpha;
varying vec3 vLit;
void main() {
  float a = smoothstep(1.0, 0.3, length(gl_PointCoord - 0.5) * 2.0) * vAlpha;
  if (a < 0.01) discard;
  gl_FragColor = vec4(vLit, a);
${OUTPUT}
}
`
/** Grains: most run off the head of a slab as it climbs; the rest jump from round its foot. */
const GRAIN_VERTEX = /* glsl */ `
${COMMON}
${SHOW}
uniform float uHeight;
uniform float uNow;
uniform float uBorn[SLOTS];
attribute vec4 aSeed;
attribute float aSlot;
varying float vAlpha;
varying vec3 vLit;
float climbed(float t) { float x = 1.0 - clamp(t / ${RISE.toFixed(2)}, 0.0, 1.0); return ${SLAB.h.toFixed(1)} * (1.0 - x * x * x); }
void main() {
  int k = int(aSlot + 0.5);
  float t = uNow - uBorn[k];
  gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  vAlpha = 0.0;
  vLit = vec3(0.0);
  if (t < 0.0 || t > 3.2) return;
  float side = floor(aSeed.y * 4.0), along = fract(aSeed.y * 4.0) * 2.0 - 1.0;
  vec2 n = side < 1.0 ? vec2(0.0, 1.0) : side < 2.0 ? vec2(0.0, -1.0) : side < 3.0 ? vec2(1.0, 0.0) : vec2(-1.0, 0.0);
  vec2 q = side < 2.0 ? vec2(along * HALF.x, n.y * HALF.z) : vec2(n.x * HALF.x, along * HALF.z);
  float born, y, push;
  if (aSeed.w < 0.62) {
    born = aSeed.x * aSeed.x * 1.9;
    push = 0.12 + 0.5 * aSeed.z;
    y = climbed(born);
  } else {
    born = aSeed.x * 0.5;
    push = 0.5 + 2.4 * aSeed.z;
    y = 0.0;
  }
  float age = t - born;
  if (age < 0.0) return;
  y += (aSeed.w < 0.62 ? 0.2 : 1.6 + 3.4 * fract(aSeed.w * 17.0)) * age - 4.9 * age * age;
  if (y < 0.0) return;
  q += n * push * age + vec2(fract(aSeed.w * 91.0) - 0.5, fract(aSeed.w * 57.0) - 0.5) * 0.35 * age;
  vec4 slab = uSlab[k];
  vec3 p = vec3(slab.x, SAND + y, slab.y);
  p.xz += vec2(-slab.w, slab.z) * q.x + slab.zw * q.y;
  float lit = 0.12;
  for (int i = 0; i < LAMPS; i++) if (uLampAt[i].w > 0.004) lit += uLampAt[i].w * inside(i, normalize(uLampAt[i].xyz - p)) * 1.3;
  vec4 mv = viewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  float wanted = (0.02 + 0.03 * aSeed.z) * projectionMatrix[1][1] * 0.5 * uHeight / max(-mv.z, 0.5);
  gl_PointSize = clamp(wanted, 1.3, 9.0);
  vAlpha = min(1.0, wanted / 1.3) * 0.95;
  vLit = vec3(0.95, 0.62, 0.30) * lit + uSlabUp[k].rgb * 0.5 * exp(-y * 0.8);
}
`
const DUST_VERTEX = /* glsl */ `
${COMMON}
${SHOW}
uniform float uNow;
uniform float uBorn[SLOTS];
attribute vec4 aSeed;
attribute float aSlot;
varying vec2 vAt;
varying vec2 vShift;
varying float vAlpha;
varying vec3 vLit;
void main() {
  int k = int(aSlot + 0.5);
  float t = uNow - uBorn[k] - aSeed.x * 0.55, life = 2.0 + 1.2 * aSeed.w;
  gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  vAt = position.xy;
  vShift = aSeed.yz * 20.0 + t * 0.15;
  vAlpha = 0.0;
  vLit = vec3(0.0);
  if (t < 0.0 || t > life) return;
  float share = t / life, slow = 1.0 - exp(-t * 2.2), a = aSeed.y * 6.283185;
  vec2 out_ = vec2(cos(a), sin(a));
  vec4 slab = uSlab[k];
  vec2 q = out_ * vec2(HALF.x, HALF.z) + out_ * vec2(1.0, 1.5) * slow * (0.6 + aSeed.z);
  vec3 p = vec3(slab.x, SAND + 0.35 + slow * (0.5 + 1.1 * aSeed.w), slab.y);
  p.xz += vec2(-slab.w, slab.z) * q.x + slab.zw * q.y;
  vec4 mv = viewMatrix * vec4(p, 1.0);
  mv.xy += position.xy * (0.7 + 1.5 * slow);
  gl_Position = projectionMatrix * mv;
  float lit = 0.07;
  for (int i = 0; i < LAMPS; i++) if (uLampAt[i].w > 0.004) lit += uLampAt[i].w * inside(i, normalize(uLampAt[i].xyz - p)) * 0.6;
  vAlpha = smoothstep(0.0, 0.12, share) * (1.0 - share) * (1.0 - share) * 0.55;
  vLit = vec3(0.80, 0.58, 0.34) * lit + uSlabUp[k].rgb * 0.22;
}
`
const DUST_FRAGMENT = /* glsl */ `
uniform sampler2D uNoise;
varying vec2 vAt;
varying vec2 vShift;
varying float vAlpha;
varying vec3 vLit;
void main() {
  float r = length(vAt), n = texture2D(uNoise, (vAt * 1.4 + vShift) / 32.0).r * 0.65 + texture2D(uNoise, (vAt * 4.0 - vShift) / 32.0).r * 0.35;
  float a = smoothstep(1.0, 0.25, r + (0.5 - n) * 0.9) * smoothstep(1.0, 0.55, r) * vAlpha * smoothstep(0.25, 0.75, n);
  if (a < 0.004) discard;
  gl_FragColor = vec4(vLit, a);
${OUTPUT}
}
`
export function buildDrift(light: Light, small: boolean): THREE.Object3D[] {
  const random = seeded(29), seeds = (n: number): Float32Array => Float32Array.from({ length: n * 4 }, random)
  const flakes = new THREE.BufferGeometry(), many = small ? 2200 : 5200
  flakes.setAttribute('position', new THREE.BufferAttribute(new Float32Array(many * 3), 3))
  flakes.setAttribute('aSeed', new THREE.BufferAttribute(seeds(many), 4))
  const grains = new THREE.BufferGeometry(), each = small ? 320 : 850, total = each * SLOTS
  grains.setAttribute('position', new THREE.BufferAttribute(new Float32Array(total * 3), 3))
  grains.setAttribute('aSeed', new THREE.BufferAttribute(seeds(total), 4))
  grains.setAttribute('aSlot', new THREE.BufferAttribute(Float32Array.from({ length: total }, (_, i) => i % SLOTS), 1))
  const quad = new THREE.PlaneGeometry(2, 2), dust = new THREE.InstancedBufferGeometry(), puffs = (small ? 6 : 13) * SLOTS
  dust.index = quad.index
  dust.setAttribute('position', quad.getAttribute('position')!)
  dust.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seeds(puffs), 4))
  dust.setAttribute('aSlot', new THREE.InstancedBufferAttribute(Float32Array.from({ length: puffs }, (_, i) => i % SLOTS), 1))
  dust.instanceCount = puffs
  const see: THREE.ShaderMaterialParameters = { transparent: true, depthWrite: false, uniforms: light }
  const all = [
    new THREE.Points(flakes, new THREE.ShaderMaterial({ ...see, vertexShader: FLAKE_VERTEX, fragmentShader: POINT_FRAGMENT })),
    new THREE.Points(grains, new THREE.ShaderMaterial({ ...see, vertexShader: GRAIN_VERTEX, fragmentShader: POINT_FRAGMENT })),
    new THREE.Mesh(dust, new THREE.ShaderMaterial({ ...see, vertexShader: DUST_VERTEX, fragmentShader: DUST_FRAGMENT })),
  ]
  all.forEach((one, i) => { one.renderOrder = 7 + i })
  // Never drawn: the show has the card get ready whatever hangs here, and the galleries' railings need it too.
  const railings = new THREE.Mesh(quad, RAILINGS.get(light))
  railings.visible = false
  return [...all, railings]
}

/** The sand: finer than the bowl's own, over it, with the drifts the wind leaves against the boards, always over the bowl's. */
export function buildSand(material: THREE.Material): THREE.Mesh {
  const stops = [0.01, 5, 9, 12, DISC[0], 15.2, 17, 18.8, DISC[1], 22, 23.6, 24.4, 25, 25.5, 25.93], around = 96, position: number[] = [], index: number[] = []
  stops.forEach((r, j) => {
    for (let i = 0; i < around; i += 1) {
      const a = (i / around) * Math.PI * 2, drift = Math.max(0, (r - 23.6 - 0.5 * Math.sin(a * 5) - 0.3 * Math.sin(a * 13)) / 2.4)
      position.push(RING.x + Math.cos(a) * r, RING.sand + 0.02 + (0.16 + 0.22 * drift) * drift, RING.z + Math.sin(a) * r)
      if (j) { const p = j * around + i, q = j * around + ((i + 1) % around); index.push(p - around, q, p, p - around, q - around, q) }
    }
  })
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(position), 3))
  geometry.setIndex(index)
  return new THREE.Mesh(geometry, material)
}

/** The slabs, one mesh for all; each place of the ring takes one. */
export function buildSlabs(light: Light): THREE.InstancedMesh {
  const geometry = new RoundedBoxGeometry(SLAB.w, SLAB.h, SLAB.t, 2, 0.045)
  geometry.setAttribute('aFoot', new THREE.InstancedBufferAttribute(new Float32Array(SLOTS * 4), 4))
  const mesh = new THREE.InstancedMesh(geometry, slabMaterial(light), SLOTS)
  mesh.frustumCulled = false
  return mesh
}
