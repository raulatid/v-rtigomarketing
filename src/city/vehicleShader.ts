/**
 * Cars, vans and buses. The body is a smooth shell; what is glass, lamp, black
 * plastic or a gap between panels comes from one sheet painted by `vehicles.ts`,
 * so the same few lines draw them all, near and far.
 */
import { COMMON, OUTPUT } from './glsl'
import { dusky } from './nightSky'

export const VEHICLE_VERTEX = /* glsl */ `
attribute vec4 aPart; // place on the sheet, what it is, -
attribute vec2 aHub; // a wheel's axle: height, and place along the car
attribute vec4 aState; // lamps lit, brakes on, turn of the wheels, snow lying on it
attribute vec4 aLooks; // steering, metallic (+2 for a taxi), blur of the wheels, seed
attribute vec4 aCabin; // half width, roof, front seats, end of the cabin
attribute vec3 aLampA; // the two street lamps nearest to it
attribute vec3 aLampB;
uniform float uSnow;
varying vec3 vP;
varying vec3 vN;
varying vec3 vAt;
varying vec2 vSheet;
flat varying float vKind;
flat varying vec3 vPaint;
flat varying vec3 vEye;
flat varying vec4 vState;
flat varying vec4 vLooks;
flat varying vec4 vCabin;
flat varying vec3 vLampA;
flat varying vec3 vLampB;
void main() {
  vec3 p = position, n = normal;
  vKind = aPart.z;
  if (vKind > 1.5 && vKind < 3.5) {
    float c = cos(aState.z), s = sin(aState.z);
    vec2 q = vec2(p.y - aHub.x, p.z - aHub.y);
    p.yz = vec2(q.x * c - q.y * s + aHub.x, q.x * s + q.y * c + aHub.y);
    n.yz = vec2(n.y * c - n.z * s, n.y * s + n.z * c);
    if (aHub.y > 0.0) {
      c = cos(aLooks.x); s = sin(aLooks.x);
      vec2 h = vec2(p.x - sign(p.x) * (aCabin.x - 0.1), p.z - aHub.y);
      p.x += h.x * c + h.y * s - h.x;
      p.z += h.y * c - h.x * s - h.y;
      n.xz = vec2(n.x * c + n.z * s, n.z * c - n.x * s);
    }
  } else {
    // Only taxis carry their sign; and brakes bow the nose.
    if (vKind > 4.5 && aLooks.y < 1.5) p = vec3(0.0, 0.5, 0.0);
    if (vKind < 0.5) p.y += aState.w * uSnow * 0.055 * smoothstep(0.55, 0.95, n.y);
    p.y -= p.z * aState.y * 0.007;
  }
  mat3 turn = mat3(instanceMatrix);
  vec4 w = instanceMatrix * vec4(p, 1.0);
  vP = w.xyz;
  vN = turn * n;
  vAt = p;
  vEye = (cameraPosition - instanceMatrix[3].xyz) * turn;
  vSheet = aPart.xy;
  vPaint = instanceColor;
  vState = aState;
  vLooks = aLooks;
  vCabin = aCabin;
  vLampA = aLampA;
  vLampB = aLampB;
  gl_Position = projectionMatrix * viewMatrix * w;
}
`

