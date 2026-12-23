/**
 * The figures of the clock's balcony: automata of painted wood and cloth, as those of a fair. Elves that keep the clock going
 * and little soldiers that strike up when it is time. All of them ours: none is anybody's character.
 */
import { box, type Paint, part, tube } from './shape'
import { ball, cloth, facets, FLOOR, FRONTAGE, GILT, lacquer, lathe, limb, metal, OAK, type Parts, type Play, ring, rod, skin, SNOW, type V3, WHITE, wood } from './storeParts'
import type { Turns } from './turns'

const FACE = skin(0.8, 0.47, 0.32), BLUSH = skin(0.82, 0.38, 0.27), INK = lacquer(0.018, 0.014, 0.014), FUR = cloth(0.8, 0.79, 0.76), IVORY = lacquer(0.85, 0.82, 0.74)
const RED = cloth(0.52, 0.018, 0.024), GREEN = cloth(0.03, 0.2, 0.055), BLUE = cloth(0.03, 0.07, 0.32), OCHRE = cloth(0.62, 0.34, 0.06), PLUM = cloth(0.24, 0.03, 0.17), STEEL = metal(0.55, 0.57, 0.6)
const HAIRS = [wood(0.1, 0.045, 0.02), wood(0.5, 0.27, 0.07), wood(0.45, 0.13, 0.03), lacquer(0.72, 0.7, 0.66)] as const

/** Upper arm and forearm, from straight down, in radians; and what the hand holds, told from the hand. */
interface Arm { up: number; fore: number; held?: Parts; swing?: number; bend?: number }
interface Figure { x: number; size?: number; coat: Paint; trim?: Paint; hair?: Paint; hat: Parts; face?: Parts; left: Arm; right: Arm; skirt?: number; chest?: Parts; elf?: boolean }

