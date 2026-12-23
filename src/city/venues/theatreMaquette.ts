/**
 * A piece of the city itself, small enough to stand on a desk: the same walls, roofs and stones that are already on the
 * card, drawn once more with their own shaders and put down wherever a matrix says. Nothing is copied or downloaded.
 */
import * as THREE from 'three'
import type { Materials } from '../materials'
import type { DrawnUpTo } from '../landmarks/mason'

export interface Ground {
  /** The middle of the piece in the city, and which way its far side is. Metres, east and south. */
  at: readonly [number, number]
  far: readonly [number, number]
  /** Half of its width and half of its depth. */
  half: readonly [number, number]
}
const OWN = /* glsl */ `
uniform mat4 uModel;
uniform vec3 uSeenFrom;
uniform vec4 uPiece; // its middle, and which way its far side is
uniform vec2 uHalf;
uniform float uUp; // how much of it has come up: from its far side to the near one
varying vec3 vPiece;
`
/** The last lines of every one of the city's vertex shaders, whatever name the point has there. */
const PLACED = /gl_Position = projectionMatrix \* viewMatrix \* vec4\((\w+), 1\.0\);/
const PUT = /* glsl */ `
  vec2 away_ = $1.xz - uPiece.xy;
  vPiece.xy = vec2(dot(away_, vec2(-uPiece.w, uPiece.z)), dot(away_, uPiece.zw));
  vPiece.z = clamp(uUp * 2.0 - (uHalf.y - vPiece.y) / (2.0 * uHalf.y), 0.0, 1.0);
  // It comes up a little too far and settles. Its sides are cut clean, as those of any model of a city.
  float high_ = vPiece.z * vPiece.z * (3.0 - 2.0 * vPiece.z) + 0.07 * sin(3.14159 * vPiece.z * vPiece.z);
  gl_Position = projectionMatrix * viewMatrix * uModel * vec4($1.x, max($1.y, -1.0) * high_, $1.z, 1.0);`

/** Where a block is cut open its insides are seen, as in any section: its floors, its rooms and who is still up. */
const CUT = /* glsl */ `
  if (!gl_FrontFacing && vP.y < 4.2 + max(vInfo.y - 1.0, 0.0) * 3.05) {
    float storey = max((vP.y - 4.2) / 3.05 + 1.0, vP.y / 4.2), run = vRun.x * 0.01 / 4.4;
    vec2 room = vec2(floor(run), floor(storey)), in_ = fract(vec2(run, storey)), soft = fwidth(vec2(run, storey)) + 1e-3;
    float dice = fract(sin(dot(room, vec2(12.99, 78.23)) + vTint.x * 41.0) * 43758.5);
    // A lamp on the ceiling of each, and its light down the walls.
    vec3 lit = mix(vec3(0.98, 0.72, 0.40), vec3(0.93, 0.82, 0.66), fract(dice * 7.0)) * (0.42 + 0.58 * exp(-3.2 * length((in_ - vec2(0.5, 0.86)) * vec2(1.3, 1.0))));
    vec3 inside_ = dice > 0.42 ? lit : vec3(0.085, 0.10, 0.15);
    float slab = 1.0 - smoothstep(0.10, 0.10 + soft.y, in_.y) * (1.0 - smoothstep(0.97 - soft.y, 0.97, in_.y));
    float party = 1.0 - smoothstep(0.03, 0.03 + soft.x, in_.x) * (1.0 - smoothstep(0.97 - soft.x, 0.97, in_.x));
    gl_FragColor = vec4(mix(inside_, vec3(0.40, 0.42, 0.48), max(slab, party)), 1.0);
    return;
  }`

export interface Maquette { group: THREE.Group; model: THREE.Matrix4; up: { value: number }; dispose(): void }

/** Null if the city has nothing there, or its shaders no longer end as they did. */
export function buildMaquette(city: THREE.Scene, { wall, farWall, distantWall, roof, ground, farGround, monument, monumentFar, lace, laceFar }: Materials, { at, far, half }: Ground): Maquette | null {
  const group = new THREE.Group(), long = Math.hypot(...far), up = { value: 0 }, model = new THREE.Matrix4()
  const uniforms = { uModel: { value: model }, uSeenFrom: { value: new THREE.Vector3() }, uPiece: { value: new THREE.Vector4(at[0], at[1], far[0] / long, far[1] / long) }, uHalf: { value: new THREE.Vector2(...half) }, uUp: up, uFogDensity: { value: 0.00012 } }
  const small = new Map<THREE.Material, THREE.ShaderMaterial | null>()
  const reduce = (material: THREE.ShaderMaterial): THREE.ShaderMaterial | null => {
    const known = small.get(material)
    if (known !== undefined) return known
    const seen = (code: string): string => `${OWN}${code.replace(/\bcameraPosition\b/g, 'uSeenFrom')}`
    const made = PLACED.test(material.vertexShader) ? new THREE.ShaderMaterial({
      uniforms: { ...material.uniforms, ...uniforms }, defines: { ...material.defines }, side: material.side,
      vertexShader: seen(material.vertexShader.replace(PLACED, PUT)),
      fragmentShader: seen(material.fragmentShader).replace('void main() {', `void main() {\n  if (abs(vPiece.x) > uHalf.x || abs(vPiece.y) > uHalf.y || vPiece.z <= 0.0) discard;${material === farWall ? CUT : ''}`),
    }) : null
    small.set(material, made)
    return made
  }
  const kinds = new Set<THREE.Material>([wall, farWall, distantWall, roof, ground, farGround, monument, monumentFar, lace, laceFar]), middle = new THREE.Vector3(at[0], 0, at[1]), reach = Math.hypot(...half), whole = { start: 0, count: Infinity }
  city.traverse((one) => {
    const mesh = one as THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>
    if (!mesh.isMesh || (one as THREE.InstancedMesh).isInstancedMesh || !kinds.has(mesh.material)) return
    const { boundingBox: box, boundingSphere: ball } = mesh.geometry
    if (box ? box.distanceToPoint(middle) > reach : !ball || ball.center.distanceTo(middle) - ball.radius > reach) return
    // From here the streets take the short half of their shaders, as they do seen from the air.
    const material = reduce(mesh.material === wall || mesh.material === distantWall ? farWall : mesh.material === ground ? farGround : mesh.material === monument ? monumentFar : mesh.material === lace ? laceFar : mesh.material)
    if (!material) return
    const copy = new THREE.Mesh(mesh.geometry, material)
    // Always the one that stands in the city: a landmark is given another when the rest of its detail comes (`refine`).
    Object.defineProperty(copy, 'geometry', { get: () => mesh.geometry })
    copy.matrixAutoUpdate = copy.frustumCulled = false
    copy.onBeforeRender = (_renderer, _scene, camera) => {
      uniforms.uSeenFrom.value.setFromMatrixPosition(camera.matrixWorld).applyMatrix4(inverse.copy(model).invert())
      material.uniformsNeedUpdate = true
      // Its own mesh leaves out what is not seen from where the visitor is in the city.
      Object.assign(whole, mesh.geometry.drawRange)
      const upTo = mesh.userData.upTo as DrawnUpTo | undefined
      mesh.geometry.setDrawRange(0, upTo ? upTo[2] : Infinity)
    }
    copy.onAfterRender = () => { mesh.geometry.setDrawRange(whole.start, whole.count) }
    group.add(copy)
  })
  const inverse = new THREE.Matrix4()
  return group.children.length ? { group, model, up, dispose() { small.forEach((material) => material?.dispose()) } } : null
}
