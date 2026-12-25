/**
 * How what one rides in takes the light, the boat and the helicopter alike: enamel, varnished wood, brass, rope, cloth, glass and what
 * glows, each by its number, in the craft's own metres; under the sky and the street lamps of the city it is going through, and under
 * its own. The hands of its dials, its wheel and its levers turn by themselves: each vertex knows which one it goes with.
 */
import * as THREE from 'three'
import { WATER_LEVEL } from '../format'
import { COMMON, OUTPUT } from '../glsl'
import type { Shared } from '../materials'
import { dusky } from '../nightSky'

/** What a face is made of. `Clay.who` carries it. */
export const MADE = { paint: 0, varnish: 1, plank: 2, brass: 3, iron: 4, rope: 5, cloth: 6, rubber: 7, glow: 8, glass: 9, snow: 10, card: 11, dial: 12, leather: 13, screen: 14, bulb: 15 } as const
/** What moves: `Clay.what` is the number of its part, and with `SNOWED` more, that what falls stays on it. */
export const PARTS = 8, SNOWED = 32
/**
 * For what one sits in, over a city that reaches four kilometres: a nearer edge of its own, and a sliver of the depth before that of all
 * the rest, that so keeps its own for its roofs. After `gl_Position`, in the shader of each of its pieces.
 */
const FROM = 0.11, TO = 16
export const APART = `gl_Position.z = gl_Position.w * -0.995 + 0.005 * (gl_Position.w * ${((TO + FROM) / (TO - FROM)).toFixed(6)} - ${((2 * TO * FROM) / (TO - FROM)).toFixed(6)});`
/** Lights of its own, at most. */
export const LAMPS = 4

export interface CraftUniforms {
  uParts: { value: THREE.Matrix4[] }
  /** Where each of its lamps is, in the craft's metres, and how strong. */
  uLamp: { value: THREE.Vector4[] }
  uLampTint: { value: THREE.Vector3[] }
  uMoon: { value: THREE.Vector3 }
  uMoonShare: { value: number }
  uLively: { value: number }
  /** What its dials say; what each number is, each craft knows. */
  uGauge: { value: THREE.Vector4 }
  uGauge2: { value: THREE.Vector4 }
  /** How much its wheel, and its lever, are asking for a hand. */
  uCall: { value: THREE.Vector2 }
}
export const craftUniforms = (moon: THREE.Vector3, share: number, still: boolean): CraftUniforms => ({
  uParts: { value: Array.from({ length: PARTS }, () => new THREE.Matrix4()) }, uLamp: { value: Array.from({ length: LAMPS }, () => new THREE.Vector4()) }, uLampTint: { value: Array.from({ length: LAMPS }, () => new THREE.Vector3()) },
  uMoon: { value: moon }, uMoonShare: { value: share }, uLively: { value: still ? 0 : 1 }, uGauge: { value: new THREE.Vector4() }, uGauge2: { value: new THREE.Vector4() }, uCall: { value: new THREE.Vector2() },
})

const VERTEX = /* glsl */ `
attribute vec4 aNormal;
attribute vec2 aAt;
attribute vec4 aTint; // times the colour of what it is made of, half for as it is; and how open to the light
attribute vec4 aKind; // -, what it is made of, what it moves with, -
uniform mat4 uParts[${PARTS}];
varying vec3 vP; // in the city
varying vec3 vC; // in the craft
varying vec3 vN;
varying vec3 vD; // its normal in the craft
varying vec2 vAt;
varying vec4 vTint;
flat varying float vMade;
flat varying float vSnowed;
flat varying vec2 vCalls;
void main() {
  int part = int(mod(aKind.z, ${SNOWED}.0) + 0.5);
  mat4 M = uParts[part];
  vec4 c = M * vec4(position, 1.0), w = modelMatrix * c;
  vC = c.xyz;
  vP = w.xyz;
  vD = normalize(mat3(M) * aNormal.xyz);
  vN = normalize(mat3(modelMatrix) * vD);
  vAt = aAt;
  vTint = vec4(aTint.rgb * 2.0, aTint.a);
  vMade = aKind.y;
  vSnowed = step(${SNOWED - 1}.5, aKind.z);
  vCalls = vec2(part == 1 ? 1.0 : 0.0, part == 2 ? 1.0 : 0.0);
  gl_Position = projectionMatrix * viewMatrix * w;
  #ifdef APART
  ${APART}
  #endif
}
`

