/**
 * How a person is bent and lit. The joints come worked out with each person
 * (`people.ts`); here every vertex follows its own. What is too small to model
 * (eyes, buttons, stitches, quilting) is painted from where it is on the body.
 */
import { COMMON, OUTPUT } from './glsl'

/** What a part is made of. */
export const STUFF = {
  skin: 0, hair: 1, wool: 2, quilt: 3, cloth: 4, denim: 5, shoe: 6, scarf: 7, hat: 8, leather: 9, paper: 10, hand: 11, jacket: 12, screen: 13,
} as const
/** What some wear and some do not: one bit each. */
export const WEARS = { scarf: 1, hat: 2, bag: 3, shopping: 4, other: 5, phone: 6, beard: 7, glasses: 8, gloves: 9, woman: 10, trainers: 11, pocketL: 12, pocketR: 13 } as const
/** Joints of the body at rest, in metres. The left side is +x. */
export const JOINTS = { hip: 0.93, knee: 0.5, ankle: 0.085, shoulderX: 0.165, shoulderY: 1.385, elbowX: 0.205, elbowY: 1.14, handX: 0.222, handY: 0.8, neck: 1.53 } as const

const f = (n: number): string => n.toFixed(4)
const BITS = Object.entries(WEARS).map(([name, bit]) => `const float ${name.toUpperCase()} = ${f(2 ** bit)};`).join('\n')
const HAS = /* glsl */ `
${BITS}
bool has(float all, float bit) { return mod(floor(all / bit), 2.0) > 0.5; }
`

