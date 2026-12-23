/**
 * Hedges and flower beds, for the shader of the monuments (`glsl.ts`): a skin of small leaves in two courses, the lower one
 * in the shade of the upper, blooms with their petals on it, and snow only on the top and in rags. It goes after COMMON.
 */
export const PLANTS = /* glsl */ `
uniform sampler2D uLeaves; // the first column: twigs of small leaves (crownsLeaves.ts)
/** Twigs of some forty centimetres in shifted rows, each off its place and turned its own way so that nobody sees they are two. */
vec4 twigs(vec2 at, float size, float px) {
  at /= size;
  at.x += hash2(vec2(floor(at.y), size * 91.0));
  vec2 n = floor(at), f = at - n;
  float one = hash2(n + 3.0);
  f = clamp(f + 0.26 * (vec2(fract(one * 23.0), fract(one * 41.0)) - 0.5), 0.0, 1.0);
  if (one > 0.5) f = f.yx;
  if (fract(one * 7.0) > 0.5) f.x = 1.0 - f.x;
  return textureLod(uLeaves, (vec2(0.0, step(0.5, fract(one * 13.0))) + 0.06 + 0.88 * f) / vec2(4.0, 2.0), clamp(log2(px * 900.0), 0.0, 4.5));
}
/** One bloom to a cell, or none: x how much of it is here, y how near its heart, z its own number. */
vec3 bloom(vec2 p, float share) {
  vec2 n = floor(p), f = p - n - 0.5 - 0.22 * (vec2(hash2(n), hash2(n + 11.0)) - 0.5);
  float one = hash2(n + 29.0), r = length(f), reach = 0.46 * (0.60 + 0.40 * abs(cos(atan(f.y, f.x) * 2.5 + one * 6.0))) * (0.8 + 0.3 * fract(one * 17.0));
  return vec3(step(fract(one * 5.3), share) * smoothstep(reach, reach - 0.06, r), 1.0 - r / 0.46, one);
}
/** N comes out as the leaves lie, and never so level that the snow of the roofs would settle on it. */
vec3 planting(vec3 p, vec3 V, vec4 paint, float open, float px, inout vec3 N) {
  vec3 A = abs(N), leaf = paint.a < 0.02 ? paint.rgb : vec3(0.036, 0.066, 0.016);
  vec2 at = A.y > max(A.x, A.z) ? p.xz : A.x > A.z ? p.zy : p.xy;
  float close = 1.0 - smoothstep(0.045, 0.11, px), up = N.y, lump = 0.62 + 0.76 * noise(at * 3.1 + 5.0), stand = 0.30;
  // From afar, tufts: the light on their heads and the dark between them.
  float far_ = noise(at * 9.0);
  vec3 albedo = mix(leaf * (0.45 + 1.1 * far_), paint.rgb * (0.75 + 0.5 * far_), paint.a * smoothstep(0.30, 0.55, far_ + 0.25 * paint.a)) * lump;
  if (close > 0.0) {
    // Three courses, none along the lines of another: the gaps of one fall on the leaves of the next.
    vec4 top = twigs(mat2(0.94, 0.34, -0.34, 0.94) * at, 0.46, px), mid = twigs(mat2(0.62, -0.785, 0.785, 0.62) * at + 0.21, 0.39, px), low = twigs(mat2(0.31, 0.95, -0.95, 0.31) * at + 0.67, 0.34, px);
    // What sticks out has a ragged rim.
    #ifndef SOLID
    if (max(top.a, mid.a) < 0.45 && abs(dot(N, V)) < 0.30 && px < 0.02) discard;
    #endif
    vec3 green = leaf / vec3(0.036, 0.066, 0.016);
    vec3 skin = mix(leaf * 0.22, low.rgb * low.rgb * green * 0.50, smoothstep(0.3, 0.6, low.a));
    skin = mix(skin, mid.rgb * mid.rgb * green * 0.78, smoothstep(0.3, 0.6, mid.a));
    skin = mix(skin, top.rgb * top.rgb * green * 1.05, smoothstep(0.3, 0.6, top.a)) * lump;
    stand = max(top.g * top.a, 0.8 * mid.g * mid.a);
    if (paint.a > 0.02) {
      float plain = 1.0 - smoothstep(0.012, 0.040, px);
      vec3 under = bloom(at / 0.088 + 0.4, paint.a), over = bloom(mat2(0.77, 0.64, -0.64, 0.77) * at / 0.098, paint.a * 0.9);
      vec3 flowers = mix(skin, paint.rgb * (0.38 + 0.35 * under.z) * (1.05 - 0.5 * under.y), under.x);
      flowers = mix(flowers, mix(paint.rgb * (0.80 + 0.45 * over.z) * (1.12 - 0.55 * over.y), vec3(0.42, 0.30, 0.03), step(0.86, over.y)), over.x);
      skin = mix(mix(leaf, paint.rgb, 0.72 * paint.a) * 0.85 * lump, flowers, plain);
      stand = mix(stand, 0.35 + 0.3 * over.x, plain);
    }
    albedo = mix(albedo, skin, close);
    N = normalize(N + close * 0.55 * (vec3(top.g, mid.g + 0.1, top.r + 0.12) - 0.38));
  }
  float snow = smoothstep(0.0, 0.30, 0.85 * up + 1.5 * (fbm(p.xz * 1.1 + p.y) - 0.5) + 0.9 * (stand - 0.3) + 0.25 * (noise(at * 6.0) - 0.5) - 0.74) * smoothstep(0.26, 0.38, open) * uSnow;
  N.y = min(N.y, 0.33);
  return mix(albedo, vec3(0.70, 0.76, 0.86) * (0.72 + 0.5 * stand), 0.92 * snow);
}
`
