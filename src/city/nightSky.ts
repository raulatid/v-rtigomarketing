/**
 * How dark the night is: the only place where it is told. `materials.ts` begins with it, and the skies that the shaders
 * have written by hand, over the city or given back by a pane or by the river, go by it too.
 *
 * It is a night of lamps: what gives light has not a number here, and the darker what is round it, the more it burns.
 */

/** What the sky gives, in `uSkyLight`. Whatever was worked out beforehand by the light of its own lamps takes it away from what the sky gives now: what is left is the day, and at night it is nothing at all. */
export const NIGHT = [0.044, 0.061, 0.099] as const
export const NIGHT_SKY = /* glsl */ `const vec3 NIGHT_SKY = vec3(${NIGHT.join(', ')});`
/** The air: its colour low over the streets, further off, and how thick it is. Darker before thinner: it still has to hide where the city ends. */
export const NIGHT_AIR = { near: [0.035, 0.03, 0.033], far: [0.019, 0.024, 0.037], density: 0.0008 } as const

/** What is left of the sky of dusk that every shader was painted with, of the light of the moon in it, and of the last of the sun low in the west. */
const LEFT = { sky: 0.42, moon: 0.8, west: 0.2 } as const
/** A colour of that sky as the night has it, for a shader. Worked out here, once: it costs the graphics card nothing. */
export const dusky = (r: number, g: number, b: number, of: keyof typeof LEFT = 'sky'): string => `vec3(${[r, g, b].map((one) => (one * LEFT[of]).toFixed(4)).join(', ')})`
