/** What the works of art take of the ground (`works.ts`): x, z and how far round nobody walks. Apart, for whoever needs this and not the stone. */
export const WORKS_FEET: readonly (readonly [x: number, z: number, r: number])[] = [
  // The four chimneys, the last one with its railing
  [-944.8, -467.2, 3.4], [-796.6, 792, 2], [493.6, -868.9, 2], [-713.2, -599.4, 2.9],
  // The water tower, the cactuses and the pool of the Three Cups
  [-583, 661.1, 5], [-1149.8, -930, 0.7], [-1143, -942, 0.7], [-1141.8, -934.1, 0.7], [-1150.2, -940.2, 0.7], [726.6, -870.4, 16.3],
  // The column of Santa Isabel
  [-356.4, -213.4, 2.3],
]
/** And what is not round, corner by corner: the arch of the Vizconde and the two benches of Santa Isabel. */
export const WORKS_WALLS: readonly (readonly (readonly [number, number])[])[] = [
  [[-335, -202.9], [-335.8, -197.1], [-341.3, -197.9], [-340.5, -203.7]],
  [[-340.2, -224.4], [-337.3, -204.1], [-338.4, -203.9], [-341.3, -224.2]],
  [[-336.3, -197.5], [-331.6, -164.1], [-332.7, -163.9], [-337.4, -197.3]],
]
