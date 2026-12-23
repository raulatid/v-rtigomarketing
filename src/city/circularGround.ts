/**
 * The ground of the island of the Plaza Circular, traced over the aerial
 * photograph of 2026: pale granite round the fountain and in the four ways in,
 * lawns with their stone edge, the sand courts under the figs, the playground
 * and the spots of colour painted on the north-west. In metres from the middle
 * of the fountain, x east and z south.
 */
import * as THREE from 'three'
import { FLOWERS } from './circularGarden'
import { COMMON, OUTPUT } from './glsl'
import type { Shared } from './materials'

type Spot = readonly [x: number, z: number]
const DEG = Math.PI / 180
/** The rim of the round square, of its lawns and of the path round them. */
const INNER = 28.3, LAWN = 57.6, PATH = 59.6
/** Along a circle between two headings, that start in the south and turn east. */
const arc = (r: number, from: number, to: number): Spot[] => {
  const steps = Math.max(1, Math.round((Math.abs(to - from) * DEG * r) / 1.8))
  return Array.from({ length: steps + 1 }, (_, i) => { const a = (from + ((to - from) * i) / steps) * DEG; return [Math.sin(a) * r, Math.cos(a) * r] as const })
}
/** A bed set at an angle, by its middle and its sides. */
const slab = (x: number, z: number, w: number, d: number, deg: number): Spot[] => {
  const c = Math.cos(deg * DEG), s = Math.sin(deg * DEG)
  return ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([i, j]) => [x + (i * w * c - j * d * s) / 2, z + (i * w * s + j * d * c) / 2] as const)
}

const LAWNS: readonly (readonly Spot[])[] = [
  // North-east: the one along the round square, and the one along the path.
  [...arc(INNER, 176.5, 88), [42.6, 1.1], [42.6, -17], [32, -19.6], [25.8, -26.2], [17.6, -34], [9.4, -38.6], [6.2, -44.6], [-0.1, -44.6]],
  [[-0.9, -48.8], [4.4, -48.8], [5, -53.3], [16.6, -51.8], [27.8, -45.8], [38, -36.6], [45.8, -26.2], [51.4, -17.4], [47.7, -15.4], [47.7, 1.1], ...arc(LAWN, 91, 181)],
  // South-east, behind the wall with the letters.
  [...arc(INNER + 1.1, 71, 19.6), [11.5, 42], [18.2, 40.6], [22.6, 37], [25.8, 31], [25.2, 21.6], [30.4, 19.2], [41.5, 19.2], [42.5, 9.6]],
  [[47.1, 9.6], ...arc(LAWN, 80, 13.8), [12.4, 47], [18.2, 44.7], [24.7, 45.8], [34, 40.2], [42.2, 31], [49, 22.2], [46.9, 19]],
  // South-west, the thickest, with a pocket of sand that one enters from the south.
  [...arc(INNER, -1, -64.5), [-53.4, 20], ...arc(LAWN, -69.5, 2.4), [1.7, 48.6], [-5.8, 49.3], [-8.3, 53], [-16.5, 52], [-25.3, 47.9], [-24.7, 44.8], [-15.5, 46.3], [-6.2, 44.5], [1.1, 44.5]],
  // West: the bed of the two figs, and the strip that runs north from it.
  [...arc(LAWN, -131, -81.2), [-48.4, 6.9], [-31.4, 5.4], [-25.8, 2.6], [-24.8, -1], [-27.8, -4.6], [-35, -6], [-45.3, -4.7], ...arc(53.8, -93.5, -131)],
  // The corner of the north way, and the two beds that stand alone in the paving.
  [...arc(LAWN, -167.4, -150), [-20.6, -50.6], [-18, -45.4], [-10.6, -47.2]],
  slab(-13.4, -27.6, 4.6, 4, -20),
  slab(-36.4, -40.6, 5.4, 5.4, 45), slab(-17.4, -38, 1.7, 1.7, 0),
]
const SAND: readonly (readonly Spot[])[] = [
  [[4.4, -48.8], [6.2, -44.6], [9.4, -38.6], [17.6, -34], [25.8, -26.2], [32, -19.6], [42.6, -17], [47.7, -15.4], [51.4, -17.4], [45.8, -26.2], [38, -36.6], [27.8, -45.8], [16.6, -51.8], [5, -53.3]],
  [[18.2, 40.6], [22.6, 37], [25.8, 31], [25.2, 21.6], [30.4, 19.2], [46.9, 19], [49, 22.2], [42.2, 31], [34, 40.2], [24.7, 45.8], [18.2, 44.7]],
  [[-6.2, 44.5], [-15.5, 46.3], [-24.7, 44.8], [-25.3, 47.9], [-16.5, 52], [-8.3, 53], [-5.8, 49.3]],
]
/** The rubber of the playground: the big sheet of the slide, and the small one. */
const RUBBER: readonly (readonly Spot[])[] = [
  [[30.2, 1.7], [40.8, 2.2], [40.6, 4.2], [42.4, 4.4], [42, 8.4], [31, 7.6], [30.6, 6], [29.6, 5.8]],
  [[48.4, 2.6], [55.6, 2], [56.2, 8.6], [54.2, 9], [54, 7.6], [48.6, 8.6]],
]
/** The planted belt between the path and the road, on the side without tram. */
const BELT = [[84, 182], [192.5, 257]] as const
const STONE = 0, GRASS = 1, EARTH = 2, BLUE = 3, EDGE = 4, SOIL = 5
const EDGE_WIDE = 0.2, EDGE_HIGH = 0.17

