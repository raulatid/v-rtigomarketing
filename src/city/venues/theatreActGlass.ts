/** Thick glass, with something printed under its face: smoked and seen by what is behind it, or lit from within. */
import * as THREE from 'three'
import { RIG, RIGGING, SOLID_VERTEX, STUDIO } from './theatreActShader'
import type { Kit } from './theatreActKit'
import { BOTH } from './theatreShader'

const GLASS_FRAGMENT = /* glsl */ `
${RIGGING}
${STUDIO}
uniform sampler2D uPrint;
uniform vec4 uPlate; // half its width and half its height, and which strip of the print is its own: from and how much
uniform float uGlow;
uniform float uInk; // how bright the print is
uniform float uShown; // the print is uncovered from its left up to here
varying vec3 vN;
varying vec2 vUv;
varying vec2 vTag;
void main() {
  if (vP.y < FLOOR - 0.01) discard;
  vec3 N = normalize(vN), V = normalize(cameraPosition - vP);
  float nv = max(dot(N, V), 0.001), face = step(0.5, vTag.x), fres = 0.085 + 0.915 * pow(1.0 - nv, 5.0);
  // What is behind it: the haze at the back and the lamps, dim and tinted by all that glass.
  vec3 ray = normalize(-V + N * -0.18);
  vec2 back = vP.xy + ray.xy * ((-42.0 - vP.z) / min(ray.z, -0.2)), d = (back - uWashAt.xy) / uWashAt.zw;
  vec3 through = uWash * exp(-dot(d, d) * 1.1) * 1.5;
  for (int i = 2; i < ${RIG}; i++) { vec2 q = back - uLampAt[i].xy; through += uLampColour[i] * 0.05 / (0.6 + dot(q, q)); }
  vec3 color = through * vec3(0.52, 0.68, 0.78) * mix(1.6, 0.55, face) + studio(vP, reflect(-V, N), 0.05) * fres;
  // The light runs inside it and comes out by the edges.
  vec2 rim = uPlate.xy - abs(vUv);
  float edge = face * smoothstep(0.045, 0.0, min(rim.x, rim.y));
  color += ((1.0 - face) * 0.10 + edge * 0.05) * vec3(0.55, 0.85, 1.0) * (uTop + uLeft * 0.5) * (0.4 + 0.6 * smoothstep(-0.2, 1.0, N.y));
  if (face > 0.5) {
    vec2 at = vUv / uPlate.xy * 0.5 + 0.5;
    vec3 ink = texture2D(uPrint, vec2(at.x, uPlate.z + at.y * uPlate.w)).rgb * smoothstep(uShown, uShown - 0.01, at.x);
    color = mix(color, color * 0.4, clamp(uGlow, 0.0, 1.0)) + ink * mix(uInk, 1.0, clamp(uGlow, 0.0, 1.0)) * max(uGlow, uInk);
  } else color += uGlow * 0.75 * vec3(0.86, 0.93, 1.0);
  color += paneOn(vP, N) * 0.02;
  gl_FragColor = vec4(color, mix(1.0, clamp((-30.0 - vP.z) / 13.0, 0.0, 1.0), uBelow));
${BOTH}
}
`
export interface Glass { uGlow: { value: number }; uInk: { value: number }; uShown: { value: number } }
export const glass = (kit: Kit, print: THREE.Texture, plate: readonly [number, number, number, number], ink: number): THREE.ShaderMaterial & { uniforms: Glass } => kit.own(SOLID_VERTEX, GLASS_FRAGMENT, { uPrint: { value: print }, uPlate: { value: new THREE.Vector4(...plate) }, uGlow: { value: 0 }, uInk: { value: ink }, uShown: { value: 2 } }) as THREE.ShaderMaterial & { uniforms: Glass }
