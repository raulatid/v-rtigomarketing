/** What the balcony of the Hispania is made of (`hispaniaBalcony.ts`), on the building's own axes: x along the wall, z out of it to the square. */

export const VERTEX = /* glsl */ `
attribute vec4 aWhat; // what it is made of and, after the point, the tenth of a stretch of garland; then what each asks for
attribute float aLit; // what the lamps leave on it; along the outline, which way that looks
varying vec3 vP;
varying vec3 vAt;
varying vec3 vN;
varying vec3 vEye;
varying vec4 vWhat;
varying float vLit;
void main() {
  vAt = position;
  vN = normal;
  vWhat = aWhat;
  vLit = aLit;
  vec4 w = modelMatrix * vec4(position, 1.0);
  vP = w.xyz;
  vEye = transpose(mat3(modelMatrix)) * (cameraPosition - modelMatrix[3].xyz);
  gl_Position = projectionMatrix * viewMatrix * w;
}
`

/** What both take from the corners, and what they give back. */
const SEEN = /* glsl */ `
uniform float uFestive;
varying vec3 vP;
varying vec3 vAt;
varying vec3 vN;
varying vec3 vEye;
varying vec4 vWhat;
varying float vLit;
const vec3 LAMP = vec3(1.0, 0.56, 0.22);
/** What is left up here of the lamps of the street. */
const vec3 STREET = vec3(0.038, 0.025, 0.014);
/** What something polished sees from this balcony: the square and its lamps before it, the room behind, and the string along the boards of the ceiling. */
vec3 about(vec3 R, float soft) {
  float turn = atan(R.x, R.z), blur = 0.04 + soft;
  vec3 dusk = mix(vec3(0.115, 0.11, 0.15), vec3(0.026, 0.043, 0.095), smoothstep(0.0, 0.7, R.y));
  vec2 w = vec2(turn * 1.7, R.y * 5.0 + 0.4);
  float lit = step(0.55, hash2(floor(w) + 3.0)) * smoothstep(0.40, 0.05, abs(fract(w.x) - 0.5)) * smoothstep(0.45, 0.08, abs(fract(w.y) - 0.5)) * smoothstep(-0.50, -0.25, R.y);
  vec3 town = vec3(0.045, 0.036, 0.034) + vec3(0.95, 0.55, 0.24) * mix(lit, 0.13, min(1.0, soft * 5.0)) * smoothstep(-0.75, -0.15, R.y);
  vec3 front = mix(town, dusk, smoothstep(-blur, blur, R.y - 0.05 - 0.06 * hash1(floor(turn * 5.0))));
  vec3 back = mix(vec3(0.030, 0.026, 0.024), vec3(0.62, 0.34, 0.14), smoothstep(-blur, blur, R.y + 0.06) * smoothstep(0.62 + blur, 0.62 - blur, R.y));
  float bead = 0.5 + 0.5 * cos(turn * 13.0), arc = (R.y - 0.60 - 0.05 * cos(turn * 3.0)) / (0.020 + soft * 0.4);
  return mix(front, back, smoothstep(blur, -blur, R.z)) + vec3(1.0, 0.62, 0.28) * 1.7 * exp(-arc * arc) * bead * bead * bead / (1.0 + soft * 16.0);
}
`
export const SKIN = (top: number, sag: number): string => /* glsl */ `
${SEEN}
const float TOP = ${top.toFixed(4)};
vec3 sky(vec3 N) { return uSkyLight * (0.75 + 0.35 * N.y + 0.32 * dot(N.xz, vec2(-0.646, 0.763))); }
/** What a garland leaves on what is behind it: lamps every few centimetres on a curve that hangs, off metres out of there. */
float strung(vec3 p, vec3 N, vec3 out_, float t, float l, float off) {
  if (uFestive < 0.5 || p.y > TOP + 0.7 || p.y < TOP - 1.6) return 0.0;
  vec3 along = vec3(out_.z, 0.0, -out_.x);
  float sum = 0.0;
  for (int k = -4; k <= 4; k++) {
    float a = float(k) * 0.09, s = abs(sin(3.14159 * (t + a / l)));
    vec3 to = along * a + vec3(0.0, TOP + 0.01 - l * ${sag} * s * sqrt(s) - p.y, 0.0) + out_ * off;
    float r = dot(to, to);
    sum += max(dot(N, to) / sqrt(r) + 0.12, 0.0) / (1.0 + r * 62.0);
  }
  return sum;
}

/** Grain of f to the metre, as long as it can be told. */
float grain(vec2 p, float f, float px) { return (sharp(p * f) - 0.5) * (1.0 - smoothstep(0.25, 0.8, px * f)); }
const mat2 ASIDE = mat2(0.80, 0.60, -0.60, 0.80);
/** A bubble of air that was left against the boards, in some of the squares of a grid: x its hollow, y the light on its lower lip. */
vec2 bubble(vec2 p, float cell, float least, float most, float some, float px) {
  vec2 id = floor(p / cell), f = (fract(p / cell) - 0.5) * cell;
  float a = hash2(id + 3.1), r = mix(least, most, pow(hash2(id + 17.7), 4.0));
  if (a > some) return vec2(0.0);
  f -= (vec2(hash2(id + 5.3), hash2(id + 9.9)) - 0.5) * cell * 0.6;
  f *= vec2(1.0, 1.15);
  float hole = smoothstep(r + px * 0.6, r - px * 0.5, length(f));
  return vec2(hole, smoothstep(r + px, r, length(f + vec2(0.0, r * 0.45))) * (1.0 - hole)) * smoothstep(0.0, px * 0.6, r);
}
/** Concrete poured against boards. under: metres to its top edge; joint: to the end of its pour. rgb what it takes from its colour, w how far out it stands, in metres. */
vec4 poured(vec2 p, float under, float joint, float px) {
  // Boards of a hand and a half, no two as wide.
  float y = (p.y + 0.004 * (noise(vec2(p.x * 1.1, 3.0)) - 0.5)) / 0.146 + 0.21 * sin(p.y * 9.7), row = floor(y), to = min(fract(y), 1.0 - fract(y)) / (6.85 + 2.04 * cos(p.y * 9.7)), line = row + step(0.5, fract(y));
  float seen = 0.30 + 0.70 * smoothstep(0.30, 0.62, noise(vec2(p.x * 0.55 + line * 5.3, line * 2.7))), own = hash1(row + 11.0) - 0.5;
  vec2 q = ASIDE * p;
  float vein = noise(vec2(p.x * 1.7 + row * 3.7, p.y * 58.0)) - 0.5, fine = 1.0 - smoothstep(0.003, 0.012, px);
  float sand = 0.55 * grain(q, 410.0, px) + 0.50 * grain(p + 7.0, 173.0, px) + 0.42 * grain(q + 3.0, 67.0, px), cloud = fbm(q * 0.62 + 3.0) - 0.5, spot = fbm(p * 3.1 + 9.0) - 0.5, blot = fbm(q * 9.0) - 0.5;
  float tone = 1.0 + 0.46 * cloud + 0.34 * spot + 0.22 * blot + 0.05 * own + fine * 0.20 * vein + 0.46 * sand;
  // Between two boards some of it ran out: a thread of shadow, and the light on what stands out under it.
  float gap = smoothstep(0.0030 + px * 0.7, 0.0006, to) * seen, lip = smoothstep(0.012 + px, 0.003, to) * step(fract(y), 0.5) * seen;
  tone *= (1.0 - 0.46 * gap * (1.0 - smoothstep(0.004, 0.03, px) * 0.6)) * (1.0 - 0.10 * smoothstep(0.022, 0.0, to) * seen);
  vec2 hole = bubble(p, 0.083, 0.0012, 0.0052, 0.42, px) + 0.8 * bubble(q + 1.3, 0.031, 0.0005, 0.0019, 0.5, px);
  tone *= (1.0 - 0.58 * min(hole.x, 1.0)) * (1.0 + 0.22 * hole.y);
  vec3 c = vec3(tone);
  // What the rain has brought down from its edge: soot in most places, and here and there the white of its own lime.
  float run = noise(vec2(p.x * 9.1 + 0.10 * sin(under * 5.0), 3.0 + under * 0.12)) * 0.40 + noise(vec2(p.x * 31.0, 8.0 + under * 0.35)) * 0.34 + noise(vec2(p.x * 74.0, 12.0 + under * 0.8)) * 0.26, long_ = 0.12 + 1.5 * pow(noise(vec2(p.x * 3.7, 17.0)), 1.8);
  float soot = 0.75 * smoothstep(0.46, 0.66, run) * smoothstep(long_, long_ * 0.1, under) + 0.45 * smoothstep(0.10, 0.0, under) * (0.5 + spot);
  c *= mix(vec3(1.0), vec3(0.52, 0.51, 0.52), clamp(soot, 0.0, 1.0));
  float lime = smoothstep(0.66, 0.80, noise(vec2(p.x * 4.3, 31.0 + under * 0.10))) * smoothstep(1.1, 0.1, under) * (0.6 + 0.8 * noise(vec2(p.x * 41.0, under * 1.4)));
  c = mix(c, vec3(1.30, 1.34, 1.38), 0.26 * lime);
  // Rust under the irons it was tied with.
  float rust = smoothstep(0.78, 0.90, noise(vec2(p.x * 9.7, 57.0))) * smoothstep(0.42, 0.62, noise(vec2(p.x * 1.3, 71.0))) * smoothstep(1.25, 0.5, under) * smoothstep(0.35, 0.5, under);
  c *= mix(vec3(1.0), vec3(0.98, 0.72, 0.48), 0.55 * rust);
  // Where a pour ends, a groove two fingers wide with its corners eaten away.
  float eaten = sharp(vec2(p.y * 38.0, joint > 0.0 ? 2.0 : 7.0)), half_ = 0.0066 + 0.0022 * (sharp(vec2(p.y * 120.0, 4.0)) - 0.5) + 0.0075 * smoothstep(0.74, 0.92, eaten), side = abs(joint);
  float groove = smoothstep(half_ + 0.0004 + px * 0.6, half_ - 0.0014 - px * 0.4, side);
  c *= 1.0 - groove * mix(0.88, 0.60, smoothstep(-0.006, 0.007, joint));
  c *= 1.0 + 0.30 * smoothstep(0.010 + px, 0.0, abs(joint - half_ - 0.003)) * (1.0 - groove) - 0.16 * smoothstep(0.10, 0.0, side) * (0.5 + noise(p * vec2(9.0, 3.0)));
  return vec4(c, 0.0016 * sand + 0.0009 * vein * fine + 0.0022 * lip * fine + 0.0020 * own * fine * smoothstep(0.0, 0.006, to) + 0.0018 * blot - 0.0035 * min(hole.x, 1.0) - 0.008 * groove);
}
/** A normal bent by what stands out of the surface. */
vec3 bent(vec3 p, vec3 N, float high) {
  vec3 a = dFdx(p), b = dFdy(p), r1 = cross(b, N), r2 = cross(N, a);
  float d = dot(a, r1);
  vec3 g = sign(d) * (dFdx(high) * r1 + dFdy(high) * r2);
  return normalize(abs(d) * N - clamp(length(g), 0.0, abs(d) * 1.3) * normalize(g + 1e-12));
}

/** Everything but the door: each long function is called at one place only, that writing this out for a card takes a second otherwise. */
void main() {
  int kind = int(floor(vWhat.x));
  float l = max((fract(vWhat.x) - 0.05) * 10.0, 0.0), s = vWhat.y, t = vWhat.z, px = max(length(dFdx(vAt)), length(dFdy(vAt)));
  vec3 N = normalize(vN), look = normalize(vAt - vEye), V = -look, out_ = l > 0.0 ? vec3(sin(vLit), 0.0, cos(vLit)) : vec3(0.0, 0.0, 1.0), color = vec3(0.0060, 0.0190, 0.0075); // the wire it is all tied to
  if (dot(N, V) < 0.0) N = -N;
  float across = dot(vAt.xz, out_.xz), high = 0.0, soft = 0.0, crust = 0.0, lump = 0.0, off = 0.15, level = smoothstep(0.75, 0.95, abs(N.y)), under = mod(TOP + 0.007 - vAt.y + 2.845 * 4.0, 2.845);
  vec3 M = N, own = vec3(1.0), mirror = vec3(0.0);
  // First what each is by itself, and how its surface goes.
  if (kind == 0) { vec4 c = poured(vec2(s, level > 0.5 ? across : vAt.y), under, vWhat.w, px); own = c.rgb; high = c.w; off = 0.095; }
  else if (kind == 1) {
    float by = abs(N.y) > 0.5 ? across : vAt.y, vein = noise(vec2(s * 1.3, by * 95.0 + 3.0 * noise(vec2(s * 0.9, by * 8.0))));
    own = vec3(0.150, 0.054, 0.021) * (0.45 + 0.95 * vein) * (1.0 - 0.25 * step(0.72, sharp(vec2(s * 34.0, by * 900.0))) * (1.0 - smoothstep(0.0008, 0.003, px)));
    M = normalize(N + vec3(0.0, 0.05 * vein - 0.025, 0.0));
  } else if (kind == 2) {
    vec2 p = l > 0.0 ? vec2(s, vAt.y - across) : vAt.xy + vAt.z;
    lump = fbm(p * 13.0) - 0.5; crust = grain(p, 260.0, px) + 0.6 * grain(ASIDE * p, 110.0, px);
    high = 0.014 * lump + 0.0016 * crust;
  } else if (kind == 4) {
    // Velvet with a thread of gold along its edge, gathered at the knot.
    lump = s < 1.0 ? pow(abs(cos(3.14159 * s)), 1.5) : s < 2.1 ? 1.0 - smoothstep(1.0, 1.5, s) : 0.6; crust = sin(t * 11.0 + 1.5 * noise(vec2(s * 5.0, t * 2.0)));
    M = N = normalize(N + vec3(0.60 * crust * lump + 0.30 * sin(t * 3.7 + s * 8.0), 0.10 * sin(s * 17.0), 0.0));
  }
  if (high != 0.0) M = bent(vAt, N, high);
  float strung_ = l > 0.0 ? strung(vAt, M, out_, t, l, off) : 0.0, face_ = max(dot(N, V), 0.0), edge = pow(1.0 - face_, 4.0);
  // Then, in its light.
  if (kind == 0) {
    vec3 light = STREET * (1.0 + 0.8 * dot(M - N, vec3(0.3, -0.7, 0.0))) + sky(M) * vec3(0.72, 0.70, 0.62) * mix(1.0, 0.35, smoothstep(-0.2, -0.9, N.y));
    light *= mix(1.0, 0.62 + 0.38 * smoothstep(0.0, 0.10, under - 0.01), step(0.0, under) * (1.0 - level)); // in the shadow of the rail
    // The garland before it, that lights it and hides it from the sky.
    float s_ = abs(sin(3.14159 * t)), hung = (vAt.y - TOP - 0.01 + l * ${sag} * s_ * sqrt(s_)) / 0.11;
    light *= 1.0 - 0.42 * uFestive * exp(-hung * hung);
    light += LAMP * 0.17 * strung_ * (0.82 + 0.36 * noise(vec2(s * 9.0, 4.0)));
    // And the strings under the next floor, on its lower edge.
    light += LAMP * uFestive * (0.030 * exp(-abs(vAt.y - TOP - 1.0) * 1.1) + 0.11 * smoothstep(0.2, -1.0, N.y) * exp(-abs(vAt.y - TOP - 1.145) * 9.0)) * step(0.4, vAt.y - TOP);
    color = vec3(0.385, 0.302, 0.212) * own * light;
  } else if (kind == 1) {
    float on = 0.6 + 0.4 * smoothstep(0.004, 0.03, 2.845 - under); // it sits on the snow
    color = own * (STREET + sky(N) + LAMP * 0.42 * strung_) * on;
    mirror = vec3(0.035 + 0.45 * edge) * on; soft = 0.22;
  } else if (kind == 2) {
    // Light gets into it and comes out bluer where it is thick, and warm by the lamps.
    vec3 light = (STREET * 1.5 + sky(M) * 1.25) * mix(0.50, 1.08, smoothstep(-0.35, 0.75, M.y)) + LAMP * (0.30 * (l > 0.0 ? strung_ * 0.62 : vLit * 0.55) + 0.030);
    color = vec3(0.80, 0.85, 0.92) * light * (0.92 + 0.42 * lump + 0.30 * crust);
    vec2 star = vec2(s, vAt.y - across) * 420.0;
    color += (light + 0.05) * 2.6 * step(0.992, hash2(floor(star))) * smoothstep(0.45, 0.1, length(fract(star) - 0.5)) * step(0.6, fract(hash2(floor(star) + 5.0) + dot(V, vec3(3.1, 2.3, 1.7)))) * (1.0 - smoothstep(0.0012, 0.004, px));
  } else if (kind == 4) {
    float hem = smoothstep(0.80, 0.86, abs(t)) * step(s, 2.1), pile = grain(vec2(s * 0.3, t * 0.06), 900.0, px * 2.0);
    vec3 light = STREET + sky(N) + LAMP * (0.05 + 0.55 * pow(max(dot(N, vec3(-0.40, 0.52, 0.755)), 0.0), 1.6) + 0.10 * vLit * max(0.0, 0.5 - 0.5 * N.y));
    vec3 red = vec3(0.36, 0.005, 0.012) * light * (0.62 + 0.38 * face_) * (1.0 - 0.45 * lump * (0.5 - 0.5 * crust)) * (1.0 + 0.5 * pile) + vec3(0.80, 0.055, 0.055) * light * 0.60 * pow(1.0 - face_, 2.2);
    vec3 gold = vec3(0.95, 0.56, 0.17) * (0.9 + 0.35 * sin((s * 150.0 + t * 9.0) * 6.28318) * (1.0 - smoothstep(0.0005, 0.0016, px))) * vWhat.w;
    color = mix(red * vWhat.w, gold * light * 0.55, hem);
    mirror = gold * 0.9 * hem; soft = 0.18;
  } else if (kind == 5) {
    // Blown glass: some polished, some frosted, with the town in all of them.
    bool frost = t > 0.62;
    vec3 tint = s > 0.5 ? vec3(0.66, 0.012, 0.018) : vec3(0.98, 0.57, 0.17), light = (STREET + sky(N)) * (0.75 + 0.5 * N.y) + LAMP * (0.05 + 0.13 * vLit) * (0.8 + 0.4 * N.y);
    color = tint * light * (frost ? 1.15 : 0.45);
    mirror = mix(tint, vec3(1.0), 0.05 + 0.75 * edge) * (frost ? 0.55 : 1.0); soft = frost ? 0.30 : 0.13;
  } else if (kind == 6) {
    mirror = vec3(0.92, 0.60, 0.22); soft = 0.12;
    color = mirror * (LAMP * 0.12 * vLit + 0.06);
  }
  if (mirror.r > 0.0) color += mirror * about(reflect(look, M), soft);
  gl_FragColor = vec4(air(color, vP), 1.0);
`
/** The door behind the two of them: a net curtain, and the sitting room through it. */
export const DOOR = /* glsl */ `
${SEEN}
/** Seen through the curtain: how soft its edges are. */
float shape(float inside, float soft) { return smoothstep(-soft, soft, inside); }
/** The sitting room: at, where the look crosses the glass (along the wall, and over the floor); d, the look, a metre further in for each of its own. */
vec3 parlour(vec2 at, vec2 d, float soft) {
  vec2 b = at + d * 3.4;
  vec2 lamp = vec2(2.62, 1.66);
  vec3 c = vec3(0.30, 0.155, 0.062) * (0.30 + 1.5 / (1.0 + 1.3 * dot(b - lamp, b - lamp)) + 0.35 / (1.0 + 0.9 * dot(b - vec2(6.2, 1.5), b - vec2(6.2, 1.5))));
  c *= mix(0.55, 1.0, shape(b.y - 0.95, soft)) * mix(1.0, 1.35, shape(0.03 - abs(b.y - 0.95), soft * 0.5)); // a dado
  // A painting: hills at nightfall and a sun over them, in a frame of old gold.
  vec2 m = b - vec2(4.13, 1.93), side = abs(m) - vec2(0.62, 0.43);
  float frame = -max(side.x, side.y);
  vec3 art = mix(vec3(0.40, 0.20, 0.09), vec3(0.045, 0.085, 0.13), shape(0.10 * sin(m.x * 5.0 + 0.6) + 0.02 - m.y, 0.05));
  art = mix(art, vec3(0.018, 0.045, 0.042), shape(0.08 * sin(m.x * 7.0 + 2.4) - 0.15 - m.y, 0.04));
  art += vec3(0.55, 0.26, 0.07) * shape(0.075 - length(m - vec2(0.21, 0.19)), 0.03);
  c = mix(c, vec3(0.30, 0.165, 0.055), shape(frame, soft));
  c = mix(c, art, shape(frame - 0.075, soft));
  // A sideboard under it with two candles.
  vec2 e = at + d * 3.0;
  c = mix(c, vec3(0.050, 0.020, 0.009), shape(min(0.92 - e.y, 0.85 - abs(e.x - 4.15)), soft));
  for (int i = 0; i < 2; i++) { vec2 f = e - vec2(3.62 + 1.06 * float(i), 1.12); c += vec3(1.0, 0.52, 0.17) * (0.9 * exp(-dot(f, f) / (0.0016 + soft * soft * 1.4)) + 0.10 * exp(-dot(f, f) * 14.0)); }
  // A lamp with its shade, that lights the corner.
  vec2 s = at + d * 2.7 - lamp;
  c = mix(c, vec3(0.09, 0.05, 0.02), shape(min(0.012 - abs(s.x), -s.y), soft * 0.6));
  c += vec3(1.0, 0.60, 0.26) * 0.38 * exp(-dot(s, s) * 2.3);
  c = mix(c, vec3(1.25, 0.80, 0.40) * (1.0 - 1.1 * abs(s.y)), shape(min(0.17 - abs(s.y), 0.235 - 0.32 * (s.y + 0.17) - abs(s.x)), soft));
  // The tree, with its lamps and its star.
  if (uFestive > 0.5) {
    vec2 g = at + d * 1.75 - vec2(6.26, 0.0);
    float tier = 0.5 - 0.5 * sin(g.y * 21.4 + 1.5 * sin(g.x * 7.0)), wide = 0.60 * clamp((2.02 - g.y) / 1.72, 0.0, 1.0) * (1.08 - 0.17 * tier) + 0.05 * (noise(vec2(g.y * 13.0, 3.0 + g.x * 2.0)) - 0.5) - 0.05 * step(2.02, g.y);
    c = mix(c, vec3(0.012, 0.045, 0.017) * (0.55 + 0.9 * tier) + vec3(0.05, 0.03, 0.01), 0.93 * shape(min(wide - abs(g.x), g.y - 0.26), soft * 0.8));
    vec2 cell = vec2(g.x, g.y) / vec2(0.155, 0.142);
    cell.x += 0.5 * mod(floor(cell.y), 2.0);
    vec2 id = floor(cell), f = (fract(cell) - 0.5 - 0.42 * (vec2(hash2(id), hash2(id + 7.0)) - 0.5)) * vec2(0.155, 0.142);
    float own = hash2(id + 23.0), on = shape(min(wide - abs(g.x) - 0.02, g.y - 0.30), 0.02), r = 0.00030 + soft * soft * 0.20;
    c += (own < 0.62 ? vec3(1.0, 0.60, 0.24) : own < 0.80 ? vec3(1.0, 0.10, 0.05) : own < 0.92 ? vec3(0.10, 0.42, 1.0) : vec3(0.12, 0.85, 0.22)) * on * exp(-dot(f, f) / r) * (0.75 + 0.35 * sin(uTime * 1.3 + own * 40.0)) * min(2.4, 0.0016 / r + 0.45);
    vec2 h = g - vec2(0.0, 2.10);
    float a = atan(h.x, h.y), point = 0.115 * (0.62 + 0.38 * cos(5.0 * a));
    c += vec3(1.3, 0.82, 0.34) * (shape(point - length(h), soft * 0.7) + 0.35 * exp(-dot(h, h) * 26.0));
  }
  return c;
}
/** A net curtain drawn over the whole door, and the look that goes through it where it is not folded on itself. */
vec3 curtain(vec2 at, vec3 look, float px) {
  // It hangs from pleats, that open and join as they fall.
  float fall = 2.36 - at.y, leaf = at.x < 4.65 ? 0.0 : 1.0;
  float x = at.x + 0.020 * sin(at.y * 1.7 + at.x * 3.1) + 0.045 * (noise(vec2(at.x * 1.4 + 9.0 * leaf, at.y * 0.45)) - 0.5);
  float turn = 6.28318 * (x * 6.3 + 1.05 * noise(vec2(x * 1.9 + leaf * 13.0, 5.0))), big = sin(turn), small = sin(turn * 2.0 + 1.3 + 2.0 * noise(vec2(x * 3.0, 21.0)));
  float loose = smoothstep(0.0, 0.7, fall), wave_ = mix(0.5 * sin(turn * 2.0), big + 0.36 * small * (1.0 - 0.4 * loose), 0.35 + 0.65 * loose);
  float slope = cos(turn) + 0.6 * cos(turn * 2.0 + 1.3) * 0.36, edge = smoothstep(0.55, 1.25, abs(slope)); // where it turns away one looks along the cloth
  float thin = mix(0.60, 0.22, edge) * (0.90 + 0.10 * big);
  vec2 d = look.xy / max(-look.z, 0.05);
  // Each fold bends the look a little: no straight edge arrives whole.
  vec3 room = parlour(at + vec2(0.010 * slope, 0.0), d, 0.024 + 0.030 * edge + px);
  // The cloth itself, lit from behind by the lamp and the tree.
  vec2 lamp = vec2(3.24, 1.62), glow = vec2(5.78, 1.35);
  float back = 0.36 + 1.25 / (1.0 + 2.4 * dot(at - lamp, at - lamp)) + 0.42 * uFestive / (1.0 + 2.6 * dot(at - glow, at - glow));
  vec3 cloth = vec3(0.300, 0.158, 0.070) * back * (0.80 + 0.17 * wave_ - 0.20 * edge) * (1.0 + 0.16 * (sharp(vec2(at.x * 900.0, at.y * 60.0)) - 0.5) * (1.0 - smoothstep(0.0006, 0.002, px)));
  // Its heading, and the shadow of the lintel.
  cloth *= 1.0 - 0.32 * smoothstep(0.10, 0.02, fall) * (0.7 + 0.3 * sin(turn * 2.0));
  return mix(cloth, room, thin) * (1.0 - 0.45 * smoothstep(0.30, 0.0, fall)) * (1.0 - 0.35 * smoothstep(0.10, 0.0, min(min(at.x - 3.17, 6.13 - at.x), abs(at.x - 4.65) - 0.035)));
}
void main() {
  vec3 look = normalize(vAt - vEye), R = vec3(look.xy, -look.z);
  gl_FragColor = vec4(air(curtain(vWhat.yz, look, max(length(dFdx(vAt)), length(dFdy(vAt)))) + about(R, 0.10) * (0.030 + 0.5 * pow(1.0 - max(-look.z, 0.0), 5.0)), vP), 1.0);
`

