/**
 * The twenty bells of the cathedral's tower, each where it hangs: five to a front, a great one in the middle, two at its sides and
 * two small ones over them. Sizes and tones are those measured on the real ones, rounded; where they come from is in
 * `docs/decisiones/murcia/campanario-que-se-toca.md`. No drawing here: only numbers, for whoever draws them, swings them and makes
 * them sound.
 */
import { OUT, SOUTH, TOWER_CLOCK } from '../landmarks/dials'

/**
 * The room in its own metres: `x` to the south, `z` out to the square and `y` over the ground of the city, from the axis of the tower.
 * The floor is that of the great openings; `half`, from the axis to its walls; `outer`, to the stone outside; `column`, the spiral stair in the middle.
 */
export const ROOM = { floor: 58.8, half: 4.45, outer: 5.3, column: 1.3, top: 71.6 } as const
/** Its axis in the city, and how it is turned. */
export const AXIS = { x: OUT[0] * TOWER_CLOCK.out + SOUTH[0] * TOWER_CLOCK.south, z: OUT[1] * TOWER_CLOCK.out + SOUTH[1] * TOWER_CLOCK.south, turn: Math.atan2(-SOUTH[1], SOUTH[0]) } as const

/** The openings of a front: how far aside, how wide, from which height, where its arch springs. */
export const OPENINGS = {
  great: { u: 0, half: 1.5, y0: 58.8, spring: 65.5 },
  low: { u: 3.55, half: 0.75, y0: 60, spring: 63.85 },
  high: { u: 3.55, half: 0.42, y0: 66, spring: 67.5 },
} as const
export type Level = keyof typeof OPENINGS

/** Square, river side, sunrise, street: west, south, east and north. */
export const FRONTS = [
  { out: [0, 1], right: [-1, 0] },
  { out: [1, 0], right: [0, 1] },
  { out: [0, -1], right: [1, 0] },
  { out: [-1, 0], right: [0, -1] },
] as const satisfies readonly { /** Out of it, in `x` and `z`. */ out: readonly [number, number]; /** To the right of whoever looks out. */ right: readonly [number, number] }[]
export type Front = 0 | 1 | 2 | 3

export interface Bell {
  name: string
  year: number
  /** Across its mouth, and from its lip to its shoulders, in metres. */
  wide: number
  tall: number
  /** What it sounds, in hertz: hum, prime, minor third, fifth and nominal. */
  tones: readonly [number, number, number, number, number]
  front: Front
  level: Level
  /** -1 to the left of whoever looks out through it, 1 to the right. */
  side: -1 | 0 | 1
  /** The great ones never move: a hand pulls their clapper. The others turn on their yoke. */
  swings: boolean
}

