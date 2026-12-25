/**
 * The Christ of Monteagudo, as he is and not as Murcia sees him (`../monteagudo.ts`): where he stands, how high each part of him is, and where one
 * may stand before him. Sources say fourteen metres of figure on twenty of pedestal; what lies between those numbers comes from the proportions of
 * photographs, and is a supposition.
 */
import { FACING } from '../monteagudo'
import { mix, PLACE, smooth } from '../monteagudoModel'
import type { Sight, Stand, View } from './vantage'

/** Metres over the vega: the rock under the pedestal, the pedestal's top, the hem of his tunic, his eyes and the crown of his head. */
export const HEIGHTS = { rock: 104.4, top: 123.8, feet: 126, eyes: 137.05, crown: 138.2 } as const
/** Straight before him, and to his left, east and south. */
export const AHEAD = [Math.sin(FACING), -Math.cos(FACING)] as const, LEFT = [-Math.cos(FACING), -Math.sin(FACING)] as const
/** From his own axes, x to his left and z before him, to the city's. */
export const fromHim = (x: number, y: number, z: number): { x: number; y: number; z: number } => ({ x: PLACE.x + LEFT[0] * x + AHEAD[0] * z, y, z: PLACE.z + LEFT[1] * x + AHEAD[1] * z })

/** Metres from him at the furthest and at the closest: from the whole hill to the chips in his face. */
const FAR = 78, CLOSE = 5.6
export const metresAt = (near: number): number => FAR * (CLOSE / FAR) ** near
/** His arms, so many metres to each side; whoever comes close from there has to be over them. */
const ARMS = 5.5
export const CHRIST_VIEW: View = {
  // A little to his right and from below, as his own floodlights: from there the moon comes up past his other hand.
  first: { yaw: -0.58, pitch: -0.2, near: 0.42 },
  heights(near, yaw) {
    const beside = smooth(0.5, 0.85, Math.abs(Math.sin(yaw))) * smooth(ARMS * 2.6, ARMS * 1.5, metresAt(near))
    return [mix(mix(-0.34, -0.52, near), 0.03, beside), mix(0.95, 0.5, near)]
  },
  sight({ yaw, pitch, near }: Stand, aspect: number): Sight {
    // On an upright picture his arms are what does not fit; on a telephone held on its side, his head, under the sign of the page.
    const low = smooth(1.8, 2.1, aspect), reach = metresAt(near) * mix(1, 1.08, smooth(0.62, 0.42, aspect)) * mix(1, 1.07, low), flat = Math.cos(pitch) * reach, y = 113 + 53.1 * near - 29.2 * near * near + 0.06 * reach * low, lean = 0.7 * near
    const at = fromHim(0, y, lean)
    const x = LEFT[0] * Math.sin(yaw) + AHEAD[0] * Math.cos(yaw), z = LEFT[1] * Math.sin(yaw) + AHEAD[1] * Math.cos(yaw)
    return { eye: { x: at.x + x * flat, y: y + Math.sin(pitch) * reach, z: at.z + z * flat }, at }
  },
}
