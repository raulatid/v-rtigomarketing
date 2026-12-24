/**
 * What the city itself has to give up while somebody is in the belfry: the stone that stands in for the room in the cathedral's own
 * tower (black panes behind its openings, and bells that do not move), and the snow that would fall indoors. Both are put back on leaving.
 */
import * as THREE from 'three'
import { MONUMENT_FRAGMENT, MONUMENT_VERTEX } from '../glsl'
import { LACED, type Shared } from '../materials'
import { AXIS, OPENINGS, ROOM } from './belfryBells'

const f = (n: number): string => (Number.isInteger(n) ? `${n}.0` : `${+n.toFixed(6)}`)
/** From the city's axes to the room's, on the plan. */
const TURNED = /* glsl */ `
vec2 indoors(vec2 p) { p -= vec2(${f(AXIS.x)}, ${f(AXIS.z)}); return vec2(p.x * ${f(Math.cos(AXIS.turn))} - p.y * ${f(Math.sin(AXIS.turn))}, p.x * ${f(Math.sin(AXIS.turn))} + p.y * ${f(Math.cos(AXIS.turn))}); }
`
/** All that is inside its walls, the panes of its small lights, and what comes out through its openings: the bells, that hang in the thickness of the wall, and the railings. */
const HOLLOW = /* glsl */ `
  if (vP.y > ${f(ROOM.floor - 0.6)} && vP.y < 72.5) {
    vec2 q = abs(indoors(vP.xz));
    float w = max(q.x, q.y), u = min(q.x, q.y);
    if (w < ${f(ROOM.outer - 0.004)}) discard;
#ifdef SOLID
    if (w < 6.5 && u < ${f(OPENINGS.great.half - 0.01)} && vP.y > ${f(ROOM.floor + 0.02)} && vP.y < ${f(OPENINGS.great.spring)}) discard;
    if (w < 6.5 && abs(u - ${f(OPENINGS.low.u)}) < ${f(OPENINGS.low.half - 0.01)} && vP.y > ${f(OPENINGS.low.y0 + 0.02)} && vP.y < ${f(OPENINGS.low.spring)}) discard;
#else
    if (w < 6.0 && u < 1.8 && vP.y < 60.2) discard;
#endif
    vec2 light = vec2(u - ${f(OPENINGS.high.u)}, max(vP.y - ${f(OPENINGS.high.spring)}, 0.0));
    if (w < 5.36 && vP.y > ${f(OPENINGS.high.y0 + 0.01)} && length(light) < ${f(OPENINGS.high.half)}) discard;
  }
`
/** `near`: with its pores and its joints, as one comes up to it at arm's length. */
export function hollowStone(shared: Shared, near: boolean): THREE.ShaderMaterial {
  const fragmentShader = MONUMENT_FRAGMENT.replace('void main() {', `${TURNED}\nvoid main() {\n${HOLLOW}`)
  const dress = (extra: THREE.ShaderMaterialParameters): THREE.ShaderMaterial => new THREE.ShaderMaterial({ uniforms: shared, vertexShader: MONUMENT_VERTEX, fragmentShader, ...extra })
  const far: Record<string, string> = near ? {} : { DISTANT: '' }
  const stone = dress({ side: THREE.DoubleSide, defines: { SOLID: '', ...far } }), railings = dress({ ...LACED, defines: { ...LACED.defines, DISTANT: '' } })
  // Whatever hangs from it wears what comes with it (`../landmarks/raise.ts`).
  stone.userData.railings = railings
  stone.addEventListener('dispose', () => railings.dispose())
  return stone
}

const LIT = 'vec3 m = texture2D(uLight'
/** The city's own snow, all but what would fall under this roof. */
export function snowOutside(snow: THREE.ShaderMaterial): THREE.ShaderMaterial {
  const outside = snow.clone()
  outside.uniforms = snow.uniforms
  outside.vertexShader = snow.vertexShader.replace('void main() {', `${TURNED}\nvoid main() {`).replace(LIT, `vec2 q = abs(indoors(p.xz));\n  if (max(q.x, q.y) < 5.2 && p.y > 54.0 && p.y < 73.0) vAlpha = 0.0;\n  ${LIT}`)
  return outside
}
/** Whether what these two rewrite is still written as it was. */
export const FOUND = { stone: MONUMENT_FRAGMENT.split('void main() {').length === 2, snow: (vertex: string): boolean => vertex.split(LIT).length === 2 && vertex.split('void main() {').length === 2 }