export const TWIG_VERTEX = /* glsl */ `
attribute vec4 aOwn; // what all the lamps leave on it, the snow it keeps, its green, and whether it grew above or below
attribute vec3 aLamp; // the nearest of them
uniform float uTime;
uniform float uWind;
uniform float uSnow;
uniform vec3 uSkyLight;
varying vec3 vP;
varying vec3 vColor;
void main() {
  vec3 local = position;
  float tip = clamp(local.y / 0.135, 0.0, 1.0), loose = clamp(length(local.xz) / 0.036, 0.0, 1.0), rand = aOwn.z;
  local.x += tip * tip * (0.012 * (rand - 0.5) + uWind * 0.0016 * sin(uTime * 1.7 + rand * 40.0));
  vec3 p = (instanceMatrix * vec4(local, 1.0)).xyz, N = normalize(mat3(instanceMatrix) * normal);
  vec3 to = aLamp - p;
  float far = dot(to, to), deep = 0.34 + 0.66 * smoothstep(0.02, 0.70, max(tip, loose * 0.65)); // dark at the heart of it
  vec3 eye = transpose(mat3(modelMatrix)) * (cameraPosition - modelMatrix[3].xyz);
  if (dot(N, eye - p) < 0.0) N = -N;
  vec3 green = mix(vec3(0.014, 0.062, 0.024), vec3(0.050, 0.150, 0.050), clamp(0.55 * rand + 0.45 * loose * tip, 0.0, 1.0));
  green = mix(green, vec3(0.055, 0.105, 0.075), 0.5 * step(0.86, fract(rand * 7.3)));
  // Snow on whatever looks up, and more on those of the upper side.
  float white = uSnow * aOwn.y * smoothstep(0.10, 0.75, abs(N.y) * 0.75 + 0.45 * aOwn.w * loose) * (0.55 + 0.45 * tip);
  vec3 albedo = mix(green, vec3(0.74, 0.80, 0.90), clamp(white, 0.0, 1.0) * 0.92);
  // A needle lets some of the light through: those before a lamp shine.
  float lamp = (0.35 + 0.65 * max(dot(N, to) / sqrt(far + 1e-6), 0.0)) / (1.0 + far * 650.0);
  vec3 light = uSkyLight * (1.15 + 0.55 * N.y) * deep + vec3(0.090, 0.060, 0.033) * deep + vec3(1.0, 0.60, 0.25) * (1.25 * lamp + 0.16 * aOwn.x * deep);
  vColor = albedo * light;
  vec4 w = modelMatrix * vec4(p, 1.0);
  vP = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}
`
export const TWIG_FRAGMENT = /* glsl */ `
varying vec3 vP;
varying vec3 vColor;
void main() {
  gl_FragColor = vec4(air(vColor, vP), 1.0);
`
