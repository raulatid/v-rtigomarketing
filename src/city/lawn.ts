/**
 * The blades of the lawns, for whoever walks by them: two triangles each, dealt out in squares of two metres round the eye,
 * and among them the leaves that the planes have dropped. The ground under them is painted with the same colours
 * (`lawnTurf.ts`), so that they can end where they are no longer worth it. From the air there are none.
 */
import * as THREE from 'three'
import type { CityData } from './cityWorker'
import { COMMON, OUTPUT } from './glsl'
import { TURF } from './lawnTurf'
import { seeded } from './shape'

/** Metres of a square, and how far there are blades. */
const CELL = 2, REACH = 22
const BLADES = 1500, LITTER = 9
/** From how far on a square is given fewer blades, and what share of them: never less than the shader keeps there. */
const TIERS = [[0, 1], [6, 0.40], [12, 0.14]] as const
/** The map of where there is grass: metres across, and dots. */
const SPAN = 64, DOTS = 512, CELLS = SPAN / CELL
const GRASS = 3

const VERTEX = /* glsl */ `
${COMMON}
${TURF}
uniform sampler2D uLawn;
uniform vec3 uLawnAt; // its corner, and one over its side
uniform float uZoom;
attribute vec2 aSquare;
attribute vec4 aFoot; // where it comes out, which way it leans, and its turn to be left out
attribute vec4 aBlade; // aside, along, how much it leans, metres long: under nought it is a fallen leaf
varying vec3 vColor;
void main() {
  vec2 foot = aSquare + aFoot.xy;
  float one = hash2(foot * 7.0), far = distance(cameraPosition, vec3(foot.x, 0.0, foot.y));
  float keep = clamp(pow(3.2 / max(far, 0.1), 1.5), 0.06, 1.0), tall = 1.0 - smoothstep(${(REACH - 9).toFixed(1)}, ${REACH.toFixed(1)}, far);
  vec2 at = (foot - uLawnAt.xy) * uLawnAt.z;
  float in_ = texture2D(uLawn, at).r;
  bool leaf = aBlade.w < 0.0;
  // It does not end in a line: some lean over the kerb, and some stand short of it.
  if (tall <= 0.0 || in_ < 0.25 + 0.5 * one || (!leaf && aFoot.w > keep) || (leaf && noise(foot * 0.17 + 31.0) < 0.35 + 0.35 * aFoot.w)) { gl_Position = vec4(0.0, 0.0, 2.0, 1.0); return; }
  float d = 0.34 * uLawnAt.z, rim = 1.0 - 0.25 * (texture2D(uLawn, at + vec2(d, 0.0)).r + texture2D(uLawn, at - vec2(d, 0.0)).r + texture2D(uLawn, at + vec2(0.0, d)).r + texture2D(uLawn, at - vec2(0.0, d)).r);
  vec4 soil = turf(foot, 0.0);
  float deep = lain(foot * 0.62, through(foot), 0.0).w, snow = smoothstep(-0.02, 0.09, deep) * uSnow, px = far / uZoom;
  float a = aFoot.z * 6.2832, along = aBlade.y;
  vec2 way = vec2(cos(a), sin(a)), side = vec2(-way.y, way.x);
  vec3 p, albedo;
  float light = 0.95 + 0.35 * (one - 0.5);
  if (leaf) {
    float size = -aBlade.w * tall;
    p = vec3(foot.x, 0.028 + 0.030 * one + 0.012 * snow, foot.y);
    p.xz += (way * (along - 0.5) + side * aBlade.x * 0.36) * size;
    // Dry, it has curled: its edges are up, or its point.
    p.y += size * (0.16 * abs(aBlade.x) * fract(one * 13.0) + 0.6 * aBlade.z * along);
    albedo = one < 0.42 ? vec3(0.20, 0.105, 0.036) : one < 0.72 ? vec3(0.30, 0.185, 0.050) : one < 0.88 ? vec3(0.115, 0.060, 0.030) : vec3(0.19, 0.17, 0.045);
    albedo *= 0.75 + 0.5 * fract(one * 29.0);
  } else {
    // Those that are left are wider, and none is ever thinner than a pixel.
    float long_ = aBlade.w * tall * (0.75 + 0.75 * noise(foot * 5.3)) * (1.0 + 0.8 * rim) * (1.0 - 0.75 * soil.a) * (1.0 - 0.35 * snow);
    float wide = max(0.0036 / sqrt(keep), px * 0.62), bend = aBlade.z * long_ * along * along + 0.004 * sin(uTime * 1.3 + foot.x * 2.0 + foot.y) * along;
    p = vec3(foot.x, long_ * along * (1.0 - 0.35 * aBlade.z * along), foot.y);
    p.xz += way * bend + side * aBlade.x * wide;
    albedo = soil.rgb * (0.80 + 0.45 * noise(foot * 5.3)) * (0.36 + 1.45 * along) * mix(vec3(1.0), vec3(1.25, 1.10, 0.70), step(0.86, one));
    // What fell between them hides their feet, and there is frost on the points.
    albedo = mix(albedo, vec3(0.62, 0.66, 0.74), max(snow * 0.75 * smoothstep(0.75, 0.0, along), 0.16 * uSnow * along * step(0.6, fract(one * 17.0))));
  }
  vec4 m = streetLight(foot);
  vec3 shine = sober(m.rgb) * light + uSkyLight * m.a * 0.95 + GLOW * m.a + beam(p) * 0.6;
  vColor = air(albedo * shine, p);
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}
`
const FRAGMENT = /* glsl */ `
varying vec3 vColor;
void main() {
  gl_FragColor = vec4(vColor, 1.0);
${OUTPUT}
}
`