export const PEOPLE_VERTEX = /* glsl */ `
${COMMON}
${HAS}
attribute vec4 aDetail; // where on the body (on the head, in heads from the chin), and how much light gets there
attribute vec4 aRig;    // limb, its two weights, and what it is made of
attribute vec4 aLegs;   // hip and knee, left and right
attribute vec4 aTrunk;  // ankles, lean, twist
attribute vec4 aArmL;   // swing, spread, elbow, turned in
attribute vec4 aArmR;
attribute vec4 aLook;   // head's yaw and pitch, weight to one side, breath
attribute vec4 aCloth;  // coat, legs, hair, scarf and hat, each a packed colour
attribute vec3 aWho;    // skin, what they wear, chance
varying vec3 vP;
varying vec3 vN;
varying vec4 vAt;
flat varying vec3 vColor;
flat varying vec3 vLamp;
flat varying vec4 vLit;
flat varying vec3 vWho;

// Forward for what hangs below the joint, backward for what stands on it.
void bend(inout vec3 p, inout vec3 n, float y, float z, float a) {
  float c = cos(a), s = sin(a);
  vec2 q = vec2(p.y - y, p.z - z);
  p.y = y + q.x * c + q.y * s; p.z = z - q.x * s + q.y * c;
  n.yz = vec2(n.y * c + n.z * s, -n.y * s + n.z * c);
}
void turn(inout vec3 p, inout vec3 n, float x, float z, float a) {
  float c = cos(a), s = sin(a);
  vec2 q = vec2(p.x - x, p.z - z);
  p.x = x + q.x * c - q.y * s; p.z = z + q.x * s + q.y * c;
  n.xz = vec2(n.x * c - n.z * s, n.x * s + n.z * c);
}
void spread(inout vec3 p, inout vec3 n, float x, float y, float a) {
  float c = cos(a), s = sin(a);
  vec2 q = vec2(p.x - x, p.y - y);
  p.x = x + q.x * c - q.y * s; p.y = y + q.x * s + q.y * c;
  n.xy = vec2(n.x * c - n.y * s, n.x * s + n.y * c);
}
void arm(inout vec3 p, inout vec3 n, float side, float upper, float fore) {
  vec4 a = side > 0.0 ? aArmL : aArmR;
  bend(p, n, ${f(JOINTS.elbowY)}, -0.02, a.z * fore);
  turn(p, n, side * ${f(JOINTS.elbowX)}, -0.02, side * a.w * fore);
  bend(p, n, ${f(JOINTS.shoulderY)}, -0.01, a.x * upper);
  spread(p, n, side * ${f(JOINTS.shoulderX)}, ${f(JOINTS.shoulderY)}, side * a.y * upper);
}
vec3 glow(vec2 xz, float blur) { vec3 l = textureLod(uLight, (xz - uMapMin) / 3072.0, blur).rgb; l *= l; return l * (0.72 + 1.5 * l.r); }
vec3 unpack(float c) { vec3 v = vec3(floor(c / 65536.0), mod(floor(c / 256.0), 256.0), mod(c, 256.0)) / 255.0; return v * v; }

void main() {
  float stuff = mod(aRig.w, 16.0), need = floor(aRig.w / 16.0 + 0.001);
  // Worn only by some, or (from sixteen up) only by those without it.
  if (need > 0.5 && has(aWho.y, floor(exp2(mod(need, 16.0)) + 0.5)) == (need > 15.5)) { gl_Position = vec4(0.0, 0.0, 2.0, 1.0); return; }

  vec3 p = position, n = normal;
  float limb = abs(aRig.x), side = sign(aRig.x);
  float trunk = 1.0;
  if (limb < 0.5) {
    trunk = smoothstep(0.95, 1.32, p.y);
    // The skirts of a coat: pushed out by the leg that goes, and never through the other.
    float a = mix(aLegs.z, aLegs.x, smoothstep(-0.13, 0.13, p.x));
    float ahead = mix(max(a, -0.05), max(aLegs.x, aLegs.z), 0.5), behind = mix(min(a, 0.05), min(aLegs.x, aLegs.z), 0.4);
    bend(p, n, ${f(JOINTS.hip)}, 0.0, mix(behind * 0.8, ahead * 0.96, smoothstep(-0.09, 0.09, p.z)) * aRig.y);
    p.z += aLook.w * 0.006 * smoothstep(1.02, 1.25, p.y) * smoothstep(1.46, 1.3, p.y) * step(0.0, p.z);
  } else if (limb < 1.5) {
    trunk = 0.0;
    vec2 a = side > 0.0 ? aLegs.xy : aLegs.zw;
    float ankle = side > 0.0 ? aTrunk.x : aTrunk.y;
    // The toes stay down while the heel goes up.
    bend(p, n, 0.018, 0.115, max(0.0, a.y - a.x - ankle) * aRig.z * smoothstep(0.09, 0.14, p.z));
    bend(p, n, ${f(JOINTS.ankle)}, 0.0, ankle * aRig.z);
    bend(p, n, ${f(JOINTS.knee)}, 0.0, -a.y * aRig.y);
    bend(p, n, ${f(JOINTS.hip)}, 0.0, a.x * smoothstep(${f(JOINTS.hip + 0.06)}, ${f(JOINTS.hip - 0.1)}, position.y));
  } else if (limb < 2.5) {
    arm(p, n, side, aRig.y, aRig.z);
  } else if (limb < 4.5) {
    bend(p, n, ${f(JOINTS.neck)}, -0.02, -aLook.y * aRig.y);
    turn(p, n, 0.0, -0.01, aLook.x * aRig.y);
  } else {
    // Hanging from the hand, plumb whatever the arm does.
    vec3 hand = vec3(side * ${f(JOINTS.handX)}, ${f(JOINTS.handY)}, 0.025), fallen = p - hand, spare = n;
    arm(hand, spare, side, 1.0, 1.0);
    p = hand + fallen;
  }
  bend(p, n, 0.95, 0.0, -aTrunk.z * trunk);
  turn(p, n, 0.0, 0.0, aTrunk.w * trunk);
  // The weight goes over one foot and the feet stay where they are.
  p.x += aLook.z * smoothstep(0.0, 0.95, p.y) * (1.0 - 0.55 * smoothstep(1.0, 1.6, p.y));

  mat4 place = modelMatrix * instanceMatrix;
  vec4 w = place * vec4(p, 1.0);
  vP = w.xyz;
  vN = mat3(place) * n;
  vAt = aDetail;
  vWho = vec3(stuff, aWho.yz);

  vec3 skin = aWho.x < 0.5 ? mix(vec3(0.66, 0.41, 0.30), vec3(0.50, 0.29, 0.19), aWho.x * 2.0) : mix(vec3(0.50, 0.29, 0.19), vec3(0.13, 0.068, 0.043), aWho.x * 2.0 - 1.0);
  float chance = fract(aWho.z * 7.31);
  if (stuff < 0.5) vColor = skin;
  else if (stuff < 1.5) vColor = unpack(aCloth.z);
  else if (stuff < 3.5 || stuff > 11.5) vColor = unpack(aCloth.x);
  else if (stuff < 5.5) vColor = unpack(aCloth.y);
  else if (stuff < 6.5) vColor = has(aWho.y, TRAINERS) ? mix(vec3(0.42, 0.42, 0.41), vec3(0.03, 0.032, 0.038), step(0.45, chance)) : mix(vec3(0.012, 0.011, 0.011), vec3(0.055, 0.028, 0.014), step(0.6, chance));
  else if (stuff < 8.5) vColor = unpack(aCloth.w);
  else if (stuff < 9.5) vColor = chance < 0.5 ? vec3(0.028, 0.026, 0.027) : chance < 0.75 ? vec3(0.085, 0.036, 0.016) : vec3(0.075, 0.014, 0.018);
  else if (stuff < 10.5) vColor = chance < 0.35 ? vec3(0.36, 0.25, 0.15) : chance < 0.65 ? vec3(0.62, 0.61, 0.59) : chance < 0.85 ? vec3(0.02, 0.02, 0.022) : vec3(0.30, 0.02, 0.022);
  else vColor = has(aWho.y, GLOVES) ? vec3(0.018, 0.017, 0.018) : skin * vec3(0.96, 0.9, 0.88);

  // Which way the light comes from: up, and leaning towards where the street is brightest.
  vec2 o = place[3].xz;
  // The second look is wider and blurred: what the fronts around give back.
  vec4 m = streetLight(o);
  vec3 round_ = glow(o, 5.0);
  const vec3 LUM = vec3(0.4, 0.45, 0.15);
  float e = dot(glow(o + vec2(5.0, 0.0), 1.5), LUM), l = dot(glow(o - vec2(5.0, 0.0), 1.5), LUM);
  float s = dot(glow(o + vec2(0.0, 5.0), 1.5), LUM), t = dot(glow(o - vec2(0.0, 5.0), 1.5), LUM);
  vLamp = normalize(vec3(vec2(e - l, s - t) / (e + l + s + t + 0.02) * 5.0, 0.8).xzy);
  m.rgb = m.rgb * 0.9 + round_ * 0.38 + 0.004;
  vLit = m;
  gl_Position = projectionMatrix * viewMatrix * w;
}
`

