/**
 * What a lawn of Murcia is like in December, for whoever has to paint one: the ground of the city (`glsl.ts`) and the
 * blades that stand on it close by (`lawn.ts`). Both ask the same function, so that where the blades end nothing shows.
 * It goes after COMMON.
 */
export const TURF = /* glsl */ `
/** The colour of the grass at p, and in a how much bare earth there is. It never goes brown here: it only yellows where the hose does not reach. */
vec4 turf(vec2 p, float px) {
  float wide = fbm(p * 0.047 + 21.0), patch_ = fbm(p * 0.23 + 5.0), small = px < 0.30 ? noise(p * 1.7) : 0.5;
  vec3 c = mix(vec3(0.050, 0.110, 0.021), vec3(0.108, 0.174, 0.036), smoothstep(0.32, 0.68, 0.5 * wide + 0.5 * patch_));
  c = mix(c, vec3(0.150, 0.162, 0.055), 0.55 * smoothstep(0.56, 0.72, fbm(p * 0.12 + 40.0)));
  // The mower went to and fro, a metre and a half each way, and lay the grass over: along in some gardens, across in others, none in many.
  float runs = dot(p, noise(p * 0.004 + 3.0) > 0.5 ? vec2(0.921, 0.39) : vec2(-0.39, 0.921)) / 3.0;
  float band = smoothstep(0.20, 0.30, abs(fract(runs) - 0.5)) - 0.5, mown = smoothstep(0.40, 0.55, noise(p * 0.013 + 9.0)) * (1.0 - smoothstep(0.35, 0.9, px));
  c *= (1.0 + 0.30 * band * mown) * (0.84 + 0.32 * small);
  float bald = smoothstep(0.62, 0.70, fbm(p * 0.37 + 17.0) + 0.10 * (small - 0.5));
  return vec4(mix(c, vec3(0.120, 0.088, 0.056) * (0.7 + 0.6 * small), 0.78 * bald), bald);
}
/** How deep the snow has to be to hide the grass: it lies in rags on it, and the tufts stand out of them. */
float through(vec2 p) { return 0.665 - 0.80 * (fbm(p * 0.085 + 3.0) - 0.5) + 0.20 * (noise(p * 1.1) - 0.5) + 0.26 * (noise(p * 3.7 + 9.0) - 0.5); }
/** What the whole city gives off, that no lamp has to bring: a park at night is never as black as its lamps would have it. */
const vec3 GLOW = vec3(0.060, 0.052, 0.036);
/** Grass drinks the light: past what a street lamp gives it hardly takes any more, or a lit front would leave it as green as a sweet. */
vec3 sober(vec3 lamp) { return lamp / (1.0 + 1.6 * max(max(lamp.r, lamp.g) - 0.6, 0.0)); }
`