/** The blades of one square, the first ones being those that are seen from farther. */
function square(): THREE.BufferGeometry[] {
  const random = seeded(311), foot: number[] = [], blade: number[] = [], index: number[] = [], total = BLADES + LITTER
  for (let i = 0; i < total; i += 1) {
    const leaf = i < LITTER, rank = leaf ? i / LITTER : (i - LITTER) / BLADES, x = random() * CELL, z = random() * CELL, turn = random(), at = i * 4
    const lean = leaf ? (random() - 0.3) * 0.5 : 0.25 + random() * 0.85, long = leaf ? -(0.05 + 0.055 * random()) : 0.042 + 0.046 * random()
    for (const [side, along] of leaf ? [[0, 0], [-1, 0.45], [1, 0.45], [0, 1]] as const : [[-1, 0], [1, 0], [0.75, 0.55], [0, 1]] as const) {
      foot.push(x, z, turn, rank)
      blade.push(side, along, lean, long)
    }
    if (leaf) index.push(at, at + 1, at + 3, at, at + 3, at + 2)
    else index.push(at, at + 1, at + 2, at, at + 2, at + 3)
  }
  const aFoot = new THREE.Float32BufferAttribute(foot, 4), aBlade = new THREE.Float32BufferAttribute(blade, 4)
  return TIERS.map(([, share]) => new THREE.BufferGeometry().setAttribute('aFoot', aFoot).setAttribute('aBlade', aBlade).setIndex(index.slice(0, (LITTER + Math.ceil(BLADES * share)) * 6)))
}

