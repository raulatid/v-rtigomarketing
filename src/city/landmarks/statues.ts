/**
 * The statues of the streets and gardens that are a figure on its pedestal. One body serves them all (`sculpt.ts`), and
 * each says where it stands, which way it looks and what it holds. Metals and shapes, from photographs; heights, by the
 * proportions of these.
 */
import { type Mason, paint, type Paint, type Point } from './mason'
import { type Arm, bust, closer, facing, limb, mass, person, plinth, type Pose, round, seated, SEATED, type Spot } from './sculpt'

const DARK = paint(0x3f3b36, 'metal'), GREEN = paint(0x5f7468, 'metal'), PLAQUE = paint(0x3a3632, 'metal')
const MARBLE = paint(0xd2cabb, 'plaster'), VEINED = paint(0xc3aa7e, 'plaster'), RUSTED = paint(0x64483d, 'plaster'), PINK = paint(0xb79c92)
const deg = (a: number): number => (a * Math.PI) / 180

export function statues(m: Mason): void {
  for (const draw of [king, rabal, mercury, echegaray, sardineros]) draw(m)
}

/** The lamps that a statue has at its feet. */
function lit(m: Mason, y: number, strength = 1): void { m.flood = { colour: [0.62 * strength, 0.52 * strength, 0.38 * strength], from: [y], reach: 6 } }
/** A plate of bronze on the front of the pedestal. */
function plate(m: Mason, u: number, y: number, w: number, h: number, d: number, p: Paint = PLAQUE): void { closer(m, 2, () => m.box(u - w / 2, u + w / 2, y, y + h, d - 0.02, d + 0.03, p)) }
/** From the head of one spot to another, in heights of who stands there. */
function stick(m: Mason, { h, y, u = 0, d = 0 }: Pose, a: Spot, b: Spot, r0: number, r1: number, p: Paint, n = 5): void {
  const at = (s: Spot): Spot => [u + s[0] * h, y + s[1] * h, d + s[2] * h]
  limb(m, at(a), at(b), r0 * h, r1 * h, p, n)
}

/** Alfonso X on his throne, where his avenue begins, looking down it. */
function king(m: Mason): void {
  const spot: Point = [-176, -781], heading = deg(172)
  lit(m, 0, 0.8)
  plinth(m, spot, heading, [[1.3, 1.15, 0], [1.3, 1.15, 0.38], [0.74, 0.7, 0.5]], MARBLE)
  plinth(m, spot, heading, [[0.72, 0.68, 0.48], [0.66, 0.62, 2.5], [0.84, 0.8, 2.52], [0.84, 0.8, 2.72], [0.3, 0.3, 2.73]], MARBLE)
  closer(m, 2, () => m.arms(0, 1.42, 0.62, 0.95, 0.68, PLAQUE))
  plate(m, 0, 0.98, 0.84, 0.36, 0.69)
  lit(m, 2.7)
  const pose: Pose = { h: 2.3, y: 2.72, d: -0.12 }, top = pose.y - SEATED * pose.h
  seated(m, DARK, pose)
  // His cloak, his hair, the crown over it and the globe on his knee.
  round(m, pose, [[0.2, 0.02], [0.175, 0.3], [0.15, 0.56], [0.06, 0.62]], DARK, 12, 0.06, 0.62, 0.07)
  const over: Pose = { ...pose, y: top }
  round(m, over, [[0.05, 0.86], [0.07, 0.89], [0.066, 0.96]], DARK, 10, 0, 1, 0.02)
  round(m, over, [[0.062, 0.955], [0.074, 1.02]], DARK, 10)
  closer(m, 2, () => { for (let k = 0; k < 6; k += 1) { const a = k * 1.047; stick(m, over, [Math.sin(a) * 0.07, 1.01, Math.cos(a) * 0.07], [Math.sin(a) * 0.078, 1.055, Math.cos(a) * 0.078], 0.016, 0.006, DARK, 4) } })
  round(m, { ...pose, u: 0.09 * pose.h, d: pose.d! + 0.15 * pose.h, y: pose.y + 0.33 * pose.h }, [[0, 0], [0.045, 0.02], [0.055, 0.055], [0.04, 0.095], [0, 0.11]], DARK, 8)
}

/** Paco Rabal in his cap, with a figurine in his hands. */
function rabal(m: Mason): void {
  const heading = deg(15), pose: Pose = { h: 1.95, y: 1.1 }
  lit(m, 0, 0.7)
  plinth(m, [-271, -276], heading, [[0.56, 0.52, 0], [0.56, 0.52, 1.05], [0.42, 0.4, 1.06], [0.42, 0.4, 1.1], [0, 0, 1.1]], RUSTED)
  plate(m, 0, 0.38, 0.7, 0.46, 0.52)
  const arms: readonly Arm[] = [[[-0.125, 0.8, 0], [-0.2, 0.66, 0.02], [-0.03, 0.71, 0.13]], [[0.125, 0.8, 0], [0.2, 0.65, 0.02], [0.08, 0.68, 0.14]]]
  person(m, GREEN, { ...pose, arms })
  // The loose shirt over the belt, the cap with its peak.
  round(m, pose, [[0.112, 0.5], [0.108, 0.56], [0.13, 0.72], [0.12, 0.8]], GREEN, 12, 0, 0.8)
  round(m, pose, [[0.066, 0.955], [0.076, 0.975], [0.05, 1.005], [0, 1.01]], GREEN, 10, 0, 1.2, -0.012)
  stick(m, pose, [0.07, 0.62, 0.15], [0.085, 0.86, 0.15], 0.012, 0.02, GREEN)
}

