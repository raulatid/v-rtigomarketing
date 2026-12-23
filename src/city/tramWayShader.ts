/** The tramway: setts, grass or the grid of a junction with the rails let into them, the platforms of its stops, and its wire. */
import { COMMON, OUTPUT } from './glsl'

export const WAY_VERTEX = /* glsl */ `
attribute vec4 aWay; // metres to the left of its middle, metres along it, what it is, half its width
varying vec3 vP;
varying vec3 vAt;
flat varying float vKind;
void main() {
  vP = position;
  vAt = aWay.xyw;
  vKind = aWay.z;
  gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
}
`

export const WAY_FRAGMENT = /* glsl */ `
${COMMON}
varying vec3 vP;
varying vec3 vAt;
// 0 setts, 1 grass, 2 junction, 3 setts with grass beside them, 4 platform, 5 its side
flat varying float vKind;
/** How much of a pixel a stripe takes, however thin it is. */
float stripe(float d, float wide, float px) { return clamp((d + wide * 0.5) / px + 0.5, 0.0, 1.0) - clamp((d - wide * 0.5) / px + 0.5, 0.0, 1.0); }
void main() {
  vec3 V = normalize(vP - cameraPosition);
  float far = length(vP - cameraPosition), across = vAt.x, run = vAt.y;
  vec2 p = vP.xz;
  float px = max(far * 0.0009, 0.0008), pxAcross = clamp(fwidth(across), 0.0008, 1.5);
  float near = 1.0 - smoothstep(12.0, 60.0, far);
  vec4 m = streetLight(p);
  if (vKind > 4.5) {
    // The side of a platform, or of a ramp: stone, dirty from below.
    float up = clamp((vP.y + 0.13) / 0.4, 0.0, 1.0);
    vec3 c = vec3(0.17, 0.155, 0.14) * (0.35 + 0.65 * up) * (0.75 + 0.5 * noise(vec2(run * 3.0, vP.y * 9.0)));
    c *= 1.0 - 0.5 * near * smoothstep(0.02 + px, 0.006, abs(fract(run + 0.5) - 0.5));
    // The edge of the setts, level with a pavement: no more than a line, as pale as they are.
    c = mix(c, mix(vec3(0.30, 0.25, 0.20), vec3(0.62, 0.66, 0.72), 0.55 * uSnow * noise(p * 0.8)), step(-0.01, vP.y) * step(vP.y, 0.016));
    gl_FragColor = vec4(air(c * (m.rgb * 0.75 + uSkyLight * m.a * 0.5 + beam(vP) * 0.7), vP), 1.0);
    ${OUTPUT}
    return;
  }
  float lane = abs(across), rail = abs(lane - 0.7455), broad = fbm(p * 0.085 + 3.0), fine = noise(p * 0.31 + 7.0);
  bool platform = vKind > 3.5, junction = !platform && vKind > 1.5 && vKind < 2.5;
  bool grass = !platform && !junction && (vKind > 0.5 && vKind < 1.5 || vKind > 2.5 && lane > 1.42);
  bool setts = !platform && !junction && !grass;

  float layer = grass ? 3.0 : junction ? 0.0 : 7.0, size = grass ? 0.5 : junction ? 0.42 : 0.8;
  vec3 photo = px < 0.20 ? mix(texture(uSurface, vec3(p * size, layer)).rgb * 2.0, vec3(1.0), smoothstep(0.12, 0.20, px)) : vec3(1.0);
  vec3 relief = near > 0.0 ? texture(uSurface, vec3(p * size, layer + 8.0)).rgb : vec3(0.5);
  vec3 albedo = grass ? vec3(0.055, 0.085, 0.030) * photo : vec3(0.058, 0.060, 0.064) * photo;
  float hold = grass ? 0.30 : junction ? 0.84 : 0.56, slick = grass ? 0.0 : junction ? 1.0 : 0.75;
  vec2 tip = vec2(0.0);
  if (grass && vKind < 1.5) {
    // In the grass each rail runs between two bands of concrete.
    float band = stripe(rail, 0.22, pxAcross);
    albedo = mix(albedo, vec3(0.21, 0.20, 0.185) * (0.6 + 0.4 * photo.g), band);
    hold = mix(hold, 0.56, band);
  } else if (setts || platform) {
    vec2 q = vec2(run / 0.205, across / 0.105);
    q.x += 0.5 * mod(floor(q.y), 2.0);
    vec2 piece = floor(q), from = fract(q), rim = min(from, 1.0 - from) * vec2(0.205, 0.105);
    float one = hash2(piece), other = hash2(piece + 31.0), plain = 1.0 - smoothstep(0.016, 0.060, px);
    albedo = (platform ? vec3(0.255, 0.215, 0.185) : vec3(0.345, 0.225, 0.120)) * mix(vec3(1.0), photo, 0.6);
    albedo *= mix(vec3(1.0), (1.0 + (one - 0.5) * vec3(0.18, 0.0, -0.20)) * (0.70 + 0.52 * other) * (1.0 - 0.4 * step(0.965, one)), plain);
    float joint = smoothstep(0.0085 + px, 0.0025, min(rim.x, rim.y)) * plain;
    albedo *= 1.0 - 0.62 * joint;
    tip = (vec2(hash2(piece + 5.0), hash2(piece + 9.0)) - 0.5) * 0.12 * near * plain;
    if (platform) {
      float edge = vAt.z - lane;
      vec2 stud = abs(fract(vec2(run, across) / 0.066) - 0.5) * 0.066;
      float tactile = stripe(edge - 0.66, 0.40, pxAcross), dots = smoothstep(0.016 + px, 0.012, length(stud)) * (1.0 - smoothstep(0.006, 0.02, px));
      albedo = mix(albedo, vec3(0.62, 0.43, 0.06) * (0.62 + 0.5 * dots + 0.15 * photo.r), tactile);
      albedo = mix(albedo, vec3(0.50, 0.47, 0.43) * (0.75 + 0.25 * photo.r) * (1.0 - 0.5 * near * smoothstep(0.012 + px, 0.004, abs(fract(run) - 0.5))), stripe(edge - 0.16, 0.32, pxAcross));
      hold = 0.60 + 0.12 * tactile;
    }
  }
  if (junction) {
    float crack = near > 0.0 ? smoothstep(0.012, 0.003, abs(sharp(p * 0.55 + 2.0 * noise(p * 1.4)) - 0.5)) * near * step(0.45, broad) : 0.0;
    albedo *= 1.0 - 0.6 * crack;
    // The yellow grid nobody may stop on, worn where the wheels go.
    vec2 g = abs(fract(vec2(run + across, run - across) / 1.9) - 0.5) * 1.9;
    float lines = max(stripe(g.x, 0.16, px * 1.4), stripe(g.y, 0.16, px * 1.4));
    float worn = smoothstep(0.24, 0.55, fbm(p * 2.6) * 0.75 + 0.12 * photo.r + 0.14 * noise(p * 0.3));
    albedo = mix(albedo, vec3(0.62, 0.41, 0.035) * (0.7 + 0.3 * photo.r), lines * worn * 0.85);
  }
  albedo *= 0.74 + 0.40 * broad + 0.16 * fine;
  // Iron dust and brake sand along the rails.
  float rust = platform ? 0.0 : smoothstep(0.34, 0.03, rail + 0.10 * (fine - 0.5));
  albedo *= mix(vec3(1.0), vec3(0.60, 0.46, 0.36), rust * 0.75);
  vec3 N = normalize(vec3((relief.r - 0.5) * 1.6 * near + tip.x, 1.0, (relief.g - 0.5) * 1.6 * near + tip.y));

  // Snow lies between the rails and beside them; the wheels keep the rails themselves, and what passes over them, clear.
  hold -= 1.5 * (broad - 0.5);
  vec4 lie = lain(p * 0.62, hold + (relief.b - 0.5) * 0.12, px);
  float ragged = noise(p * 2.7) + 0.5 * noise(p * 7.0) - 0.75;
  float swept = platform ? 1.0 : smoothstep(0.07, 0.24, rail + 0.09 * ragged) * mix(1.0, smoothstep(0.0, 0.25, lane - 1.02 + 0.2 * ragged) + step(lane, 0.7455), 0.55);
  float deep = lie.w + (near > 0.0 ? near * (0.10 * (sharp(p * 7.0) - 0.5) + 0.07 * (sharp(p * 23.0) - 0.5)) : 0.0);
  float cover = smoothstep(mix(-0.09, 0.0, near), mix(0.24, 0.10, near), deep) * (junction ? 0.55 : 0.92) * swept * uSnow;
  vec3 grain = near > 0.0 ? texture(uSurface, vec3(p * 0.37, 5.0)).rgb : vec3(0.5);
  float thaw = smoothstep(-0.24, -0.03, lie.w) * uSnow;
  albedo *= 1.0 - 0.26 * thaw;
  albedo = mix(albedo, vec3(0.72, 0.76, 0.84) * lie.z * (0.7 + 0.6 * grain.r) * (junction ? 0.55 : 0.94), cover);
  N = normalize(mix(N, vec3((grain.r - 0.5) * 1.1, 1.0, (grain.g - 0.5) * 1.1), cover));

  // The rail: its worn head shines, the groove beside it is a black line, and rubber holds both.
  float head = 0.0, groove = 0.0;
  if (!platform) {
    float inward = 0.7455 - lane;
    head = stripe(rail, 0.060, pxAcross);
    groove = stripe(inward - 0.050, 0.040, pxAcross) + 0.7 * stripe(inward - 0.082, 0.022, pxAcross) + 0.7 * stripe(inward + 0.042, 0.022, pxAcross);
    groove = min(groove, 1.0 - head) * mix(1.0, 0.45, smoothstep(0.012, 0.07, pxAcross));
    albedo = mix(albedo, vec3(0.012, 0.011, 0.010), groove);
    N = normalize(mix(N, vec3(0.0, 1.0, 0.0), head));
  }

  vec3 light = m.rgb * (0.70 + 0.55 * dot(N, normalize(vec3(0.55, 0.7, 0.35)))) + uSkyLight * m.a * 0.95 + beam(vP) * 0.6;
  vec3 color = albedo * light;
  float pool = grass ? 0.0 : smoothstep(0.60, 0.66, fbm(p * 0.17 + 9.0) + 0.05 * (photo.r - 1.0)) * (1.0 - cover);
  float wet = (1.0 - cover) * (1.0 - groove) * slick * (0.35 + 0.65 * max(pool, thaw * 0.6));
  color *= 1.0 - 0.35 * pool;
  vec3 R = reflect(V, normalize(mix(vec3(0.0, 1.0, 0.0), N, 0.22 * (1.0 - pool))));
  float grazing = pow(1.0 - max(-V.y, 0.0), 5.0), fres = 0.03 + 0.05 * pool + 0.92 * grazing;
  vec3 mirrored = vec3(0.0);
  vec2 away = R.xz / max(R.y, 0.09);
  if (far > 90.0 || max(wet * fres, head) < 0.02) mirrored = streetLight(p + away * 2.5).rgb;
  else for (int i = 1; i <= 4; i++) mirrored += streetLight(p + away * float(i) * 1.25).rgb * 0.25;
  mirrored = mirrored * mirrored * 1.5 + mirrored * 0.4;
  color += wet * fres * (mirrored * 1.4 + uSkyLight * m.a * 1.1);
  if (head > 0.0) {
    float polish = 0.72 + 0.4 * noise(vec2(run * 0.7, across * 40.0)) - 0.25 * step(0.72, noise(vec2(run * 5.0, across * 90.0)));
    vec3 steel = vec3(0.42, 0.43, 0.45) * polish;
    color = mix(color, steel * (light * 0.45 + (0.45 + 0.55 * grazing) * (mirrored * 1.6 + uSkyLight * m.a * 1.7)), head);
  }
  gl_FragColor = vec4(air(color, vP), 1.0);
${OUTPUT}
}
`