function automaton(play: Play, { x, size = 1, coat, trim = GILT, hair = HAIRS[0], hat, face = [], left, right, skirt = 0.5, chest = [], elf = true }: Figure): void {
  const phase = x * 1.7, whole = { phase, centre: x, turn: 0.32, lean: 0.035 }
  const set = (parts: Parts): Parts => parts.map((one) => one.scale(size, size, size).translate(x, FLOOR, FRONTAGE))
  const body: Parts = [
    // Coat: skirt, waist and chest in one turn of the lathe, flatter from front to back.
    part(lathe([[0, 0.72], [skirt, 0.7], [skirt * 0.93, 0.9], [0.36, 1.22], [0.31, 1.4], [0.35, 1.62], [0.395, 1.84], [0.36, 2.02], [0.2, 2.13], [0.13, 2.2]], 18), coat, { scale: [1, 1, 0.84] }),
    part(ring(skirt * 0.99, 0.075, 6, 20), elf ? FUR : trim, { at: [0, 0.74, 0], turn: [Math.PI / 2, 0, 0], scale: [1, 0.84, 1] }),
    part(rod(0.325, 0.34, 0.12, 18), lacquer(0.06, 0.025, 0.012), { at: [0, 1.38, 0], scale: [1, 1, 0.86] }), part(box(0.17, 0.15, 0.05), GILT, { at: [0, 1.38, 0.29] }), part(box(0.09, 0.07, 0.06), INK, { at: [0, 1.38, 0.295] }),
    part(ring(0.17, 0.07, 6, 16), elf ? FUR : trim, { at: [0, 2.14, 0.02], turn: [Math.PI / 2, 0, 0] }), part(rod(0.11, 0.12, 0.24, 9), FACE, { at: [0, 2.2, 0] }),
    ...[1.58, 1.76, 1.94].map((y) => part(ball(0.035, 7, 5), GILT, { at: [0, y, 0.33 - (y - 1.76) * 0.12] })), ...chest,
  ]
  for (const s of [-1, 1]) body.push(part(limb([s * 0.17, 0.95, 0], [s * 0.19, 0.3, 0], 0.13, 0.1), elf ? coat : IVORY), part(rod(0.12, 0.115, 0.34, 9), INK, { at: [s * 0.19, 0.22, 0] }), part(ball(0.13, 9, 6), INK, { at: [s * 0.19, 0.08, 0.08], scale: [0.85, 0.65, 1.5] }))
  play(set(body), whole)

  // Head: skull, chin, cheeks and nose in the round; eyes of glass; brows and lips painted.
  const y = 2.55, head: Parts = [
    part(ball(0.285, 16, 12), FACE, { at: [0, y, 0], scale: [0.95, 1.08, 1] }), part(ball(0.17, 10, 8), FACE, { at: [0, y - 0.19, 0.09], scale: [1.1, 0.8, 1] }), part(ball(elf ? 0.052 : 0.046, 9, 7), BLUSH, { at: [0, y - 0.035, 0.29], scale: [0.95, 0.9, 1.3] }), part(limb([0, y + 0.07, 0.255], [0, y - 0.02, 0.31], 0.022, 0.036, 7), FACE),
    part(ball(0.3, 14, 9), hair, { at: [0, y + 0.05, -0.05], scale: [1.02, 1.05, 0.98] }), part(tube([[-0.085, y - 0.155, 0.235], [0, y - 0.185, 0.27], [0.085, y - 0.155, 0.235]], 0.014, 6, 4), skin(0.45, 0.03, 0.03)), ...face, ...hat,
  ]
  for (const s of [-1, 1]) head.push(
    part(ball(0.1, 9, 7), BLUSH, { at: [s * 0.15, y - 0.08, 0.17], scale: [1, 0.85, 0.7] }), part(ball(0.06, 9, 6), FACE, { at: [s * 0.1, y + 0.078, 0.232], scale: [1.08, 0.72, 0.72] }), part(ball(0.056, 9, 7), IVORY, { at: [s * 0.1, y + 0.045, 0.238], scale: [1, 1.12, 0.6] }), part(ball(0.03, 8, 6), INK, { at: [s * 0.095, y + 0.045, 0.268], scale: [1, 1.1, 0.5] }), part(ball(0.009, 5, 4), lacquer(1, 1, 1, 0.5), { at: [s * 0.095 + 0.012, y + 0.062, 0.285] }),
    part(limb([s * 0.045, y + 0.125, 0.265], [s * 0.165, y + 0.14, 0.215], 0.014, 0.008, 5), hair), part(ball(0.07, 7, 6), hair, { at: [s * 0.255, y + 0.02, 0.08], scale: [0.7, 1.7, 1] }),
    elf ? part(limb([s * 0.24, y - 0.02, 0.02], [s * 0.45, y + 0.13, -0.05], 0.062, 0.006, 7), FACE) : part(ball(0.055, 7, 5), FACE, { at: [s * 0.275, y - 0.02, 0.02], scale: [0.6, 1.2, 1] }),
  )
  play(set(head), { ...whole, role: 4 })

  for (const [s, { up, fore, held = [], swing = 0.16, bend = 0.3 }] of [[-1, left], [1, right]] as const) {
    const from: V3 = [s * 0.37, 1.95, 0.02], elbow: V3 = [from[0] + s * 0.46 * Math.sin(up), from[1] - 0.46 * Math.cos(up), 0.14], hand: V3 = [elbow[0] + s * 0.42 * Math.sin(fore), elbow[1] - 0.42 * Math.cos(fore), 0.36], cuff: V3 = [elbow[0] + (hand[0] - elbow[0]) * 0.82, elbow[1] + (hand[1] - elbow[1]) * 0.82, 0.32]
    const on = (p: V3): readonly [number, number] => [x + p[0] * size, FLOOR + p[1] * size], shoulder = { ...whole, pivot: on(from), swing: s * swing }
    play(set([part(ball(0.145, 10, 7), coat, { at: from }), part(limb(from, elbow, 0.135, 0.11, 10), coat), ...elf ? [] : [part(ball(0.17, 10, 5), GILT, { at: [from[0], from[1] + 0.07, 0], scale: [1, 0.4, 0.9] })]]), shoulder)
    play(set([part(ball(0.11, 9, 6), coat, { at: elbow }), part(limb(elbow, hand, 0.11, 0.095, 10), coat), part(ball(0.13, 9, 6), elf ? FUR : trim, { at: cuff, scale: [1, 0.8, 1] }), part(ball(0.1, 9, 7), elf ? OCHRE : IVORY, { at: hand, scale: [0.9, 1.1, 0.8] }), part(ball(0.045, 6, 5), elf ? OCHRE : IVORY, { at: [hand[0] - s * 0.07, hand[1] + 0.06, hand[2] + 0.04] }), ...held.map((one) => one.translate(...hand))]), { ...shoulder, elbow: on(elbow), bend: s * bend })
  }
}

