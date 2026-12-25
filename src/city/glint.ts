/**
 * The middle of a small light. A bulb far off is thinner than a pixel, and the card only looks at the centre of each: it falls
 * on one and burns, or between two and is gone, and with an eye that never stops all of them flicker. Under two pixels the middle is
 * widened to what a pixel can hold, with the light it had; at four there is nothing left of that, and nearer they are as they were.
 */
const NARROW = 2, WIDE = 4
/** How much wider, in pixels. */
const SPREAD = 0.42
/** What is spread adds up to more on a screen than what is on a point, which it cuts off: this much less, for a point and for a line. */
const DIMMED = { point: 0.35, line: 0.2 } as const
/** The least a light is drawn with, in pixels: under it there is no room for the middle. */
export const LEAST = 2.4

const f = (value: number): string => value.toFixed(2)

/** `across`: what it would measure, and `drawn`, what it does; `sharp`, of its exp(-r r sharp). Gives another `sharp`, and how strong it is then. */
export const GLINT = /* glsl */ `
vec2 middleOf(float across, float drawn, float sharp, bool line) {
  float small = 1.0 - smoothstep(${f(NARROW)}, ${f(WIDE)}, across), had = drawn * drawn / (8.0 * sharp), kept = had / (had + ${f(SPREAD)} * ${f(SPREAD)} * small * small);
  return vec2(sharp * kept, line ? sqrt(kept) * (1.0 - ${f(DIMMED.line)} * small) : kept * (1.0 - ${f(DIMMED.point)} * small));
}
`