export const VEHICLE_FRAGMENT = /* glsl */ `
${COMMON}
uniform sampler2D uSheet;
varying vec3 vP;
varying vec3 vN;
varying vec3 vAt;
varying vec2 vSheet;
flat varying float vKind;
flat varying vec3 vPaint;
flat varying vec3 vEye;
flat varying vec4 vState;
flat varying vec4 vLooks;
flat varying vec4 vCabin;
flat varying vec3 vLampA;
flat varying vec3 vLampB;

/** What a polished panel sees: snow and lamplight below, house fronts across the street, the cloud above. */
vec3 street(vec3 p, vec3 R, bool close) {
  float away = min(R.y > 0.0 ? 4.5 / (R.y + 0.3) : (p.y + 0.13) / max(-R.y, 0.05), 15.0);
  vec3 l = streetLight(p.xz + R.xz * away).rgb;
  vec3 h = p + R * (7.5 / max(length(R.xz), 0.2));
  vec3 fronts = l * (0.10 + 0.42 * exp(-max(h.y, 0.0) * 0.45)) + uSkyLight * 0.10;
  if (close) {
    vec2 cell = vec2((h.x + h.z) / 2.7, h.y / 3.05), f = abs(fract(cell) - 0.5);
    fronts += vec3(1.0, 0.62, 0.32) * step(0.62, hash2(floor(cell))) * smoothstep(0.27, 0.19, f.x) * smoothstep(0.35, 0.27, f.y) * 0.42;
  }
  vec3 sky = mix(${dusky(0.115, 0.11, 0.135)}, ${dusky(0.045, 0.062, 0.115)}, smoothstep(0.15, 0.9, R.y));
  vec3 above = mix(fronts, sky, smoothstep(10.0, 13.5, h.y));
  return mix(l * 0.26 + uSkyLight * 0.30, above, smoothstep(-0.07, 0.03, R.y));
}

/** Through the glass: the far windows, the seats before them, whoever drives. */
vec3 cabin(vec3 p, vec3 d, vec3 outside) {
  bool bus = vCabin.x > 1.15;
  d = mix(d, vec3(1e-3), vec3(lessThan(abs(d), vec3(1e-3))));
  vec3 lo = vec3(-vCabin.x + 0.06, bus ? 0.5 : 0.4, vCabin.w), hi = vec3(vCabin.x - 0.06, vCabin.y, vCabin.z + (bus ? 1.0 : 1.6));
  vec3 far3 = max((lo - p) / d, (hi - p) / d);
  float t = min(far3.x, min(far3.y, far3.z));
  vec3 e = p + d * t;
  if (bus) {
    // Lit from its ceiling, and half full: a row of seats down each side.
    vec3 tone = vec3(0.90, 1.0, 0.93);
    float lit = 0.30 + 0.30 * smoothstep(0.9, 2.5, e.y);
    if (p.z > vCabin.z + 0.75) {
      // Seen from in front: the driver, and the rest a long way back.
      vec3 k = vec3(0.62, 1.98, vCabin.z + 0.25) - p, r = vec3(0.27, 0.42, 0.18), o = (vec3(0.62, 1.42, vCabin.z + 0.2) - p) / r, g = d / r;
      float near = dot(k, d), along = dot(o, g) / dot(g, g);
      if (dot(k, k) - near * near < 0.0125) return k.y - d.y * near < -0.03 ? vec3(0.012, 0.010, 0.009) : vec3(0.10, 0.062, 0.043);
      if (dot(o - g * along, o - g * along) < 1.0) return vec3(0.013, 0.015, 0.021);
      if (e.x > 0.1 || e.y < 1.35) return vec3(0.018, 0.020, 0.021);
      tone *= 0.45;
    }
    vec3 c = tone * (t == far3.y ? (d.y > 0.0 ? 0.34 + 1.3 * smoothstep(0.17, 0.09, abs(abs(e.x) - 0.55)) : 0.05) : e.y < 1.15 ? 0.17 * lit : 0.035 + 0.12 * step(0.93, fract(e.z / 1.45)));
    c += outside * (t != far3.y && e.y > 1.15 ? 0.22 : 0.0);
    for (int i = 0; i < 2; i++) {
      float hand = (i == 0 ? 1.0 : -1.0) * sign(d.x), s = (hand * -0.72 - p.x) / d.x;
      if (s < 0.0 || s > t) continue;
      vec3 q = p + d * s;
      float row = floor(q.z / 0.78), a = (fract(q.z / 0.78) - 0.5) * 0.78, who = hash2(vec2(row, vLooks.w * 91.0 + hand * 7.0)), other = fract(who * 17.0);
      float near = 1.0 / (1.0 + s * 0.12);
      if (who < 0.5) {
        vec2 h = vec2(a + 0.03, q.y - 1.76 - other * 0.09);
        vec3 coat = mix(vec3(0.045, 0.05, 0.065), vec3(0.24, 0.10, 0.07) + 0.12 * vec3(other, fract(who * 29.0), fract(who * 43.0)), step(0.55, other));
        if (length(h * vec2(1.0, 0.82)) < 0.105) return tone * (h.y > 0.035 || h.x < -0.045 ? vec3(0.05, 0.035, 0.025) : vec3(0.42, 0.27, 0.19)) * (0.75 + 1.8 * h.y) * near;
        if (length(vec2(a + 0.03, (q.y - 1.33) * 0.55) / vec2(0.19, 0.19)) < 1.0) return tone * coat * (0.55 + 0.8 * smoothstep(1.1, 1.65, q.y)) * near;
      }
      if (abs(a + 0.20 + (q.y - 1.2) * 0.10) < 0.06 && q.y < 1.62) return tone * vec3(0.035, 0.055, 0.11) * (0.6 + 0.7 * smoothstep(0.9, 1.6, q.y)) * near;
    }
    float pole = (sign(d.x) * 0.36 - p.x) / d.x;
    vec3 q = p + d * pole;
    if (pole > 0.0 && pole < t && abs(fract(q.z / 1.9) - 0.5) * 1.9 < 0.017) return tone * vec3(0.55, 0.36, 0.05) * 0.8;
    return c;
  }
  bool window = t != far3.y && e.y > vCabin.y - 0.50 && !(t == far3.z && d.z < 0.0 && vCabin.w > vCabin.z - 0.7);
  float pillar = t == far3.x ? step(0.09, abs(e.z - vCabin.z + 0.30)) : step(abs(e.x), vCabin.x - 0.2);
  vec3 c = window ? outside * (0.10 + 0.55 * pillar) : vec3(0.006, 0.006, 0.007);
  if (vState.x > 0.5) {
    // Whoever drives, seen against it: a head, and shoulders under it.
    vec3 k = vec3(0.36, vCabin.y - 0.27, vCabin.z + 0.12) - p;
    float near = dot(k, d);
    if (near > 0.0 && dot(k, k) - near * near < 0.0105) return (k.y - d.y * near < -0.035 ? vec3(0.010, 0.008, 0.007) : vec3(0.040, 0.025, 0.018)) * (0.5 + outside * 2.0);
    vec3 r = vec3(0.23, 0.30, 0.14), o = (vec3(0.36, vCabin.y - 0.68, vCabin.z + 0.08) - p) / r, g = d / r;
    float along = dot(o, g) / dot(g, g);
    if (along > 0.0 && along < t && dot(o - g * along, o - g * along) < 1.0) return vec3(0.010, 0.011, 0.014);
  }
  for (int i = 0; i < 2; i++) {
    float z = vCabin.z - float(i) * 0.86;
    if (z < vCabin.w + 0.1) break;
    float s = (z - p.z) / d.z;
    vec3 q = p + d * s;
    vec2 seat = vec2(abs(abs(q.x) - 0.36), q.y - vCabin.y);
    if (s > 0.0 && s < t && min(length(max(seat - vec2(0.14, -0.54), 0.0)) - 0.09, length(max(seat - vec2(0.06, -0.29), 0.0)) - 0.06) < 0.0) return vec3(0.007, 0.007, 0.008);
    for (float x = -0.36; x < 0.4; x += 0.72) {
      s = (x - p.x) / d.x;
      q = p + d * s;
      float lean = abs(q.z - z + (q.y - 0.8) * 0.16);
      if (s > 0.0 && s < t && (lean < 0.085 && q.y < vCabin.y - 0.44 || lean < 0.05 && q.y < vCabin.y - 0.23)) return vec3(0.007, 0.007, 0.008);
    }
  }
  return c;
}

void main() {
  vec3 N = normalize(vN), V = normalize(vP - cameraPosition);
  float far = length(vP - cameraPosition), seed = vLooks.w;
  bool close = far < 45.0;
  vec4 m = streetLight(vP.xz);
  vec3 A = vLampA - vP, B = vLampB - vP;
  float nearA = 1.0 / (1.0 + 0.012 * dot(A, A)), nearB = 1.0 / (1.0 + 0.012 * dot(B, B));
  A = normalize(A);
  B = normalize(B);
  vec3 lampTone = m.rgb / max(max(m.r, max(m.g, m.b)), 0.04);

  vec3 albedo = vec3(0.012), glow = vec3(0.0);
  float coat = 0.0, haze = 0.0, glass = 0.0, grime = 1.0, snowy = 0.0;
  bool metal = mod(vLooks.y, 2.0) > 0.5;
  if (vKind < 0.5) {
    vec3 s = texture2D(uSheet, vSheet).rgb;
    // Past the sheet's own size its edges are kept sharp.
    vec2 texel = fwidth(vSheet) * float(textureSize(uSheet, 0).x);
    float grown = smoothstep(1.1, 0.4, max(texel.x, texel.y)), w = clamp(max(texel.x, texel.y) * 0.6, 0.06, 0.5);
    s = mix(s, smoothstep(0.5 - w, 0.5 + w, s), grown);
    float white = min(s.r, min(s.g, s.b));
    s -= white;
    float ink = s.r, lens = s.b, clear = min(s.g, s.b);
    glass = s.g - clear;
    albedo = mix(vPaint, vec3(0.62), white);
    albedo = mix(albedo, vec3(0.011, 0.011, 0.012), ink);
    coat = 1.0 - 0.75 * ink * (1.0 - lens);
    haze = metal ? 1.0 - ink : 0.0;
    snowy = 1.0;
    if (lens > 0.02) {
      vec3 ahead = normalize(vEye - vAt);
      if (vAt.z > 0.0) {
        float seen = max(ahead.z, 0.0);
        // Reflectors behind clear plastic, dark round them.
        float bowl = (0.5 + 0.5 * noise(vAt.xy * 24.0 + V.xy * 6.0)) * mix(1.0, 0.12, ink);
        albedo = mix(albedo, vec3(0.30, 0.31, 0.33) * bowl, lens);
        glow += vec3(1.0, 0.93, 0.80) * vState.x * lens * (0.4 + 9.0 * seen * seen) * mix(1.0, 0.025, ink) * (1.0 - clear);
      } else {
        vec3 red = mix(vec3(0.24, 0.007, 0.006) * mix(1.0, 0.28, ink), vec3(0.22, 0.22, 0.23), clear);
        albedo = mix(albedo, red, lens);
        glow += vec3(1.0, 0.030, 0.016) * lens * (1.0 - clear) * mix(1.0, 0.14, ink) * vState.x * (vAt.y > vCabin.y - 0.25 ? vState.y * 3.0 : 1.1 + vState.y * 4.2) * (0.35 + 0.65 * max(-ahead.z, 0.0));
        glow += red * lens * beam(vP) * 1.6 * max(dot(normalize(uBeam.xyz - vP), N), 0.0);
      }
      haze *= 1.0 - lens;
    }
  } else if (vKind < 1.5) grime = 0.6;
  else if (vKind < 2.5) albedo = vec3(0.014, 0.014, 0.015);
  else if (vKind < 3.5) {
    float hole = mix(texture2D(uSheet, vSheet).r, 0.42, vLooks.z);
    albedo = mix(seed > 0.72 ? vec3(0.045) : vec3(0.26, 0.265, 0.28), vec3(0.008), hole);
    coat = 0.6 * (1.0 - hole);
    haze = 1.0 - hole;
  } else if (vKind < 4.5) { albedo = vec3(0.004); coat = 5.0; }
  else if (vKind < 5.5) { albedo = vec3(0.7); glow = vec3(1.0, 0.86, 0.62) * 0.42 * vState.x; }
  else glow = vec3(0.05, 1.0, 0.25) * 1.3 * vState.x;

  // The road's dirt, thrown up from below and behind each wheel.
  float rough = close ? noise(vec2(vAt.z * 2.3 + seed * 31.0, vAt.y * 5.0 + vAt.x * 2.0)) : 0.5;
  float mud = smoothstep(0.75, 0.12, vAt.y + (rough - 0.5) * 0.42) * (vKind < 0.5 ? 0.62 : 0.4) * grime;
  albedo = mix(albedo, vec3(0.095, 0.082, 0.068), mud);
  coat *= 1.0 - 0.85 * mud;
  haze *= 1.0 - mud;
  glass *= 1.0 - 0.6 * mud;

  // Snow lies on whatever faces up: a hand deep on those that have not moved all evening.
  float lie = N.y + (close ? (noise(vP.xz * 2.3 + seed * 17.0) - 0.5) * 0.30 + (rough - 0.5) * 0.12 : 0.0);
  float edge = mix(1.12, 0.52, vState.w);
  float snow = smoothstep(edge, edge + 0.10, lie) * uSnow * snowy;
  if (vState.x > 0.5) snow *= 1.0 - glass;
  if (snow > 0.01) {
    vec3 grain = close ? vec3(noise(vP.xz * 9.0) - 0.5, 0.0, noise(vP.zx * 9.0 + 7.0) - 0.5) : vec3(0.0);
    N = normalize(mix(N, N + grain * 0.7, snow));
    albedo = mix(albedo, vec3(0.76, 0.80, 0.88), snow);
    glass *= 1.0 - snow;
    coat *= 1.0 - snow;
    haze *= 1.0 - snow;
    glow *= 1.0 - snow;
  }

  float under = mix(0.35, 1.0, smoothstep(0.0, 0.7, vAt.y + 0.35 * N.y));
  float facing = nearA * max(dot(N, A), 0.0) + nearB * max(dot(N, B), 0.0);
  vec3 light = m.rgb * upWall(vP.y) * (0.30 + 0.16 * N.y + 1.25 * facing / (nearA + nearB)) + uSkyLight * m.a * (0.55 + 0.5 * N.y);
  light = light * under + beam(vP) * max(dot(normalize(uBeam.xyz - vP), N), 0.0);
  vec3 color = albedo * light * (metal && haze > 0.0 ? 0.62 : 1.0);

  float shine = max(coat, glass);
  if (shine > 0.02) {
    vec3 R = reflect(V, N);
    float edgeOn = pow(1.0 - max(-dot(V, N), 0.0), 5.0), back = (0.055 + 0.945 * edgeOn) * shine;
    float a = max(dot(R, A), 0.0), b = max(dot(R, B), 0.0);
    vec3 seen = street(vP, R, close) * under;
    vec3 points = lampTone * ((pow(a, 1800.0) * 60.0 + pow(a, 160.0) * 1.1) * nearA + (pow(b, 1800.0) * 60.0 + pow(b, 160.0) * 1.1) * nearB);
    // Flakes in the paint, or the brushed metal of a rim, spread each lamp and take their colour.
    color += haze * vPaint * ((pow(a, 14.0) * nearA + pow(b, 14.0) * nearB) * lampTone * 1.1 + seen * 0.45) * (vKind > 2.5 ? 0.6 : 1.0);
    if (glass > 0.02) {
      vec3 inside = vec3(0.006);
      vec3 d = normalize(vAt - vEye);
      float mist = vCabin.x > 1.15 && vAt.z < 5.7 ? 0.25 + 0.6 * smoothstep(0.35, 0.75, noise(vec2(vAt.z * 1.1 + seed * 9.0, vAt.y * 1.3)) + 0.35 * smoothstep(2.0, 1.1, vAt.y)) : 0.0;
      if (close) inside = mix(cabin(vAt, d, street(vP, V, true)), vec3(0.19, 0.21, 0.20) * (0.55 + 0.45 * smoothstep(1.0, 2.5, vAt.y)), mist);
      else if (vCabin.x > 1.15) inside = vec3(0.55, 0.60, 0.57) * (vAt.z > 5.7 ? 0.06 : 0.10 + 0.36 * noise(vec2(vAt.z * 1.7, vAt.y * 1.5)));
      color = mix(color, inside * mix(1.0, 0.86, edgeOn), glass);
    }
    color += back * (seen + points);
  }
  color += glow;
  gl_FragColor = vec4(air(color, vP), 1.0);
${OUTPUT}
}
`