const VERTEX = /* glsl */ `
attribute vec2 aKind;
varying vec3 vP;
varying float vLit;
flat varying int vKind;
void main() {
  vec4 at = modelMatrix * vec4(position, 1.0);
  vP = at.xyz; vKind = int(aKind.x + 0.5); vLit = aKind.y;
  gl_Position = projectionMatrix * viewMatrix * at;
}
`
const fragment = (x: number, z: number): string => /* glsl */ `
${COMMON}
varying vec3 vP;
varying float vLit;
flat varying int vKind;
void main() {
  vec2 p = vP.xz, at = p - vec2(${x.toFixed(1)}, ${z.toFixed(1)}), g = mat2(0.9936, 0.1132, -0.1132, 0.9936) * at; // the courses follow the north way in
  float far = length(vP - cameraPosition), px = far * 0.001, near = 1.0 - smoothstep(12.0, 60.0, far), out_ = length(at);
  float broad = fbm(p * 0.085 + 3.0), cloud = noise(p * 0.9 + 5.0), shine = 0.0, hold = 0.66, fall = 0.85;
  vec3 c;
  if (vKind == ${STONE}) {
    float ring = step(${(LAWN + 0.05).toFixed(2)}, out_), turn = atan(at.x, at.y);
    // Slabs of two feet by four, no two alike, and the odd dark one: that is what makes the streaks one sees from the air.
    float col = floor(g.x / 0.6), row = g.y / 1.2 + hash1(col + 7.0), one = hash2(vec2(col, floor(row))), other = hash2(vec2(col + 41.0, floor(row)));
    float plain = 1.0 - smoothstep(0.16, 0.50, px);
    vec2 rim = vec2(0.5 - abs(fract(g.x / 0.6) - 0.5), 0.5 - abs(fract(row) - 0.5)) * vec2(0.6, 1.2);
    c = vec3(0.43, 0.42, 0.405) * mix(1.0, (0.78 + 0.40 * one) * (1.0 - 0.22 * step(0.90, other)), plain) * (1.0 + (one - 0.5) * vec3(0.07, 0.0, -0.06) * plain);
    c *= 1.0 - 0.45 * smoothstep(0.012 + px * 0.6, 0.004, min(rim.x, rim.y)) * (1.0 - smoothstep(0.03, 0.12, px));
    // Streaks of a dozen slabs, and the stain that the spray of the fountain has left round it.
    c *= 0.86 + 0.30 * noise(vec2(g.x * 1.1, g.y * 0.22));
    c *= 1.0 - 0.22 * smoothstep(21.0, 13.0, out_ + 5.0 * (broad - 0.5));
    if (near > 0.0) c *= 1.0 + near * 0.30 * (sharp(p * 55.0) - 0.5);
    // The path round the lawns is a cycle lane but for the east, with its white line.
    float red = ring * step(0.0, -sin(turn - 0.10));
    c = mix(c, vec3(0.235, 0.085, 0.062) * (0.8 + 0.4 * cloud), red);
    c = mix(c, vec3(0.55), red * smoothstep(0.07 + px * 0.3, 0.05, abs(out_ - ${((LAWN + PATH) / 2).toFixed(2)})) * step(0.45, fract(turn * 14.0)) * (1.0 - smoothstep(0.10, 0.30, px)));
    // Discs of colour, a hundred or so, that the children jump over.
    vec2 cell = floor(g / 2.35), of = (fract(g / 2.35) - 0.5) * 2.35 - (vec2(hash2(cell + 3.0), hash2(cell + 9.0)) - 0.5) * 1.1;
    float tone = hash2(cell + 17.0), patch_ = step(g.x, -15.5) * step(g.y, -8.0) * step(-37.5, g.y) * step(${(INNER + 1.5).toFixed(1)}, out_) * step(out_, 52.0);
    vec3 paint = tone < 0.30 ? vec3(0.035, 0.075, 0.18) : tone < 0.50 ? vec3(0.06, 0.24, 0.32) : tone < 0.70 ? vec3(0.42, 0.07, 0.085) : tone < 0.84 ? vec3(0.55, 0.36, 0.05) : vec3(0.36, 0.42, 0.48);
    c = mix(c, paint * (0.85 + 0.3 * cloud), patch_ * step(hash2(cell + 29.0), 0.82) * smoothstep(0.52 + px * 0.5, 0.50 - px * 0.5, length(of)) * 0.92);
    // Where people walk, the snow does not last: round the fountain and along the ways in.
    fall = 0.70; hold = 0.80 + 0.16 * (1.0 - smoothstep(18.0, 26.0, out_)); shine = 0.5;
  } else if (vKind == ${GRASS}) {
    // Mown in rings round the square, a metre and a half to a pass, one way and the other.
    vec3 blades = px < 0.20 ? mix(textureLod(uSurface, vec3(p * 0.5, 3.0), max(log2(px * 256.0) - 0.5, 0.0)).rgb * 2.0, vec3(1.0), smoothstep(0.10, 0.20, px)) : vec3(1.0);
    float pass_ = smoothstep(-0.25, 0.25, sin(out_ * 2.094)) - 0.5, worn = smoothstep(0.60, 0.74, fbm(p * 0.21 + 17.0));
    c = vec3(0.075, 0.165, 0.036) * blades * (0.74 + 0.55 * broad) * (1.0 + 0.26 * pass_) * (0.86 + 0.28 * cloud);
    c = mix(c, vec3(0.135, 0.135, 0.052) * blades, 0.55 * worn);
    if (near > 0.0) { float tuft = noise(p * 5.3), blade = sharp(p * vec2(75.0, 28.0) + 4.0 * tuft); c *= mix(1.0, 0.45 + 0.60 * tuft + 0.60 * blade, near); }
    // Under the flowers, more flowers.
    float turn = degrees(atan(at.x, at.y)), bed = ${FLOWERS.map(([from, to, r]) => `step(abs(turn - ${((from + to) / 2).toFixed(1)}), ${((to - from) / 2 + 0.6).toFixed(1)}) * step(abs(out_ - ${(r + 0.85).toFixed(2)}), 0.82)`).join(' + ')};
    if (bed > 0.5) { float head = sharp(p * 5.2); c = mix(mix(vec3(0.030, 0.050, 0.018), vec3(0.42, 0.016, 0.026), smoothstep(0.30, 0.46, head)), vec3(0.27, 0.018, 0.022), smoothstep(0.10, 0.3, px)); }
    hold = 0.88 + 0.3 * bed; fall = 0.62;
  } else if (vKind == ${EARTH}) {
    float grit = near > 0.0 ? sharp(p * 34.0) : 0.5, leaves_ = step(0.72, sharp(p * 5.1)) * (1.0 - smoothstep(0.05, 0.16, px));
    c = vec3(0.42, 0.305, 0.185) * (0.72 + 0.36 * broad + 0.24 * cloud) * (0.85 + 0.3 * grit);
    c = mix(c, vec3(0.16, 0.085, 0.03), 0.55 * leaves_);
    hold = 0.86;
  } else if (vKind == ${BLUE}) {
    vec2 big = at - vec2(36.0, 4.7), small_ = at - vec2(52.2, 5.4);
    float wave = min(abs(length(big) - 2.4), abs(length(small_) - 1.9));
    c = mix(vec3(0.022, 0.100, 0.205), vec3(0.075, 0.27, 0.40), smoothstep(0.42 + px, 0.40 - px, wave)) * (0.85 + 0.3 * sharp(p * 60.0) * near + 0.15 * (1.0 - near));
    hold = 0.90; shine = 0.4;
  } else if (vKind == ${EDGE}) {
    float joint = near > 0.0 ? smoothstep(0.02, 0.008, abs(fract((p.x + p.y) * 0.9) - 0.5)) * near : 0.0;
    c = vec3(0.42, 0.405, 0.375) * (0.86 + 0.28 * cloud) * (1.0 - 0.4 * joint);
    hold = 0.62;
  } else {
    // Bark chips and low ground cover.
    float chip = near > 0.0 ? sharp(p * 26.0) : 0.5, low = smoothstep(0.42, 0.60, noise(p * 1.35 + 2.0) * 0.6 + 0.4 * broad);
    c = mix(vec3(0.080, 0.052, 0.032) * (0.6 + 0.8 * chip), vec3(0.050, 0.092, 0.030) * (0.55 + 0.9 * noise(p * 6.0)), low);
    hold = 0.78;
  }
  vec4 lie = lain(p * 0.62, hold - 1.1 * (broad - 0.5), px);
  float deep = lie.w + near * (0.10 * (sharp(p * 7.0) - 0.5) + 0.07 * (sharp(p * 23.0) - 0.5)), cover = smoothstep(mix(-0.05, 0.0, near), mix(0.20, 0.10, near), deep) * fall * uSnow;
  if (vLit < 0.9) cover = 0.0; // a side
  c *= 1.0 - 0.20 * smoothstep(-0.24, -0.03, lie.w) * uSnow * step(0.1, shine);
  c = mix(c, vec3(0.68, 0.73, 0.82) * lie.z, cover);
  vec4 m = streetLight(p);
  c *= (m.rgb * 1.08 + uSkyLight * m.a * 0.95) * vLit + beam(vP) * 0.6;
  if (shine > 0.0) {
    vec3 V = normalize(vP - cameraPosition), R = reflect(V, vec3(0.0, 1.0, 0.0));
    float fres = 0.03 + 0.92 * pow(1.0 - max(-V.y, 0.0), 5.0);
    vec3 mirrored = streetLight(p + R.xz / max(R.y, 0.09) * 2.5).rgb;
    c += shine * (1.0 - cover) * fres * ((mirrored * mirrored * 1.5 + mirrored * 0.4) * 1.4 + uSkyLight * m.a * 1.1);
  }
  gl_FragColor = vec4(air(c, vP), 1.0);
${OUTPUT}
}
`

