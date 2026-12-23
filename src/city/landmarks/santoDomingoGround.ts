/**
 * The ground of the square of Santo Domingo: setts of brown granite in courses,
 * crossed by bands of a darker one that cut it into triangles, a drain along the
 * way that everybody takes, the sand under the great fig and the blue court of
 * the school. Laid over what the map says, like the island of the Circular.
 */
import * as THREE from 'three'
import { COMMON, OUTPUT } from '../glsl'
import type { Shared } from '../materials'
import type { Point } from './mason'
import { Frame } from './santoDomingoKit'
import { BEDS, GROVE, onGrove } from './santoDomingoPlan'

const SETTS = 0, SAND = 1, COURT = 2
/** Its edges run on under the houses: what one sees is where their walls stand. */
const EDGE: readonly Point[] = [[-99, -276], [-77, -276], [-76, -283], [-58, -290.4], [-28, -301.4], [-14, -306.4], [-14, -345.4], [-66, -346], [-84, -344.8], [-88.6, -352], [-104.6, -352], [-105.4, -342.6], [-103, -335], [-96.8, -313], [-102.6, -311.4], [-97.8, -292.4], [-100, -288.6]]
/** Beside the church, in the frame of its front. */
const COURT_AT = { u: [25, 31], d: [-45, -14.5] } as const
/** Metres between two bands. */
const TRIANGLE = 9.2