/** Under each one, its shadow; before those that drive, the light of their lamps on the road and its streaks in the wet. */
export const POOL_VERTEX = /* glsl */ `
attribute vec4 aShape; // half width, half length, lamps lit, brakes on
varying vec3 vP;
varying vec2 vAt;
flat varying vec2 vEye;
flat varying vec4 vShape;
void main() {
  float lit = step(0.5, aShape.z);
  vAt = vec2(position.x * (aShape.x + mix(0.5, 2.6, lit)), position.z > 0.0 ? aShape.y + mix(0.5, 15.0, lit) : -aShape.y - mix(0.5, 5.0, lit));
  vec4 w = instanceMatrix * vec4(vAt.x, 0.0, vAt.y, 1.0);
  vP = w.xyz;
  vEye = ((cameraPosition - instanceMatrix[3].xyz) * mat3(instanceMatrix)).xz;
  vShape = aShape;
  gl_Position = projectionMatrix * viewMatrix * w;
}
`
export const POOL_FRAGMENT = /* glsl */ `
${COMMON}
varying vec3 vP;
varying vec2 vAt;
flat varying vec2 vEye;
flat varying vec4 vShape;
void main() {
  vec2 d = abs(vAt) - vShape.xy + 0.28;
  float out_ = length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
  float shadow = 0.86 * smoothstep(0.62, -0.15, out_);
  vec3 light = vec3(0.0);
  float far = length(vP - cameraPosition);
  if (vShape.z > 0.5) {
    float ahead = vAt.y - vShape.y, behind = -vAt.y - vShape.y, lamp = vShape.x * 0.74;
    float ground = mix(0.10, 0.23, smoothstep(0.40, 0.66, fbm(vP.xz * 0.55)));
    if (ahead > 0.0) {
      float w = 0.30 + 0.17 * ahead;
      vec2 x = (vec2(vAt.x - lamp, vAt.x + lamp)) / w;
      float two = exp(-x.x * x.x) + exp(-x.y * x.y);
      light += vec3(1.0, 0.92, 0.78) * two * smoothstep(0.1, 2.4, ahead) / (1.0 + ahead * ahead * 0.045) * smoothstep(14.5, 8.0, ahead) * ground * 0.27;
    } else if (behind > 0.0) {
      light += vec3(1.0, 0.03, 0.015) * exp(-vAt.x * vAt.x * 0.9 - behind * 0.9) * smoothstep(4.5, 2.5, behind) * smoothstep(0.0, 0.6, behind) * ground * (0.16 + 0.7 * vShape.w);
    }
    // In the wet, each lamp is drawn out towards whoever looks at it.
    vec2 dir = normalize(vAt - vEye);
    float front = step(vShape.y, vEye.y), rear = step(vEye.y, -vShape.y);
    if (front + rear > 0.0 && far < 90.0) {
      float height = cameraPosition.y - vP.y, reach = length(vAt - vEye);
      vec2 at = vec2(lamp, front > 0.5 ? vShape.y : -vShape.y);
      for (int i = 0; i < 2; i++) {
        vec2 to = at - vAt;
        float along = dot(to, dir), off = to.x * dir.y - to.y * dir.x, ideal = 0.72 * reach / max(height, 0.3);
        float streak = exp(-off * off * 60.0) * exp(-pow((along - ideal) / (0.35 + ideal * 0.7), 2.0)) * smoothstep(0.05, 0.6, along);
        streak *= (0.05 + 0.95 * pow(1.0 - height / length(vec2(height, reach)), 3.0)) * (0.35 + 0.65 * noise(vP.xz * 3.7));
        light += streak * (front > 0.5 ? vec3(1.0, 0.92, 0.78) * 0.36 : vec3(1.0, 0.03, 0.015) * (0.22 + 0.8 * vShape.w));
        at.x = -at.x;
      }
    }
    // Nothing of the edge of what it is drawn on.
    light *= smoothstep(0.0, 0.7, vShape.x + 2.6 - abs(vAt.x)) * smoothstep(0.0, 1.5, min(ahead < 0.0 ? 9.0 : 15.0 - ahead, behind < 0.0 ? 9.0 : 5.0 - behind));
  }
  gl_FragColor = vec4(light * exp(-far * uFogDensity) * 1.6, shadow);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`