/** Mercury, by Campillo, in winged helmet and little else. */
function mercury(m: Mason): void {
  const heading = deg(275), pose: Pose = { h: 2, y: 1.95 }
  lit(m, 0, 0.7)
  plinth(m, [-213, -90], heading, [[0.62, 0.62, 0], [0.62, 0.62, 0.12], [0.4, 0.4, 0.14], [0.4, 0.4, 1.5], [0.5, 0.5, 1.52], [0.5, 0.5, 1.88], [0.36, 0.36, 1.9], [0.36, 0.36, 1.95], [0, 0, 1.95]], VEINED)
  plate(m, 0, 0.5, 0.6, 0.8, 0.4)
  lit(m, 1.9)
  person(m, GREEN, { ...pose, arms: [[[-0.125, 0.8, 0], [-0.2, 0.63, -0.01], [-0.225, 0.47, 0.07]], [[0.125, 0.8, 0], [0.19, 0.64, 0.01], [0.21, 0.56, 0.13]]] })
  stick(m, pose, [-0.225, 0.45, 0.08], [-0.235, 0.39, 0.1], 0.022, 0.034, GREEN)
  // The cloak from the shoulder over the arm, and what hangs of it.
  stick(m, pose, [0.09, 0.85, -0.02], [0.17, 0.64, -0.05], 0.045, 0.06, GREEN)
  stick(m, pose, [0.19, 0.62, 0.02], [0.23, 0.36, 0.05], 0.045, 0.03, GREEN)
  stick(m, pose, [0.23, 0.36, 0.05], [0.12, 0.2, 0.06], 0.028, 0.008, GREEN)
  round(m, pose, [[0.095, 0.955], [0.064, 0.965], [0.05, 0.995], [0, 1.01]], GREEN, 10)
  closer(m, 2, () => { for (const s of [-1, 1]) stick(m, pose, [s * 0.05, 0.985, 0], [s * 0.1, 1.055, -0.05], 0.026, 0.006, GREEN, 4) })
}

/** Echegaray, among the ficus of the plaza that has his street. */
function echegaray(m: Mason): void {
  const heading = deg(95), pose: Pose = { h: 0.95, y: 1.6 }
  lit(m, 0, 0.8)
  plinth(m, [-165, -354], heading, [[0.48, 0.42, 0], [0.48, 0.42, 1.6], [0, 0, 1.6]], RUSTED)
  plate(m, 0, 0.45, 0.76, 0.92, 0.42)
  bust(m, GREEN, pose)
  // His beard and moustache come to a point.
  stick(m, pose, [0, 0.64, 0.1], [0, 0.44, 0.17], 0.1, 0.03, GREEN, 7)
  stick(m, pose, [-0.08, 0.67, 0.18], [0.08, 0.67, 0.18], 0.026, 0.026, GREEN)
}

/** The two that carry the torches of the burial of the Sardine: one walks among people, and the other is on granite in the plaza de los Camachos. */
function sardineros(m: Mason): void {
  lit(m, 0, 0.7)
  facing(m, [-156, -674], deg(262))
  const low: Pose = { h: 1.8, y: 0.02 }
  person(m, DARK, { ...low, arms: [[[-0.125, 0.8, 0], [-0.19, 0.64, 0.03], [-0.17, 0.5, 0.12]], [[0.125, 0.8, 0], [0.19, 0.64, 0.02], [0.18, 0.49, 0.08]]] })
  tunic(m, low)
  const high: Pose = { h: 2.3, y: 1.62 }
  plinth(m, [-199, 303], deg(5), [[0.95, 0.95, 0], [0.95, 0.95, 1.55], [0.6, 0.6, 1.56], [0.6, 0.6, 1.62], [0, 0, 1.62]], PINK)
  plate(m, 0, 0.7, 0.8, 0.55, 0.95, VEINED)
  lit(m, 1.6)
  person(m, DARK, { ...high, arms: [[[-0.125, 0.8, 0], [-0.27, 0.72, 0.05], [-0.37, 0.71, 0.14]], [[0.125, 0.8, 0], [0.19, 0.66, 0.02], [0.17, 0.52, 0.1]]] })
  tunic(m, high)
  round(m, high, [[0.075, 0.955], [0.06, 1.02], [0.012, 1.33], [0, 1.34]], DARK, 10)
  mass(m, high, DARK, 0.94, 1.33, 0.07, 0.012, 4, 1)
  // The torch: upright, out at the end of his arm.
  stick(m, high, [-0.38, 0.5, 0.15], [-0.38, 1, 0.15], 0.03, 0.036, DARK, 6)
  mass(m, { ...high, u: -0.38 * high.h, d: 0.15 * high.h }, DARK, 0.5, 1, 0.034, 0.036, 3, 1)
}
/** The short smock with its belt, and the cape that ties at the neck. */
function tunic(m: Mason, pose: Pose): void {
  round(m, pose, [[0.155, 0.36], [0.1, 0.55], [0.125, 0.72], [0.12, 0.8]], DARK, 14, 0.07, 0.8)
  round(m, pose, [[0.2, 0.36], [0.175, 0.6], [0.145, 0.78], [0.07, 0.86]], DARK, 14, 0.05, 0.66, 0.07)
}