const VERTEX = /* glsl */ `
attribute vec4 aSpot; // what it is, and where in it
varying vec3 vP;
varying vec3 vSpot;
void main() {
  vP = position; vSpot = aSpot.yzw * vec3(1.0, 1.0, 0.0) + vec3(0.0, 0.0, aSpot.x);
  gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
}
`
const FRAGMENT = /* glsl */ `
${COMMON}
varying vec3 vP;
varying vec3 vSpot;
void main() {
  vec2 p = vP.xz, at = p - vec2(-70.0, -304.0), g = mat2(0.9374, 0.3483, -0.3483, 0.9374) * at; // along the row of houses to the south
  float far = length(vP - cameraPosition), px = max(length(dFdx(vP)), length(dFdy(vP))), near = 1.0 - smoothstep(0.02, 0.09, px);
  float broad = fbm(p * 0.085 + 3.0), cloud = noise(p * 0.9 + 5.0), shine = 0.0, hold = 0.72, fall = 0.88;
  vec3 c;
  int kind = int(vSpot.z + 0.5);
  if (kind == ${SETTS}) {
    vec3 k = vec3(g.y, dot(g, vec2(0.8660, -0.5)), dot(g, vec2(-0.8660, -0.5))) / ${TRIANGLE.toFixed(1)}, to = abs(fract(k + 0.5) - 0.5) * ${TRIANGLE.toFixed(1)};
    float line = min(to.x, min(to.y, to.z)), band = 1.0 - smoothstep(0.27 - px * 0.5, 0.27 + px * 0.5, line);
    // In each triangle the courses run along another of its sides.
    vec3 cell = floor(k);
    float turn = mod(cell.x + 2.0 * cell.y, 3.0), a = turn < 0.5 ? 0.0 : turn < 1.5 ? 1.0472 : -1.0472;
    vec2 q = mat2(cos(a), sin(a), -sin(a), cos(a)) * g / vec2(0.21, 0.125);
    q.x += 0.5 * mod(floor(q.y), 2.0);
    vec2 sett = floor(q), rim = (0.5 - abs(fract(q) - 0.5)) * vec2(0.21, 0.125);
    float one = hash2(sett), other = hash2(sett + 31.0), plain = 1.0 - smoothstep(0.05, 0.12, px);
    c = mix(vec3(0.270, 0.232, 0.195), vec3(0.235, 0.215, 0.200), smoothstep(0.35, 0.65, broad)) * mix(1.0, 0.72 + 0.56 * one, plain) * (1.0 + (other - 0.5) * vec3(0.16, 0.0, -0.12) * plain);
    c *= 0.94 + 0.10 * turn;
    c = mix(c, vec3(0.070, 0.073, 0.080) * (0.8 + 0.4 * hash2(floor(g / 0.55))), band * 0.94);
    c *= 1.0 - 0.55 * smoothstep(0.010 + px * 0.6, 0.003, min(rim.x, rim.y)) * (1.0 - smoothstep(0.012, 0.045, px)) * (1.0 - band);
    // The drain, between two courses of slab.
    float drain = abs(g.y - 0.0), grate = 1.0 - smoothstep(0.13 - px * 0.5, 0.13 + px * 0.5, drain);
    c = mix(c, vec3(0.022, 0.024, 0.026) * (1.0 + 1.6 * smoothstep(0.30, 0.24, abs(fract(g.x / 0.05) - 0.5)) * near), grate);
    c *= 0.84 + 0.32 * cloud;
    if (near > 0.0) c *= 1.0 + near * (0.28 * (sharp(p * 55.0) - 0.5) - 0.18 * smoothstep(0.05, 0.0, abs(noise(p * 0.8 + 3.0 * noise(p * 0.23)) - 0.5)));
    // Everybody crosses by the middle: there the snow does not last.
    float way = min(length((p - vec2(-88.0, -303.0)) / vec2(9.0, 22.0)), length((p - vec2(-64.0, -309.0)) / vec2(22.0, 8.0)));
    hold = mix(0.90, 0.70, smoothstep(0.7, 1.4, way)) + 0.05 * band; shine = 0.55;
  } else if (kind == ${SAND}) {
    float grit = near > 0.0 ? sharp(p * 34.0) : 0.5, leaves_ = step(0.66, sharp(p * 9.0)) * (1.0 - smoothstep(0.02, 0.07, px)), root = length(p - vec2(-37.2, -329.6));
    c = vec3(0.40, 0.290, 0.180) * (0.70 + 0.36 * broad + 0.24 * cloud) * (0.85 + 0.3 * grit);
    c = mix(c, vec3(0.17, 0.090, 0.035), 0.55 * leaves_);
    // Under the crown it hardly snows, and nothing dries.
    c *= mix(0.62, 1.0, smoothstep(1.5, 9.0, root));
    // Paths trodden across it, and rings of leaves swept against the stone.
    c *= 1.0 - 0.22 * smoothstep(0.10, 0.02, abs(noise(p * 0.16 + 9.0) - 0.5)) + 0.35 * (noise(p * 0.45) - 0.5);
    hold = mix(1.25, 0.70, smoothstep(6.0, 12.5, root)); fall = 0.80;
  } else {
    // Blue, green round it, with its lines and its two circles.
    vec2 s = vSpot.xy, half_ = vec2(15.25, 3.0), q = abs(s);
    float edge = max(q.x - half_.x + 1.2, q.y - half_.y + 0.45), line = min(abs(edge), min(q.x + step(half_.y - 0.45, q.y), abs(length(s) - 1.5)));
    c = mix(vec3(0.030, 0.105, 0.265), vec3(0.030, 0.135, 0.060), step(0.0, edge)) * (0.85 + 0.3 * cloud);
    c = mix(c, vec3(0.62), smoothstep(0.05 + px * 0.6, 0.04 - px * 0.2, line) * 0.9);
    hold = 0.88; shine = 0.3;
  }
  vec4 lie = lain(p * 0.62, hold - 1.1 * (broad - 0.5), px);
  float deep = lie.w + near * (0.10 * (sharp(p * 7.0) - 0.5) + 0.07 * (sharp(p * 23.0) - 0.5)), cover = smoothstep(mix(-0.05, 0.0, near), mix(0.20, 0.10, near), deep) * fall * uSnow;
  c *= 1.0 - 0.22 * smoothstep(-0.24, -0.03, lie.w) * uSnow * step(0.1, shine);
  c = mix(c, vec3(0.68, 0.73, 0.82) * lie.z, cover);
  vec4 m = streetLight(p);
  c *= m.rgb * 1.08 + uSkyLight * m.a * 0.95 + beam(vP) * 0.6;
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

export function squareGround(shared: Shared): THREE.Mesh {
  const position: number[] = [], spot: number[] = []
  const flat = (ring: readonly Point[], y: number, kind: number, holes: readonly (readonly Point[])[] = [], of: (i: number) => Point = () => [0, 0]): void => {
    const points = (line: readonly Point[]): THREE.Vector2[] => line.map(([x, z]) => new THREE.Vector2(x, z)), all = [ring, ...holes].flat()
    for (const triangle of THREE.ShapeUtils.triangulateShape(points(ring), holes.map(points))) for (const i of triangle) { position.push(all[i]![0], y, all[i]![1]); spot.push(kind, ...of(i), 0) }
  }
  const round = (r: number): Point[] => Array.from({ length: 40 }, (_, i) => onGrove((i / 40) * Math.PI * 2, r))
  flat(round(GROVE.r), 0.045, SAND)
  // What the planters cover is not worth painting; the grove and the one that bites it are cut out as they are.
  flat(EDGE, 0.03, SETTS, [round(GROVE.r - 0.1), ...BEDS.slice(0, 3)])
  const f = new Frame([-96.4, -313.2], [-101.9, -332.2]), { u, d } = COURT_AT, half: Point = [(d[1] - d[0]) / 2, (u[1] - u[0]) / 2]
  const corners: readonly Point[] = [[-1, -1], [1, -1], [1, 1], [-1, 1]]
  flat(corners.map(([i, j]) => f.at((u[0] + u[1]) / 2 + j * half[1], (d[0] + d[1]) / 2 + i * half[0])), 0.03, COURT, [], (i) => [corners[i]![0] * half[0], corners[i]![1] * half[1]])
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3)).setAttribute('aSpot', new THREE.Float32BufferAttribute(spot, 4))
  const ground = new THREE.Mesh(geometry, new THREE.ShaderMaterial({ vertexShader: VERTEX, fragmentShader: FRAGMENT, uniforms: { ...shared }, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }))
  // Before the streets: what the map says of this ground lies under it, and is not worth working out.
  ground.renderOrder = -1
  ground.matrixAutoUpdate = false
  return ground
}
