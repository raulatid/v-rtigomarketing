/**
 * What stone, plaster and brick have over a colour: the photographs the city is made with (`../surfaces.ts`), which are on the card already and cost a
 * lookout nothing to bring. A thing that has no paper pattern takes them from its three sides, each where it is not seen aslant.
 */
export const WEATHERED = /* glsl */ `
const float PLASTER = 4.0, FROST = 5.0, WALL = 6.0, RELIEF = 8.0, YEARS = 16.0;
/** How much of each of its three sides there is in a surface that looks this way. */
vec3 sides(vec3 N) { vec3 w = pow(abs(N), vec3(5.0)); return w / (w.x + w.y + w.z); }
const mat2 ASKEW = mat2(0.921, 0.39, -0.39, 0.921);
/** A photograph, over its own mean. */
vec3 photo3(vec3 p, vec3 w, float size, float layer) {
  return 2.0 * (texture(uSurface, vec3(ASKEW * p.xy * size, layer)).rgb * w.z + texture(uSurface, vec3(ASKEW * p.zy * size + 0.37, layer)).rgb * w.x + texture(uSurface, vec3(ASKEW * p.xz * size + 0.71, layer)).rgb * w.y);
}
/** What its relief does to the way a surface looks. */
vec3 leant3(vec3 N, vec3 p, vec3 w, float size, float layer, float much) {
  vec2 a = (texture(uSurface, vec3(ASKEW * p.xy * size, layer)).rg - 0.5) * vec2(1.0, -1.0) * ASKEW, b = (texture(uSurface, vec3(ASKEW * p.zy * size + 0.37, layer)).rg - 0.5) * vec2(1.0, -1.0) * ASKEW, c = (texture(uSurface, vec3(ASKEW * p.xz * size + 0.71, layer)).rg - 0.5) * vec2(1.0, -1.0) * ASKEW;
  return normalize(N + 2.0 * much * (vec3(a, 0.0) * w.z + vec3(0.0, b.yx) * w.x + vec3(c.x, 0.0, c.y) * w.y));
}
/** What the years do to a wall, so many metres to a sheet: clouds, as often of one tone as of any other, a crumbled ground, and what the rain has drawn down it, half being none. */
vec3 years3(vec3 p, vec3 w, float metres) {
  return texture(uSurface, vec3(vec2(p.x, -p.y) / metres, YEARS)).rgb * w.z + texture(uSurface, vec3(vec2(p.z, -p.y) / metres + 0.43, YEARS)).rgb * w.x + vec3(texture(uSurface, vec3(p.xz / metres + 0.19, YEARS)).rg, 0.5) * w.y;
}
`