/** The wire: a dark line that keeps a pixel's width and gives up darkness instead. */
export const WIRE_VERTEX = /* glsl */ `
attribute vec3 aFrom;
attribute vec4 aTo; // and its thickness
uniform float uHeight;
varying float vDark;
varying vec3 vP;
void main() {
  vec4 a = viewMatrix * vec4(aFrom, 1.0), b = viewMatrix * vec4(aTo.xyz, 1.0);
  const float NEAR = 0.3;
  if (a.z > -NEAR && b.z > -NEAR) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  if (a.z > -NEAR) a = mix(a, b, (-NEAR - a.z) / (b.z - a.z));
  if (b.z > -NEAR) b = mix(b, a, (-NEAR - b.z) / (a.z - b.z));
  vec4 A = projectionMatrix * a, B = projectionMatrix * b;
  float aspect = projectionMatrix[1][1] / projectionMatrix[0][0];
  vec2 way = (B.xy / B.w - A.xy / A.w) * vec2(aspect, 1.0);
  way = length(way) > 1e-6 ? normalize(way) : vec2(1.0, 0.0);
  vec4 P = mix(A, B, position.x);
  float real = aTo.w * 0.25 * projectionMatrix[1][1] * uHeight / P.w, shown = max(real, 0.75);
  P.xy += vec2(-way.y, way.x) * position.y * shown * 2.0 / (uHeight * vec2(aspect, 1.0)) * P.w;
  gl_Position = P;
  vP = mix(aFrom, aTo.xyz, position.x);
  vDark = min(1.0, real / shown) * smoothstep(420.0, 260.0, P.w);
}
`
export const WIRE_FRAGMENT = /* glsl */ `
${COMMON}
varying float vDark;
varying vec3 vP;
void main() {
  vec4 m = streetLight(vP.xz);
  gl_FragColor = vec4(air(vec3(0.05, 0.047, 0.045) * (m.rgb * upWall(vP.y) + uSkyLight * 0.5), vP), vDark);
${OUTPUT}
}
`