export const PEOPLE_FRAGMENT = /* glsl */ `
${COMMON}
${HAS}
varying vec3 vP;
varying vec3 vN;
varying vec4 vAt;
flat varying vec3 vColor;
flat varying vec3 vLamp;
flat varying vec4 vLit;
flat varying vec3 vWho;

float line(float d, float w) { return smoothstep(w, w * 0.35, abs(d)); }
/** The normal of a surface raised by "h" metres. */
vec3 raise(vec3 N, float h) {
  vec3 dx = dFdx(vP), dy = dFdy(vP), r1 = cross(dy, N), r2 = cross(N, dx);
  float det = dot(dx, r1);
  return normalize(abs(det) * N - sign(det) * (dFdx(h) * r1 + dFdy(h) * r2));
}

void main() {
  vec3 N = normalize(vN);
  if (!gl_FrontFacing) N = -N;
  vec3 V = normalize(cameraPosition - vP), at = vAt.xyz, color = vColor;
  float shade = vAt.w, stuff = vWho.x, wears = vWho.y, chance = vWho.z;
  // Metres a pixel covers: past a few millimetres the small things melt into their mean.
  float px = length(fwidth(vP));
  float fine = smoothstep(0.004, 0.0012, px), mid = smoothstep(0.016, 0.005, px);
  float h = 0.0, wrap = 0.28, rim = 0.5, gloss = 0.0, burn = 0.0, ax = abs(at.x), snowy = 0.0;
  bool front = at.z > 0.0;

  if (stuff < 0.5) {
    // --- The face, in heads from the chin ---
    wrap = 0.42;
    rim = 0.35;
    gloss = 0.05;
    bool woman = has(wears, WOMAN);
    vec3 hair = color * 0.1 + vec3(0.012, 0.009, 0.007);
    if (front && at.y > -0.02) {
      vec3 skin = color;
      // Cold air: the nose, the cheeks and the ears.
      float cold = exp(-(pow((ax - 0.19) / 0.085, 2.0) + pow((at.y - 0.36) / 0.075, 2.0))) * 0.7 + 0.8 * exp(-(pow(at.x / 0.045, 2.0) + pow((at.y - 0.325) / 0.035, 2.0)));
      color = mix(color, color * vec3(1.16, 0.72, 0.66), cold * 0.5);
      // Sockets, the shadow beside the nose and under it.
      float eyeX = (ax - 0.137) / 0.062, eyeY = (at.y - 0.503) / 0.026;
      color *= 1.0 - 0.34 * exp(-(pow((ax - 0.125) / 0.085, 2.0) + pow((at.y - 0.525) / 0.045, 2.0)));
      color *= 1.0 - 0.32 * exp(-(pow(at.x / 0.075, 2.0) + pow((at.y - 0.262) / 0.018, 2.0)));
      color *= 1.0 - 0.55 * exp(-(pow((ax - 0.03) / 0.014, 2.0) + pow((at.y - 0.281) / 0.010, 2.0))) * mid;
      // Beard: a shadow for some, a proper one for others.
      if (!woman) {
        float jaw = smoothstep(0.33, 0.24, at.y + 0.9 * max(0.0, 0.16 - ax)) + smoothstep(0.17, 0.27, ax) * smoothstep(0.45, 0.33, at.y);
        jaw = max(jaw, line(at.y - 0.243, 0.028) * step(ax, 0.12)) * (1.0 - line(at.y - 0.2, 0.024) * smoothstep(0.115, 0.095, ax));
        float grown = has(wears, BEARD) ? 0.86 : 0.16;
        color = mix(color, mix(hair, color * 0.55, 0.25) * (0.75 + 0.5 * noise(at.xy * vec2(160.0, 90.0))), clamp(jaw, 0.0, 1.0) * grown);
        h += clamp(jaw, 0.0, 1.0) * grown * noise(at.xy * vec2(120.0, 60.0)) * 0.0012 * fine;
      }
      // Mouth.
      float lipY = at.y - 0.205 + 0.28 * at.x * at.x, lips = smoothstep(0.104, 0.07, ax);
      vec3 lip = woman ? mix(skin * vec3(0.92, 0.42, 0.40), vec3(0.32, 0.03, 0.035), step(0.6, chance)) : skin * vec3(0.86, 0.55, 0.50);
      color = mix(color, lip, lips * line(lipY, 0.034 - 0.12 * ax) * (woman ? 0.9 : 0.6));
      color *= 1.0 - 0.6 * lips * line(lipY - 0.001, 0.0065);
      // Brows.
      float brow = at.y - (0.612 - 2.6 * (ax - 0.155) * (ax - 0.155));
      color = mix(color, hair, line(brow, woman ? 0.014 : 0.021) * smoothstep(0.048, 0.075, ax) * smoothstep(0.232, 0.195, ax) * 0.85);
      // Eyes, looking ahead; a dark lid over them.
      float lid = eyeX * eyeX * 0.85 + eyeY * eyeY, open = smoothstep(1.12, 0.86, lid);
      float iris = length(vec2(ax - 0.137, (at.y - 0.505) * 1.05));
      vec3 eye = mix(vec3(0.44, 0.41, 0.39), mix(vec3(0.055, 0.03, 0.016), vec3(0.09, 0.12, 0.1), step(0.82, chance)), smoothstep(0.029, 0.024, iris));
      eye = mix(eye, vec3(0.004), smoothstep(0.013, 0.010, iris)) * (0.55 + 0.45 * smoothstep(0.9, -0.2, eyeY));
      color = mix(color, eye, open);
      color = mix(color, hair * 0.6, line(lid - 1.08, 0.34) * smoothstep(-0.25, 0.35, eyeY) * (woman ? 0.95 : 0.7));
      burn += open * smoothstep(0.0085, 0.004, length(vec2(at.x - sign(at.x) * 0.137 + 0.010, at.y - 0.514))) * 0.35 * fine;
      gloss += open * 0.3;
      if (has(wears, GLASSES)) {
        vec2 g = vec2((ax - 0.138) / 0.092, (at.y - 0.497) / 0.066);
        float ring = pow(pow(abs(g.x), 3.0) + pow(abs(g.y), 3.0), 1.0 / 3.0), wire = line(ring - 1.0, 0.14);
        wire = max(wire, line(at.y - 0.53, 0.011) * step(ax, 0.05));
        wire = max(wire, line(at.y - 0.53, 0.013) * step(0.225, ax));
        color = mix(color, vec3(0.012), wire);
        gloss = mix(gloss, 0.55, step(ring, 1.0) * 0.6);
      }
    }
    if (woman && !front) color *= 0.85;
  } else if (stuff < 1.5) {
    // --- Hair: strands from the crown down ---
    float strand = noise(vec2(atan(at.x, at.z) * 26.0, at.y * 3.2 + chance * 9.0)), thin = noise(vec2(atan(at.x, at.z) * 95.0, at.y * 4.0));
    color *= 0.62 + 0.5 * strand + 0.34 * (thin - 0.5) * mid;
    h = (strand * 0.0045 + thin * 0.0012 * fine) * mid;
    vec3 T = normalize(vec3(0.0, 1.0, 0.0) - N * N.y + 0.001), H = normalize(V + vLamp);
    float along = dot(T, H) + (thin - 0.5) * 0.25;
    gloss = 0.75 * pow(max(0.0, 1.0 - along * along), 24.0) * max(0.0, N.y * 0.5 + 0.5);
    snowy = 0.35;
  } else if (stuff < 3.5 || stuff > 11.5 && stuff < 12.5) {
    // --- Coats ---
    float sleeve = step(0.6, ax), low = smoothstep(1.05, 0.6, at.y);
    vec2 round_ = vec2(at.x + at.z * 0.62, at.y);
    if (stuff > 2.5 && stuff < 3.5) {
      // Down: a tube every eight centimetres, gathered at the seams.
      float t = fract(at.y / 0.078 + 0.3 + sleeve * 0.35), seam = min(t, 1.0 - t);
      float pucker = noise(vec2(round_.x * 90.0, floor(at.y / 0.078 + 0.3) * 7.0 + chance * 40.0));
      h = (sqrt(max(0.0, 1.0 - pow(abs(t * 2.0 - 1.0), 2.4))) * 0.015 + pucker * 0.0035 * smoothstep(0.4, 0.05, seam)) * smoothstep(0.03, 0.012, px);
      shade *= mix(0.86, 0.55 + 0.45 * smoothstep(0.0, 0.16, seam), smoothstep(0.03, 0.012, px));
      gloss = 0.10;
      if (front) { shade *= 1.0 - 0.65 * line(at.x, 0.006) * (1.0 - sleeve); h += line(at.x, 0.011) * 0.003; }
    } else {
      float hang = noise(vec2(round_.x * 21.0 + chance * 30.0, at.y * 1.7)), crease = noise(vec2(round_.x * 7.0, at.y * 19.0 + round_.x * 11.0 + chance * 20.0));
      h = (mix(hang * (0.008 + 0.016 * low), crease * 0.013, max(sleeve, smoothstep(0.12, 0.0, abs(at.y - 1.08)) * 0.5))) * mid;
      color *= 0.9 + 0.2 * noise(at.xy * 330.0 + at.z * 170.0) * fine + 0.1 * (hang - 0.5);
      rim = 0.75;
      bool zip = stuff > 11.5;
      if (front && sleeve < 0.5) {
        // The V of the neck, with what is worn under it.
        float open = (at.y - (zip ? 1.33 : 1.21)) * 0.21;
        if (open > 0.0 && ax < open) {
          color = chance < 0.4 ? vec3(0.5, 0.49, 0.47) : chance < 0.7 ? vec3(0.03, 0.032, 0.04) : vec3(0.16, 0.14, 0.12);
          color *= 0.82 + 0.18 * sin(at.x * 900.0) * fine;
          shade *= 0.35 + 0.4 * smoothstep(0.0, 0.03, open - ax);
        } else if (zip) {
          shade *= 1.0 - 0.45 * line(at.x, 0.008);
          float teeth = line(at.x, 0.0035);
          color = mix(color, vec3(0.3) * (0.6 + 0.4 * sin(at.y * 1800.0) * fine), teeth * mid);
          h += line(at.x - 0.0, 0.02) * 0.004;
          shade *= 1.0 - 0.5 * line(at.y - 1.0 + ax * 0.5, 0.004) * step(0.085, ax) * step(ax, 0.15);
        } else {
          shade *= 1.0 - 0.6 * line(at.x - 0.026, 0.0045) * mid;
          h += smoothstep(0.022, 0.026, at.x) * -0.003;
          vec2 b = vec2(at.x + 0.006, (fract((at.y - 0.075) / 0.125) - 0.5) * 0.125);
          float r = length(b), inside = step(0.74, at.y) * step(at.y, 1.2);
          color = mix(color, color * 0.35 + 0.006, smoothstep(0.0125, 0.0105, r) * inside * mid);
          shade *= 1.0 - 0.45 * smoothstep(0.018, 0.011, r) * smoothstep(0.008, 0.0125, r) * inside * mid;
          // Pockets.
          shade *= 1.0 - 0.5 * line(at.y - 0.925 + ax * 0.12, 0.0045) * smoothstep(0.075, 0.085, ax) * smoothstep(0.165, 0.155, ax) * mid;
        }
      }
      shade *= 1.0 - 0.3 * line(at.y - 0.925, 0.005) * sleeve * fine;
          }
    snowy = 0.9 * smoothstep(1.24, 1.34, at.y);
  } else if (stuff < 5.5) {
    // --- Trousers ---
    float out_ = ax - 0.09;
    float pull = noise(vec2(at.x * 17.0 + at.z * 13.0, at.y * 30.0 + at.z * 55.0 + chance * 9.0));
    float where = 0.35 + 0.8 * exp(-pow((at.y - 0.47) / 0.09, 2.0)) + 0.9 * smoothstep(0.26, 0.08, at.y) + 0.7 * smoothstep(0.7, 0.84, at.y);
    h = pull * where * 0.014 * mid;
    if (stuff > 4.5) {
      float worn = smoothstep(0.03, 0.085, at.z) * smoothstep(0.24, 0.6, at.y);
      color = mix(color, color * 1.7 + 0.012, worn * 0.55 * (0.7 + 0.6 * noise(at.xy * 60.0)));
      color *= 0.88 + 0.24 * noise(vec2(at.x - at.y, at.y + at.x) * 600.0) * fine + 0.16 * (pull - 0.5);
      shade *= 1.0 - 0.4 * line(at.z + 0.004, 0.004) * step(0.0, out_) * mid;
      color = mix(color, vec3(0.2, 0.11, 0.045), line(at.z - 0.004, 0.0016) * step(0.0, out_) * fine * 0.6);
    } else {
      h += line(at.x - sign(at.x) * 0.094, 0.006) * step(0.0, at.z) * 0.0022 * mid;
      color *= 0.92 + 0.16 * noise(at.xy * 420.0) * fine;
    }
    snowy = 0.12;
  } else if (stuff < 6.5) {
    // --- Shoes ---
    bool sport = has(wears, TRAINERS);
    float sole = smoothstep(sport ? 0.030 : 0.016, sport ? 0.026 : 0.013, at.y);
    color = mix(color, sport ? vec3(0.40, 0.39, 0.37) : vec3(0.01), sole);
    if (sport && sole < 0.5) color = mix(color, vec3(0.5), step(0.05, at.z) * step(at.z, 0.11) * smoothstep(0.35, 0.5, abs(fract(at.z / 0.019) - 0.5)) * step(abs(ax - 0.103), 0.018) * step(0.05, at.y) * mid);
    gloss = sport ? 0.04 : 0.32 * (1.0 - sole);
    shade *= 0.55 + 0.45 * smoothstep(0.0, 0.05, at.y);
    snowy = 0.05;
  } else if (stuff < 8.5) {
    // --- Knitted: ribs that go round, or up a hat ---
    float a = atan(at.x, at.z);
    bool hat = stuff > 7.5;
    float ribs = hat ? sin(a * 58.0) : sin(a * 9.0 + at.y * 260.0);
    float knit = hat ? sin(at.y * 230.0) : sin(a * 70.0);
    h = (ribs * 0.0016 + knit * 0.0006) * fine + noise(vec2(a * 5.0, at.y * (hat ? 9.0 : 40.0) + chance * 7.0)) * (hat ? 0.004 : 0.010) * mid;
    color *= 0.86 + 0.14 * ribs * fine;
    if (chance > 0.7 && !hat) color = mix(color, color * 0.35 + vec3(0.12, 0.11, 0.10), smoothstep(0.55, 0.62, fract(at.y * 17.0 + a * 0.5)) * 0.55);
    rim = 0.9;
    wrap = 0.4;
    snowy = hat ? 1.0 : 0.6;
  } else if (stuff < 9.5) {
    gloss = 0.30;
    h = noise(at.xy * 70.0 + at.z * 40.0) * 0.0012 * fine;
    snowy = 0.4;
  } else if (stuff < 10.5) {
    // A paper carrier, creased down its sides.
    h = noise(at.xy * vec2(16.0, 9.0)) * 0.005 * mid;
    color *= 0.92 + 0.08 * noise(at.xy * 30.0);
    gloss = 0.05;
  } else if (stuff < 11.5) {
    wrap = 0.4;
    // The gaps between the fingers.
    float finger = abs(fract((at.z - 0.031) / 0.0195) - 0.5) * 0.0195;
    if (at.y < 0.795) shade *= 1.0 - 0.55 * smoothstep(0.0028, 0.0, finger) * fine;
    gloss = 0.05;
  } else {
    // The telephone's screen, and only that side of it.
    color = vec3(0.01);
    if (at.x > 0.5) { color = mix(vec3(0.5, 0.62, 0.85), vec3(0.85, 0.85, 0.8), noise(at.yz * 5.0 + chance * 30.0)); burn = 0.75; }
  }
  float flat_ = N.y;
  if (h != 0.0) N = raise(N, h);
  shade = clamp(shade, 0.0, 1.0);

  // --- Light: the lamp that is nearest, what the snow gives back, and the sky ---
  vec3 lamp = vLit.rgb * upWall(vP.y);
  float facing = dot(N, vLamp);
  vec3 lit = vec3(clamp((facing + wrap) / (1.0 + wrap), 0.0, 1.0));
  // Blood under the skin: the shade begins in red.
  if (stuff < 0.5) lit = pow(lit, vec3(0.72, 1.05, 1.15));
  float up = 0.5 + 0.5 * N.y;
  vec3 light = lamp * (lit * 1.35 + 0.13 + 0.26 * (1.0 - up)) * mix(0.55, 1.0, shade) + uSkyLight * vLit.a * (0.62 + 0.9 * up);
  light *= shade;
  if (stuff < 0.5 || stuff > 10.5 && stuff < 11.5) light *= vec3(1.14, 0.98, 0.84);
  if (has(wears, PHONE) && stuff < 1.5) light += vec3(0.20, 0.26, 0.40) * max(0.0, dot(N, normalize(vec3(0.0, -0.75, 0.0) + V * 0.4))) * 0.8;
  light += beam(vP) * max(dot(normalize(uBeam.xyz - vP), N), 0.0);
  float snow = snowy * uSnow * smoothstep(0.55, 0.9, flat_) * smoothstep(0.42, 0.72, noise((at.xz + at.y * 0.43) * (stuff == 1.0 || stuff == 8.0 ? 16.0 : 60.0) + chance * 50.0));
  color = mix(color, vec3(0.74, 0.78, 0.86), snow * 0.8) * light;

  // Against the light an edge glows; cloth has a nap, skin a sheen.
  float edge = 1.0 - max(dot(N, V), 0.0);
  float behind = max(0.0, 0.35 - dot(V, vLamp)) + 0.12;
  color += (lamp * behind * 0.55 + uSkyLight * vLit.a * 0.35) * pow(edge, 3.0) * rim * shade * (vColor * 0.7 + 0.10);
  vec3 half_ = normalize(V + vLamp);
  color += lamp * gloss * shade * (pow(max(dot(N, half_), 0.0), 38.0) * 1.3 + 0.10 * pow(edge, 4.0));
  color += burn * (stuff > 12.5 ? color * 0.0 + mix(vec3(0.5, 0.62, 0.85), vec3(0.8), 0.3) : vec3(1.0));
  gl_FragColor = vec4(air(color, vP), 1.0);
${OUTPUT}
}
`