/** `lights`: what this one's own lamps give a point, besides those of `uLamp`: `vec3 hung(vec3 p, vec3 n)`. `dials`: its instruments, `vec3 dial(vec2 at, vec3 tint, float px)` and `vec3 screen(...)`. */
const fragment = (lights: string, dials: string): string => /* glsl */ `
${COMMON}
uniform vec4 uLamp[${LAMPS}];
uniform vec3 uLampTint[${LAMPS}];
uniform vec3 uMoon;
uniform float uMoonShare;
uniform float uLively;
uniform vec4 uGauge;
uniform vec4 uGauge2;
uniform vec2 uCall;
varying vec3 vP;
varying vec3 vC;
varying vec3 vN;
varying vec3 vD;
varying vec2 vAt;
varying vec4 vTint;
flat varying float vMade;
flat varying float vSnowed;
flat varying vec2 vCalls;
${lights}
${dials}
/** What there is that way for something polished: the sky, the fronts of the town along it, and the dark water. */
vec3 about(vec3 d, float soft) {
  vec3 sky = mix(${dusky(0.085, 0.098, 0.15)}, ${dusky(0.03, 0.05, 0.105)}, smoothstep(0.0, 0.7, d.y));
  float off = distance(d, uMoon);
  sky += vec3(0.8, 0.86, 1.0) * uMoonShare * (0.5 * exp(-off * 9.0) + 5.0 * exp(-off * off * mix(2200.0, 60.0, soft)));
  vec3 town = streetLight(vP.xz + d.xz * 16.0).rgb * 0.34 + vec3(0.030, 0.030, 0.038);
  vec2 w = vec2(atan(d.z, d.x) * 19.0, d.y * 26.0), g = abs(fract(w) - 0.5);
  #ifndef APART
  town += vec3(1.0, 0.66, 0.34) * step(0.66, hash2(floor(w) + 3.0)) * smoothstep(0.42 + soft * 0.3, 0.26 - soft * 0.2, max(g.x, g.y)) * 0.30 * (1.0 - soft);
  #endif
  float blur = 0.03 + soft * 0.3;
  vec3 c = mix(town, sky, smoothstep(0.17 - blur, 0.23 + blur, d.y));
  return mix(vec3(0.020, 0.024, 0.028), c, smoothstep(-blur, blur, d.y));
}
void main() {
  #ifdef AFLOAT
  // Whoever looks from under the water sees only what is over it.
  if (cameraPosition.y < ${WATER_LEVEL.toFixed(2)} && vP.y < ${(WATER_LEVEL + 0.015).toFixed(3)}) discard;
  #endif
  vec3 N = normalize(vN), D = normalize(vD), V = normalize(vP - cameraPosition);
  if (dot(N, V) > 0.0) { N = -N; D = -D; }
  float px = max(length(dFdx(vC)), length(dFdy(vC))), fine = 1.0 - smoothstep(0.002, 0.012, px), open = vTint.a;
  int made = int(vMade + 0.5);
  vec3 albedo = vTint.rgb, glow = vec3(0.0), metal = vec3(0.0);
  float gloss = 0.04, soft = 0.5, bumpy = 0.0;
  vec3 wobble = vec3(sharp(vC.xy * 210.0 + vC.z * 97.0), sharp(vC.yz * 210.0 + vC.x * 61.0), sharp(vC.zx * 210.0 + vC.y * 83.0)) - 0.5;
  if (made == ${MADE.paint}) {
    #ifdef APART
    // Sprayed and waxed, over plates that are riveted to its frames; and some dust of where it lands.
    float old = fbm(vC.xz * 1.7 + vC.y * 1.3 + 4.0), seam = (0.5 - abs(fract(vAt.y / 0.58 + 0.2) - 0.5)) * 0.58, near = 1.0 - smoothstep(0.0025, 0.007, px);
    vec2 q = vec2(seam - 0.013, (fract(vAt.x / 0.036) - 0.5) * 0.036);
    float line = smoothstep(0.0022 + px * 0.6, 0.0006, seam), head = smoothstep(0.0048 + px * 0.4, 0.0030, length(q));
    albedo *= 0.93 + 0.14 * old;
    albedo *= 1.0 - 0.55 * line * (0.35 + 0.65 * near) + near * head * (0.12 + 34.0 * q.x) - near * (1.0 - head) * 0.22 * smoothstep(0.0075, 0.0045, length(q));
    albedo = mix(albedo, vec3(0.16, 0.13, 0.10), 0.16 * smoothstep(0.55, 0.85, old) + 0.20 * smoothstep(-0.35, -1.05, vC.y));
    gloss = 0.055; soft = 0.06 + 0.10 * old; bumpy = 0.0;
    #else
    // Enamel, brushed on year after year: it runs a little, and it is chipped where it is knocked.
    float brush = noise(vec2(vAt.x * 5.0, vAt.y * 160.0)), old = fbm(vC.xz * 3.1 + vC.y * 2.3 + 4.0);
    albedo *= 0.90 + 0.16 * (brush - 0.5) * fine + 0.24 * (old - 0.5);
    float chip = smoothstep(0.80, 0.86, 0.6 * sharp(vAt * 27.0) + 0.4 * noise(vAt * 9.0 + 3.0)) * fine;
    albedo = mix(albedo, vec3(0.20, 0.15, 0.10), chip * 0.55);
    gloss = 0.05 * (1.0 - chip); soft = 0.12 + 0.25 * old; bumpy = 0.02;
    #endif
  } else if (made == ${MADE.varnish} || made == ${MADE.plank}) {
    bool raw = made == ${MADE.plank};
    // Its boards are as wide as the tone of its opening says: along y, across x.
    float wide = raw ? 0.092 : 0.066, seam = abs(fract(vAt.x / wide) - 0.5) * wide;
    vec3 grain = boards(vAt, wide, px);
    float vein = noise(vec2(vAt.x * 260.0 + 4.0 * noise(vAt * vec2(30.0, 2.0)), vAt.y * 7.0)) - 0.5;
    albedo *= grain * (1.0 + 0.5 * vein * fine);
    if (raw) { albedo *= 0.80 + 0.40 * fbm(vAt * vec2(5.0, 1.3)); gloss = 0.012; soft = 0.7; }
    else {
      // White caulking between the strips, and a dozen coats over it all.
      float caulk = smoothstep(wide * 0.5 - 0.0042 - px * 0.6, wide * 0.5 - 0.0016, seam) * (1.0 - smoothstep(0.012, 0.035, px));
      albedo = mix(albedo, vec3(0.52, 0.48, 0.40), caulk * 0.80);
      gloss = 0.055; soft = 0.10 + 0.10 * noise(vAt * 3.0); bumpy = 0.012;
    }
  } else if (made == 16) {
    // One piece of mahogany, turned or sawn, under the same varnish.
    float vein = noise(vec2(vAt.x * 90.0 + 5.0 * noise(vAt * vec2(9.0, 1.0)), vAt.y * 4.0)), figure = noise(vAt * vec2(24.0, 1.7) + 7.0);
    albedo *= 0.55 + 0.55 * vein + 0.38 * figure;
    gloss = 0.06; soft = 0.10; bumpy = 0.010;
  } else if (made == ${MADE.brass}) {
    float dull = fbm(vC.xy * 13.0 + vC.z * 17.0), hand = noise(vAt * 40.0);
    metal = albedo * mix(vec3(0.95, 0.64, 0.27), vec3(0.42, 0.28, 0.13), smoothstep(0.42, 0.72, dull));
    albedo *= vec3(0.10, 0.065, 0.025);
    gloss = 1.0; soft = 0.18 + 0.34 * dull + 0.06 * hand; bumpy = 0.03;
  } else if (made == ${MADE.iron}) {
    float worn = fbm(vC.xz * 9.0 + vC.y * 11.0);
    albedo *= 0.75 + 0.5 * worn;
    gloss = 0.07; soft = 0.35; bumpy = 0.06;
  } else if (made == ${MADE.rope}) {
    // Three strands, laid to the right.
    float lay = vAt.x * 3.0 + vAt.y * 34.0, strand = abs(fract(lay) - 0.5) * 2.0, hair = sharp(vec2(vAt.x * 60.0, vAt.y * 500.0));
    albedo *= (0.42 + 0.72 * smoothstep(1.0, 0.35, strand)) * (0.82 + 0.36 * hair * fine);
    gloss = 0.0;
  } else if (made == ${MADE.cloth}) {
    // A wool blanket: a check of two colours, and the weave.
    vec2 q = vAt / 0.115, band = step(0.5, fract(q)), thin = smoothstep(0.03, 0.02, abs(fract(q + 0.25) - 0.5)), weave = abs(fract(vAt * 420.0) - 0.5);
    vec3 dark = vec3(0.045, 0.050, 0.055);
    albedo = mix(mix(albedo, dark, 0.5 * (band.x + band.y)), vec3(0.62, 0.56, 0.44), 0.5 * max(thin.x, thin.y)) * (1.0 + 0.5 * (weave.x + weave.y - 0.5) * fine) * (0.8 + 0.4 * fbm(vAt * 9.0));
    gloss = 0.0;
  } else if (made == ${MADE.rubber}) {
    albedo *= 0.85 + 0.35 * (sharp(vAt * 900.0) - 0.5) * fine + 0.2 * (fbm(vAt * 4.0) - 0.5);
    gloss = 0.035; soft = 0.55; bumpy = 0.05;
  } else if (made == ${MADE.leather}) {
    #ifdef APART
    // A finer grain, for what one has a hand's breadth from one's face.
    float cell = noise(vAt * 520.0) * 0.6 + noise(vAt * 1100.0) * 0.4;
    #else
    float cell = noise(vAt * 190.0) * 0.6 + noise(vAt * 420.0) * 0.4;
    #endif
    albedo *= 0.80 + 0.45 * (cell - 0.5) * fine + 0.22 * (fbm(vAt * 5.0) - 0.5);
    gloss = 0.04; soft = 0.42; bumpy = 0.03;
  } else if (made == ${MADE.glow}) {
    glow = albedo * 1.35 * (0.45 + 0.75 * pow(max(dot(N, -V), 0.0), 1.5));
    albedo *= 0.1; open = 1.0;
  } else if (made == ${MADE.bulb}) {
    // Each of the little ones breathes on its own.
    float own = hash1(floor(vAt.x + 0.5) + 2.0), burn = 1.0 - 0.45 * uLively * smoothstep(0.2, 0.9, sin(uTime * (0.7 + own) + own * 40.0));
    glow = vec3(1.0, 0.62, 0.25) * burn * (1.0 + 2.2 * pow(max(dot(N, -V), 0.0), 2.0));
    albedo *= 0.1;
  } else if (made == ${MADE.glass}) {
    // The pane of a lantern: what burns behind it, and the night on it.
    glow = albedo * (0.55 + 0.45 * pow(max(dot(N, -V), 0.0), 2.0)) * (0.93 + 0.07 * sin(uTime * 9.0 * uLively + 3.0 * sin(uTime * 3.7 * uLively)));
    albedo *= 0.02; gloss = 0.08; soft = 0.03;
  } else if (made == ${MADE.snow}) {
    // A pillow of it, crumbled all round where it has begun to go.
    float rim = length(vAt) + 0.42 * (sharp(vC.xz * 46.0) - 0.5) + 0.22 * (sharp(vC.xz * 120.0 + 9.0) - 0.5);
    if (rim > 0.95) discard;
    float lumps = sharp(vC.xz * 21.0 + 5.0);
    albedo = vec3(0.74, 0.80, 0.90) * (0.70 + 0.30 * smoothstep(0.95, 0.55, rim)) * (0.80 + 0.40 * lumps + 0.16 * (sharp(vC.xz * 260.0) - 0.5) * fine);
    N = normalize(N + 0.55 * vec3(lumps - 0.5, 0.0, sharp(vC.xz * 21.0 + vec2(5.0, 25.0)) - 0.5));
    gloss = 0.004; bumpy = 0.16;
  } else if (made == ${MADE.card} || made == ${MADE.dial}) {
    glow = dial(vAt, vTint.rgb, px);
    albedo = vec3(0.01); gloss = 0.05; soft = 0.02;
  } else if (made == ${MADE.screen}) {
    glow = screen(vAt, vTint.rgb, px);
    albedo = vec3(0.006); gloss = 0.05; soft = 0.05;
  }
  N = normalize(N + wobble * bumpy * fine);
  // What has fallen on it since somebody last wiped it: in patches, thicker in the corners.
  if (vSnowed > 0.5 && D.y > 0.3) {
    vec4 snow = lain(vC.xz * 2.7 + 31.0, 0.40 + 0.75 * max(0.96 - D.y, 0.0) + 0.55 * (open - 0.7) + (0.34 * (sharp(vC.xz * 33.0 + 7.0) - 0.5) + 0.22 * (sharp(vC.xz * 95.0) - 0.5)) * (1.0 - smoothstep(0.006, 0.03, px)), px * 2.7);
    float cover = snow.x * uSnow * smoothstep(0.3, 0.6, D.y);
    albedo = mix(albedo, vec3(0.74, 0.80, 0.90) * snow.z * (0.94 + 0.14 * (sharp(vC.xz * 240.0) - 0.5) * fine), cover);
    metal *= 1.0 - cover; gloss *= 1.0 - 0.94 * cover;
  }
  vec4 street = streetLight(vP.xz + N.xz * 1.2);
  vec3 light = (uSkyLight * (0.72 + 0.42 * N.y) + street.rgb * upWall(vP.y) * 0.42 + vec3(0.62, 0.70, 0.86) * uMoonShare * 0.10 * max(dot(N, uMoon), 0.0)) * open * open;
  vec3 R = reflect(V, N), shine = about(R, soft) * mix(0.25, 1.0, open);
  float edge = pow(1.0 - max(dot(-V, N), 0.0), 5.0);
  for (int i = 0; i < ${LAMPS}; i++) {
    if (uLamp[i].w <= 0.0) continue;
    vec3 to = uLamp[i].xyz - vC;
    float far = dot(to, to), up = max(dot(D, to) / sqrt(far) * 0.85 + 0.15, 0.0);
    light += uLampTint[i] * uLamp[i].w * up / (far + 0.02) * mix(0.5, 1.0, open);
    // Its own round on whatever is polished.
    vec3 r = reflect(normalize(vC - (uEyeIn)), D);
    float miss = max(1.0 - dot(r, normalize(to)), 0.0), wide = 0.0012 + soft * soft * 0.22;
    shine += uLampTint[i] * uLamp[i].w * exp(-miss / wide) * min(1.0 / far, 6.0) * 1.6;
  }
  vec3 own = hung(vC, D);
  light += own;
  shine += own * 0.7;
  vec3 color = albedo * light + glow + shine * (metal * (0.75 + 0.6 * edge) + vec3(gloss + (1.0 - gloss) * edge * (gloss > 0.02 && metal.r == 0.0 ? 1.0 - soft : 0.0)) * step(0.001, gloss) * (metal.r > 0.0 ? 0.0 : 1.0));
  // A hand is over it, or it would like one: as if it were warm.
  color += dot(vCalls, uCall) * (albedo + metal * 0.5 + 0.02) * vec3(1.5, 0.88, 0.40) * (0.35 + 1.3 * pow(1.0 - max(dot(-V, N), 0.0), 2.0));
  gl_FragColor = vec4(air(color, vP), 1.0);
${OUTPUT}
}
`

/** One piece of mahogany: like varnish, without boards. */
export const SOLID_WOOD = 16

export function craftMaterial(shared: Shared, own: CraftUniforms & { uEyeIn: { value: THREE.Vector3 } }, { lights, dials, afloat = false, apart = false }: { lights: string; dials: string; afloat?: boolean; apart?: boolean }): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({ uniforms: { ...shared, ...own } as unknown as Record<string, THREE.IUniform>, vertexShader: VERTEX, fragmentShader: `uniform vec3 uEyeIn;\n${fragment(lights, dials)}`, side: THREE.DoubleSide, defines: { ...(afloat && { AFLOAT: '' }), ...(apart && { APART: '' }) } })
}