export function islandGround(shared: Shared, middle: readonly [number, number], basin: number): THREE.Mesh {
  const position: number[] = [], kind: number[] = []
  const flat = (outline: readonly Spot[], y: number, what: number, holes: readonly (readonly Spot[])[] = []): void => {
    const points = (line: readonly Spot[]): THREE.Vector2[] => line.map(([x, z]) => new THREE.Vector2(x, z))
    const all = [outline, ...holes].flat()
    for (const triangle of THREE.ShapeUtils.triangulateShape(points(outline), holes.map(points))) for (const i of triangle) { position.push(all[i]![0], y, all[i]![1]); kind.push(what, 1) }
  }
  // From the top down, so that what lies under is not worked out twice: first the lawns and their edge, last the paving.
  for (const lawn of LAWNS) {
    flat(lawn, 0.12, GRASS)
    const turned = THREE.ShapeUtils.area(lawn.map(([x, z]) => new THREE.Vector2(x, z))) < 0 ? -1 : 1, n = lawn.length
    const aside = lawn.map((_, i): Spot => {
      const [ax, az] = lawn[(i + n - 1) % n]!, [bx, bz] = lawn[(i + 1) % n]!, l = Math.hypot(bx - ax, bz - az) || 1
      return [(turned * (bz - az)) / l, (-turned * (bx - ax)) / l]
    })
    const at = (i: number, off: number, y: number): readonly [number, number, number] => [lawn[i % n]![0] + aside[i % n]![0] * off, y, lawn[i % n]![1] + aside[i % n]![1] * off]
    for (let i = 0; i < n; i += 1) for (const [a, b, c, d, lit] of [
      [at(i, 0, EDGE_HIGH), at(i + 1, 0, EDGE_HIGH), at(i, EDGE_WIDE, EDGE_HIGH), at(i + 1, EDGE_WIDE, EDGE_HIGH), 1],
      [at(i, EDGE_WIDE, EDGE_HIGH), at(i + 1, EDGE_WIDE, EDGE_HIGH), at(i, EDGE_WIDE, 0), at(i + 1, EDGE_WIDE, 0), 0.6],
    ] as const) { for (const v of [a, c, b, b, c, d]) { position.push(...v); kind.push(EDGE, lit) } }
  }
  for (const sand of SAND) flat(sand, 0.075, EARTH)
  for (const sheet of RUBBER) flat(sheet, 0.075, BLUE)
  for (const [from, to] of BELT) flat([...arc(PATH, from, to), ...arc(PATH + 5, to, from)], 0.05, SOIL)
  flat(arc(PATH, 0, 360).slice(1), 0.03, STONE, [arc(basin - 0.4, 0, 360).slice(1)])
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3)).setAttribute('aKind', new THREE.Float32BufferAttribute(kind, 2))
  const material = new THREE.ShaderMaterial({ vertexShader: VERTEX, fragmentShader: fragment(...(middle as [number, number])), uniforms: { ...shared }, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 })
  const ground = new THREE.Mesh(geometry, material)
  ground.position.set(middle[0], 0, middle[1])
  // Before the streets: what the map says of this ground lies under it, and is not worth working out.
  ground.renderOrder = -1
  return ground
}