/** A pointed cap that flops to one side, with its band of fur and a bell at the tip. */
const cap = (paint: Paint, side: number): Parts => {
  const line: V3[] = [[0, 2.7, -0.04], [side * 0.03, 2.95, -0.07], [side * 0.14, 3.16, -0.1], [side * 0.34, 3.2, -0.08], [side * 0.45, 3.04, -0.04]], wide = [0.285, 0.215, 0.13, 0.075, 0.03]
  return [...line.slice(1).flatMap((to, i) => [part(limb(line[i]!, to, wide[i]!, wide[i + 1]!, 14), paint), part(ball(wide[i + 1]!, 10, 7), paint, { at: to })]), part(ring(0.275, 0.075, 7, 20), FUR, { at: [0, 2.72, -0.03], turn: [Math.PI / 2 - 0.12, 0, 0] }), part(ball(0.075, 9, 7), GILT, { at: [side * 0.47, 2.95, -0.03] })]
}
/** A felt hat of the mountains, with its cord and its feather. */
const felt = (paint: Paint): Parts => [part(lathe([[0.02, 3.18], [0.12, 3.17], [0.22, 3.05], [0.27, 2.76], [0.29, 2.74], [0.5, 2.7], [0.51, 2.73], [0.29, 2.79]], 20), paint, { scale: [1, 1, 0.95] }), part(ring(0.272, 0.03, 6, 20), GILT, { at: [0, 2.81, 0], turn: [Math.PI / 2, 0, 0] }), part(limb([0.27, 2.82, 0.05], [0.44, 3.42, -0.1], 0.03, 0.05, 6), lacquer(0.7, 0.05, 0.04)), part(ball(0.06, 7, 5), lacquer(0.7, 0.05, 0.04), { at: [0.45, 3.45, -0.1], scale: [0.8, 1.7, 0.6] })]
/** The tall hat of a soldier in a box: peak, plate, cords and plume. */
const shako = (paint: Paint): Parts => [
  part(lathe([[0.29, 2.68], [0.275, 2.72], [0.27, 3.0], [0.32, 3.28], [0.31, 3.31], [0, 3.31]], 20), INK), part(rod(0.285, 0.29, 0.07, 20), GILT, { at: [0, 2.72, 0] }), part(rod(0.325, 0.32, 0.05, 20), GILT, { at: [0, 3.28, 0] }),
  part(rod(0.31, 0.36, 0.03, 16), INK, { at: [0, 2.68, 0.08], turn: [0.16, 0, 0], scale: [0.95, 1, 1] }), part(rod(0.1, 0.1, 0.03, 8), GILT, { at: [0, 2.99, 0.27], turn: [Math.PI / 2 - 0.1, 0, 0] }), part(tube([[-0.26, 3.16, 0.12], [0, 2.92, 0.32], [0.26, 3.16, 0.12]], 0.018, 10, 4), GILT),
  part(limb([0, 3.28, 0.2], [0, 3.72, 0.16], 0.05, 0.085, 8), paint), part(ball(0.085, 8, 6), paint, { at: [0, 3.73, 0.16] }),
]
const beard = (paint: Paint, long: number): Parts => [part(lathe([[0.04, -long], [0.13, -long * 0.72], [0.2, -0.12], [0.19, 0], [0.1, 0.05]], 14), paint, { at: [0, 2.44, 0.12], scale: [1, 1, 0.72], turn: [-0.12, 0, 0] }), ...[-1, 1].map((s) => part(limb([0, 2.445, 0.3], [s * 0.2, 2.4, 0.24], 0.045, 0.012, 7), paint))]
/** The broad jaw of the ones that crack nuts. */
const jaw = (paint: Paint): Parts => [part(box(0.2, 0.05, 0.05), IVORY, { at: [0, 2.395, 0.265] }), part(ball(0.12, 9, 6), paint, { at: [0, 2.26, 0.17], scale: [1, 0.75, 0.7] }), ...[-1, 1].flatMap((s) => [part(limb([0, 2.455, 0.31], [s * 0.15, 2.45, 0.27], 0.035, 0.03, 7), paint), part(limb([s * 0.15, 2.45, 0.27], [s * 0.24, 2.54, 0.2], 0.03, 0.006, 6), paint)])]

