/** What the works of art take of the ground (`works.ts`): x, z and how far round nobody walks. Apart, for whoever needs this and not the stone. */
export const WORKS_FEET: readonly (readonly [x: number, z: number, r: number])[] = [
  // The four chimneys, the last one with its railing
  [-944.8, -467.2, 3.4], [-796.6, 792, 2], [493.6, -868.9, 2], [-713.2, -599.4, 2.9],
  // The water tower, the cactuses and the pool of the Three Cups
  [-583, 661.1, 5], [-1149.8, -930, 0.7], [-1143, -942, 0.7], [-1141.8, -934.1, 0.7], [-1150.2, -940.2, 0.7], [726.6, -870.4, 16.3],
  // The column of Santa Isabel
  [-356.4, -213.4, 2.3],
  // The statues: the king, Rabal, Mercury, Echegaray and both sardineros
  [-176, -781, 1.5], [-271, -276, 0.7], [-213, -90, 0.7], [-165, -354, 0.6], [-156, -674, 0.4], [-199, 303, 1.2],
  // Fernández Caballero, and the basin of Floridablanca
  [-161, -262, 2.4], [-84.9, 498, 5.4],
]
/** And what is not round, corner by corner: the arch of the Vizconde and the two benches of Santa Isabel, and the two feet of the doorway of the Bombas. */
export const WORKS_WALLS: readonly (readonly (readonly [number, number])[])[] = [
  [[-335, -202.9], [-335.8, -197.1], [-341.3, -197.9], [-340.5, -203.7]],
  [[-340.2, -224.4], [-337.3, -204.1], [-338.4, -203.9], [-341.3, -224.2]],
  [[-336.3, -197.5], [-331.6, -164.1], [-332.7, -163.9], [-337.4, -197.3]],
  [[-619.4, 190.8], [-619.9, 189.0], [-622.9, 189.8], [-622.5, 191.6]],
  [[-620.4, 187.0], [-620.9, 185.3], [-624.0, 186.1], [-623.5, 187.8]],
]