export function buildLawn(data: CityData, uniforms: Record<string, THREE.IUniform>): { group: THREE.Group; update: (eye: THREE.Vector3, camera?: THREE.Camera) => void } {
  // Every triangle of grass of the city, and the box it is in.
  const corners: number[] = []
  for (const { ground } of data.tiles) {
    if (!ground) continue
    const { index, info, position } = ground
    for (let i = 0; i < index.length; i += 3) if (info[index[i]! * 4] === GRASS) for (let k = 0; k < 3; k += 1) corners.push(position[index[i + k]! * 3]!, position[index[i + k]! * 3 + 2]!)
  }
  const lawns = new Float32Array(corners), map = new Uint8Array(DOTS * DOTS), grown = new Uint8Array(CELLS * CELLS)
  const texture = new THREE.DataTexture(map, DOTS, DOTS, THREE.RedFormat)
  texture.minFilter = texture.magFilter = THREE.LinearFilter
  const corner = new THREE.Vector3(0, 0, 1 / SPAN)
  const material = new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: VERTEX, fragmentShader: FRAGMENT })
  material.uniforms = { ...uniforms, uLawn: { value: texture }, uLawnAt: { value: corner } }
  material.addEventListener('dispose', () => texture.dispose())

  const group = new THREE.Group()
  const patches = square().map((source) => {
    const geometry = new THREE.InstancedBufferGeometry(), squares = new THREE.InstancedBufferAttribute(new Float32Array(CELLS * CELLS * 2), 2).setUsage(THREE.DynamicDrawUsage)
    geometry.index = source.index
    geometry.setAttribute('aFoot', source.getAttribute('aFoot')).setAttribute('aBlade', source.getAttribute('aBlade')).setAttribute('aSquare', squares)
    geometry.instanceCount = 0
    const mesh = new THREE.Mesh(geometry, material)
    mesh.frustumCulled = mesh.matrixAutoUpdate = mesh.visible = false
    group.add(mesh)
    return { mesh, geometry, squares }
  })

  /** Paints again where there is grass, from a corner of the grid. */
  const survey = (x0: number, z0: number): void => {
    corner.set(x0, z0, 1 / SPAN)
    map.fill(0)
    grown.fill(0)
    const s = DOTS / SPAN
    for (let i = 0; i < lawns.length; i += 6) {
      const ax = (lawns[i]! - x0) * s, ay = (lawns[i + 1]! - z0) * s, bx = (lawns[i + 2]! - x0) * s, by = (lawns[i + 3]! - z0) * s, cx = (lawns[i + 4]! - x0) * s, cy = (lawns[i + 5]! - z0) * s
      if (Math.max(ax, bx, cx) < 0 || Math.min(ax, bx, cx) > DOTS || Math.max(ay, by, cy) < 0 || Math.min(ay, by, cy) > DOTS) continue
      const from = Math.max(0, Math.ceil(Math.min(ay, by, cy) - 0.5)), to = Math.min(DOTS - 1, Math.floor(Math.max(ay, by, cy) - 0.5))
      for (let row = from; row <= to; row += 1) {
        const y = row + 0.5
        let left = Infinity, right = -Infinity
        const cross = (px: number, py: number, qx: number, qy: number): void => {
          if (py > y === qy > y) return
          const x = px + ((qx - px) * (y - py)) / (qy - py)
          left = Math.min(left, x)
          right = Math.max(right, x)
        }
        cross(ax, ay, bx, by)
        cross(bx, by, cx, cy)
        cross(cx, cy, ax, ay)
        const first = Math.max(0, Math.round(left)), last = Math.min(DOTS, Math.round(right))
        if (first >= last) continue
        map.fill(255, row * DOTS + first, row * DOTS + last)
        const lane = Math.floor((row * CELLS) / DOTS) * CELLS
        grown.fill(1, lane + Math.floor((first * CELLS) / DOTS), lane + Math.floor(((last - 1) * CELLS) / DOTS) + 1)
      }
    }
    texture.needsUpdate = true
  }

  const last = new THREE.Vector3(Infinity, 0, 0), gaze = new THREE.Vector3(), looked = new THREE.Vector3()
  const update = (eye: THREE.Vector3, camera?: THREE.Camera): void => {
    if (eye.y > REACH || !camera) {
      for (const { mesh } of patches) mesh.visible = false
      last.x = Infinity
      return
    }
    camera.getWorldDirection(gaze)
    if (eye.distanceToSquared(last) < 0.5 && gaze.dot(looked) > 0.9985) return
    if (Math.hypot(eye.x - corner.x - SPAN / 2, eye.z - corner.y - SPAN / 2) > 5) survey(Math.floor((eye.x - SPAN / 2) / CELL) * CELL, Math.floor((eye.z - SPAN / 2) / CELL) * CELL)
    last.copy(eye)
    looked.copy(gaze)
    // What the picture shows of the ground, with the room of a square and of what the eye may move.
    const { elements } = camera.projectionMatrix, half = Math.hypot(1 / elements[0]!, 1 / elements[5]!) * 1.05, cos = 1 / Math.sqrt(1 + half * half), sin = half * cos
    const used = TIERS.map(() => 0)
    for (let j = 0; j < CELLS; j += 1) for (let i = 0; i < CELLS; i += 1) {
      if (!grown[j * CELLS + i]) continue
      const x = corner.x + i * CELL, z = corner.y + j * CELL, dx = x + 1 - eye.x, dz = z + 1 - eye.z, flat = Math.hypot(dx, dz)
      if (Math.hypot(flat, eye.y) > REACH + 1) continue
      const ahead = dx * gaze.x - eye.y * gaze.y + dz * gaze.z, aside = Math.sqrt(Math.max(0, flat * flat + eye.y * eye.y - ahead * ahead))
      if (aside * cos - ahead * sin > 2.4) continue
      const off = Math.hypot(flat, eye.y) - 1.4, which = off < TIERS[1][0] ? 0 : off < TIERS[2][0] ? 1 : 2, { squares } = patches[which]!
      squares.setXY(used[which]!, x, z)
      used[which]! += 1
    }
    patches.forEach(({ mesh, geometry, squares }, i) => {
      geometry.instanceCount = used[i]!
      mesh.visible = used[i]! > 0
      squares.clearUpdateRanges()
      squares.addUpdateRange(0, used[i]! * 2)
      squares.needsUpdate = true
    })
  }
  return { group, update }
}