/** The dark a person leaves on the ground: at the feet, and away from the light. */
export const SHADOW_VERTEX = /* glsl */ `
${COMMON}
varying vec2 vAt;
varying vec3 vP;
flat varying vec3 vCast;
void main() {
  vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0);
  vec2 o = (modelMatrix * instanceMatrix)[3].xz;
  const vec3 LUM = vec3(0.4, 0.45, 0.15);
  float e = dot(streetLight(o + vec2(3.5, 0.0)).rgb, LUM), l = dot(streetLight(o - vec2(3.5, 0.0)).rgb, LUM);
  float s = dot(streetLight(o + vec2(0.0, 3.5)).rgb, LUM), t = dot(streetLight(o - vec2(0.0, 3.5)).rgb, LUM);
  vec2 from = vec2(e - l, s - t) / (e + l + s + t + 0.02);
  float much = length(from);
  vCast = vec3(much > 0.001 ? -from / much : vec2(0.0, 1.0), min(1.0, much * 4.0));
  vAt = w.xz - o;
  vP = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}
`
export const SHADOW_FRAGMENT = /* glsl */ `
varying vec2 vAt;
varying vec3 vP;
flat varying vec3 vCast;
void main() {
  float along = dot(vAt, vCast.xy), across = dot(vAt, vec2(-vCast.y, vCast.x));
  float feet = exp(-dot(vAt, vAt) * 13.0) * 0.62;
  float wide = 0.16 + 0.10 * max(along, 0.0);
  float thrown = exp(-across * across / (wide * wide)) * smoothstep(-0.12, 0.12, along) * smoothstep(1.45, 0.1, along) * 0.5 * vCast.z;
  gl_FragColor = vec4(vec3(1.0 - max(feet, thrown) * smoothstep(75.0, 40.0, distance(vP, cameraPosition))), 1.0);
}
`