const bell = (name: string, year: number, wide: number, tall: number, tones: Bell['tones'], front: Front, level: Level, side: -1 | 0 | 1, swings = true): Bell => ({ name, year, wide, tall, tones, front, level, side, swings })
/** The first four are the great ones, in the order of `FRONTS`. */
export const BELLS: readonly Bell[] = [
  bell('Santa Águeda', 1790, 2.23, 1.8, [91, 201, 235, 292, 416], 0, 'great', 0, false),
  bell('Nuestra Señora de Belén', 1969, 1.3, 1.02, [148, 334, 382, 467, 656], 1, 'great', 0),
  bell('San José', 1818, 1.61, 1.3, [122, 239, 302, 366, 526], 2, 'great', 0, false),
  bell('María Madre de Dios', 1790, 2.02, 1.6, [87, 231, 273, 304, 408], 3, 'great', 0, false),
  bell('Nuestra Señora de la Fuensanta', 1889, 1.12, 0.9, [176, 296, 385, 525, 656], 0, 'low', -1, false),
  bell('San Victoriano', 1889, 1.24, 1.01, [155, 304, 393, 440, 686], 0, 'low', 1, false),
  bell('San Patricio', 1815, 0.81, 0.69, [188, 356, 412, 474, 822], 1, 'low', -1),
  bell('Santa Florentina', 1815, 0.93, 0.74, [192, 406, 477, 582, 816], 1, 'low', 1),
  bell('el Cristo', 1794, 0.88, 0.75, [196, 388, 496, 536, 812], 2, 'low', -1),
  bell('San Leandro', 1902, 1.07, 0.86, [152, 363, 485, 500, 672], 2, 'low', 1),
  bell('San Isidoro', 1901, 1, 0.81, [179, 382, 447, 546, 770], 3, 'low', -1),
  bell('la Mora', 2002, 0.76, 0.63, [222, 482, 601, 708, 951], 3, 'low', 1),
  bell('Santiago', 1815, 0.73, 0.64, [225, 480, 553, 731, 961], 0, 'high', -1),
  bell('Santa Bárbara la mayor', 1815, 0.76, 0.63, [221, 445, 543, 681, 944], 0, 'high', 1),
  bell('San Pedro', 1815, 0.95, 0.75, [175, 390, 445, 539, 765], 1, 'high', -1),
  bell('Santa Cruz', 1609, 0.49, 0.46, [444, 1013, 1147, 1392, 1869], 1, 'high', 1),
  bell('Santa María', 1901, 0.49, 0.44, [428, 758, 978, 1365, 1661], 2, 'high', -1),
  bell('Santa Bárbara la menor', 1762, 0.72, 0.66, [231, 538, 647, 714, 959], 2, 'high', 1),
  bell('San Agustín', 1815, 0.57, 0.5, [287, 536, 705, 869, 1249], 3, 'high', -1),
  bell('Santo Tomás', 1902, 0.67, 0.53, [301, 618, 728, 998, 1257], 3, 'high', 1),
]

export interface Hung {
  bell: Bell
  /** The pin it turns on, in the room's metres. */
  pivot: readonly [number, number, number]
  /** From the pin down to its shoulders, to the pin of the clapper and to its mouth. */
  shoulder: number
  hinge: number
  mouth: number
  /** The clapper: its length, and how far it goes to either side before the bronze stops it. */
  clapper: number
  reach: number
}
/** How far into the room each level hangs: the small ones that do not fit in their opening, before it. */
function hang(bell: Bell): Hung {
  const { out, right } = FRONTS[bell.front], place = OPENINGS[bell.level], { wide, tall } = bell
  const shoulder = 0.1 + tall * 0.17, mouth = shoulder + tall, u = bell.side * place.u, w = bell.level === 'high' && wide > 0.78 ? 3.9 : 4.78
  const lip = { great: bell.wide > 1.5 ? 61 : 61.05, low: 61.3, high: 66.35 }[bell.level], hinge = shoulder + tall * 0.1, clapper = tall * 0.98
  return { bell, pivot: [right[0] * u + out[0] * w, lip + mouth, right[1] * u + out[1] * w], shoulder, hinge, mouth, clapper, reach: Math.asin((wide * 0.335) / clapper) }
}
export const HUNG: readonly Hung[] = BELLS.map(hang)

/** Through a front: `u` to the right of whoever looks out, `w` outwards. */
export const across = (front: Front, u: number, w: number): [x: number, z: number] => {
  const { out, right } = FRONTS[front]
  return [right[0] * u + out[0] * w, right[1] * u + out[1] * w]
}
/** From the city to the room and back, on the plan. */
export const indoors = (x: number, z: number): [number, number] => { const dx = x - AXIS.x, dz = z - AXIS.z, c = Math.cos(AXIS.turn), s = Math.sin(AXIS.turn); return [dx * c - dz * s, dx * s + dz * c] }
export const outdoors = (x: number, z: number): [number, number] => { const c = Math.cos(AXIS.turn), s = Math.sin(AXIS.turn); return [AXIS.x + x * c + z * s, AXIS.z - x * s + z * c] }