/** A toothed wheel with its spokes. */
function cog(r: number, teeth: number, paint: Paint, at: V3): Parts {
  const parts: Parts = [part(ring(r, r * 0.17, 5, 24), paint, { at }), part(rod(r * 0.24, r * 0.24, r * 0.4, 10), paint, { at, turn: [Math.PI / 2, 0, 0] })]
  for (let i = 0; i < teeth; i += 1) { const a = (i / teeth) * Math.PI * 2; parts.push(part(box(r * 0.2, r * 0.28, r * 0.28), paint, { at: [at[0] + Math.sin(a) * r * 1.2, at[1] + Math.cos(a) * r * 1.2, at[2]], turn: [0, 0, -a] })); if (i % 3 === 0) parts.push(part(box(r * 0.13, r, r * 0.14), paint, { at: [at[0] + Math.sin(a) * r * 0.5, at[1] + Math.cos(a) * r * 0.5, at[2]], turn: [0, 0, -a] })) }
  return parts
}

export function* cast(play: Play): Turns<void> {
  const drum = (paint: Paint): Parts => [part(rod(0.34, 0.34, 0.42, 20), paint, { at: [0, 1.3, 0.62], turn: [0.25, 0, 0] }), ...[-0.2, 0.2].map((y) => part(ring(0.345, 0.035, 6, 22), GILT, { at: [0, 1.3 + y * 0.97, 0.62 + y * 0.25], turn: [Math.PI / 2 + 0.25, 0, 0] })), part(rod(0.325, 0.325, 0.02, 20), IVORY, { at: [0, 1.505, 0.672], turn: [0.25, 0, 0] }), part(tube([[-0.3, 1.5, 0.5], [-0.33, 1.9, 0.2], [0.05, 2.05, 0.28], [0.34, 1.62, 0.42]], 0.022, 12, 4), IVORY)]
  const stick = (s: number): Parts => [part(limb([0, 0, 0], [-s * 0.36, 0.12, 0.28], 0.018, 0.014, 6), OAK), part(ball(0.04, 7, 5), IVORY, { at: [-s * 0.38, 0.13, 0.3] })]
  const trumpet = (): Parts => [part(limb([-0.3, 0.42, 0], [0.42, 0.62, 0.35], 0.022, 0.03, 8), GILT), part(limb([0.42, 0.62, 0.35], [0.66, 0.68, 0.46], 0.035, 0.15, 14), GILT), part(tube([[-0.05, 0.48, 0.12], [0.05, 0.32, 0.18], [0.22, 0.38, 0.26], [0.2, 0.56, 0.25]], 0.02, 12, 5), GILT), part(facets([0.02, 0.44, 0.17, 0.36, 0.54, 0.33, 0.04, 0.02, 0.17, 0.36, 0.54, 0.33, 0.38, 0.12, 0.33, 0.04, 0.02, 0.17]), RED)]
  const soldier = (x: number, coat: Paint, plume: Paint, hair: Paint, left: Arm, right: Arm, chest: Parts = [], size = 0.98): void => automaton(play, { x, size, coat, hair, elf: false, skirt: 0.41, hat: shako(plume), face: jaw(hair), left, right, chest: [...[-1, 1].map((s) => part(limb([s * 0.33, 2.02, 0.12], [-s * 0.22, 1.42, 0.27], 0.03, 0.03, 5), IVORY)), ...chest] })
  const beat = (s: number): Arm => ({ up: 0.45, fore: -0.55, held: stick(s), swing: 0.08, bend: 0.62 })
  yield
  soldier(-16.1, RED, WHITE, HAIRS[0], beat(-1), beat(1), drum(BLUE)); soldier(16.1, RED, WHITE, HAIRS[2], beat(-1), beat(1), drum(GREEN))
  yield
  soldier(-12.9, BLUE, RED, HAIRS[3], { up: 0.2, fore: 0.15 }, { up: 0.9, fore: 2.5, held: trumpet(), swing: 0.1, bend: 0.12 }); soldier(12.9, BLUE, RED, HAIRS[1], { up: 0.2, fore: 0.15 }, { up: 0.9, fore: 2.5, held: trumpet(), swing: 0.1, bend: 0.12 })
  const lantern = (): Parts => [part(rod(0.012, 0.012, 0.24, 4), GILT, { at: [0, -0.16, 0] }), part(rod(0.03, 0.14, 0.1, 6), GILT, { at: [0, -0.3, 0] }), part(rod(0.11, 0.13, 0.28, 6), lacquer(1, 0.6, 0.2, 1.3), { at: [0, -0.49, 0] }), part(rod(0.15, 0.15, 0.04, 6), GILT, { at: [0, -0.65, 0] })]
  const gift = (paint: Paint, bow: Paint): Parts => [part(box(0.56, 0.44, 0.4), paint, { at: [-0.18, 0.16, 0.16] }), part(box(0.09, 0.45, 0.41), bow, { at: [-0.18, 0.16, 0.16] }), part(box(0.57, 0.09, 0.41), bow, { at: [-0.18, 0.16, 0.16] }), ...[-1, 1].map((s) => part(ball(0.11, 8, 5), bow, { at: [-0.18 + s * 0.1, 0.44, 0.16], scale: [1.2, 0.6, 0.5], turn: [0, 0, s * 0.5] }))]
  const plaits = (paint: Paint): Parts => [-1, 1].flatMap((s) => [0, 1, 2, 3].map((i) => part(ball(0.075 - i * 0.008, 8, 6), paint, { at: [s * (0.27 + i * 0.02), 2.42 - i * 0.12, 0.1 + i * 0.02] })))
  const hammer = (): Parts => [part(limb([0, -0.2, 0], [0, 0.6, 0.06], 0.026, 0.022, 7), OAK), part(rod(0.09, 0.09, 0.36, 10), STEEL, { at: [0, 0.6, 0.06], turn: [0, 0, Math.PI / 2] })]
  yield
  automaton(play, { x: -8.0, coat: GREEN, hair: HAIRS[2], hat: cap(RED, -1), face: plaits(HAIRS[2]), left: { up: 1.0, fore: 2.0, held: lantern(), swing: 0.12, bend: 0.1 }, right: { up: 0.25, fore: 0.1, swing: 0.3 }, skirt: 0.56 })
  yield
  automaton(play, { x: -5.5, coat: PLUM, hair: HAIRS[3], hat: cap(GREEN, 1), face: beard(HAIRS[3], 0.42), left: { up: 0.5, fore: -0.4, held: cog(0.3, 12, GILT, [0, 0.12, 0.16]), swing: 0.05, bend: 0.06 }, right: { up: 1.2, fore: 2.7, held: hammer(), swing: 0.2, bend: 0.55 } })
  yield
  automaton(play, { x: 5.5, coat: RED, hair: HAIRS[1], hat: cap(GREEN, -1), left: { up: 0.35, fore: -0.5, held: gift(BLUE, GILT).map((one) => one.translate(0.42, 0, 0.1)), swing: 0.05, bend: 0.05 }, right: { up: 0.35, fore: -0.5, swing: 0.05, bend: 0.05 } })
  yield
  automaton(play, { x: 8.0, coat: OCHRE, hair: HAIRS[0], hat: cap(PLUM, 1), face: plaits(HAIRS[0]), left: { up: 0.2, fore: 0.1, swing: 0.3 }, right: { up: 1.3, fore: 2.6, held: [part(lathe([[0.17, 0], [0.15, 0.03], [0.1, 0.12], [0.08, 0.22], [0, 0.26]], 14), GILT, { at: [0, 0.1, 0.06] }), part(ball(0.035, 6, 5), INK, { at: [0, 0.08, 0.06] })], swing: 0.12, bend: 0.8 }, skirt: 0.56 })
  // The two clockmakers either side of the bird: he with the key that winds it, she with the oil.
  const key = (): Parts => [part(limb([0, -0.25, 0], [0, 0.72, 0.1], 0.035, 0.035, 8), GILT), ...[-1, 1].map((s) => part(ring(0.14, 0.035, 6, 16), GILT, { at: [s * 0.15, 0.82, 0.11] })), part(box(0.2, 0.1, 0.05), GILT, { at: [0.1, -0.2, 0] }), part(box(0.14, 0.07, 0.05), GILT, { at: [0.08, -0.06, 0] })]
  yield
  automaton(play, { x: 2.75, size: 1.5, coat: GREEN, hair: HAIRS[3], hat: felt(GREEN), face: [...beard(HAIRS[3], 0.3), ...[-1, 1].map((s) => part(ring(0.072, 0.011, 5, 16), GILT, { at: [s * 0.1, 2.59, 0.29] })), part(box(0.07, 0.012, 0.012), GILT, { at: [0, 2.6, 0.31] })], left: { up: 0.3, fore: -0.3, swing: 0.1, bend: 0.12 }, right: { up: 1.0, fore: 2.75, held: key(), swing: 0.14, bend: 0.25 }, chest: [part(tube([[-0.12, 1.62, 0.33], [-0.2, 1.48, 0.34], [-0.28, 1.56, 0.28]], 0.012, 8, 4), GILT)] })
  yield
  automaton(play, { x: -2.75, size: 1.42, coat: RED, hair: HAIRS[1], hat: felt(PLUM), face: plaits(HAIRS[1]), left: { up: 1.0, fore: 2.0, held: [part(lathe([[0, 0], [0.17, 0], [0.18, 0.12], [0.06, 0.24], [0.05, 0.3], [0, 0.31]], 14), STEEL, { at: [0, 0.02, 0.1] }), part(limb([-0.05, 0.28, 0.1], [-0.42, 0.42, 0.14], 0.022, 0.01, 6), STEEL), part(ring(0.08, 0.018, 5, 12), STEEL, { at: [0.16, 0.12, 0.1] })], swing: 0.12, bend: 0.2 }, right: { up: 0.3, fore: -0.3, swing: 0.1, bend: 0.12 }, skirt: 0.58, chest: [part(lathe([[0.42, 0.76], [0.37, 1.0], [0.31, 1.3]], 10), IVORY, { at: [0, 0, 0.055], scale: [0.85, 1, 0.9] })] })
}
/** Palms in white planters before the arch: what stands there all year round. */
export function palm([x, y, z]: V3, high: number): Parts {
  const parts: Parts = [part(rod(1.55, 1.7, 0.72, 24), WHITE, { at: [x, y + 0.36, z] }), part(rod(1.62, 1.62, 0.1, 24), WHITE, { at: [x, y + 0.74, z] }), part(ball(1.45, 14, 5), SNOW, { at: [x, y + 0.74, z], scale: [1, 0.16, 1] }), part(limb([x, y + 0.7, z], [x + 0.12, y + 0.7 + high, z], 0.24, 0.17, 9), wood(0.2, 0.12, 0.06)), part(ball(0.3, 9, 7), wood(0.3, 0.16, 0.06), { at: [x + 0.12, y + 0.72 + high, z], scale: [1, 1.2, 1] })]
  for (let i = 0; i < 17; i += 1) {
    const a = i * 2.4, rise = 0.95 - (i / 17) * 1.35, l = 2.3 - 0.3 * Math.cos(i), out: number[] = [], spine = (t: number): V3 => [Math.cos(a) * l * t * Math.cos(rise * (1 - t)), l * (Math.sin(rise) * t - 0.72 * t * t), Math.sin(a) * l * t * Math.cos(rise * (1 - t))]
    // Its leaflets hang either side of the rib.
    for (let k = 1; k < 13; k += 1) for (const s of [-1, 1]) {
      const p = spine(k / 13), q = spine((k + 0.55) / 13), w = 0.5 * Math.sin(Math.PI * (0.12 + 0.82 * (k / 13)))
      out.push(...p, ...q, q[0] - Math.sin(a) * s * w + Math.cos(a) * 0.22, q[1] - 0.24 - w * 0.3, q[2] + Math.cos(a) * s * w + Math.sin(a) * 0.22)
    }
    parts.push(part(facets(out), i % 2 ? lacquer(0.05, 0.15, 0.03) : lacquer(0.075, 0.18, 0.04), { at: [x + 0.12, y + 0.85 + high, z] }))
  }
  return parts
}
