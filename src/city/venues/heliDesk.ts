/** Where the desk of the helicopter is: the edge of its hood, and its face, that leans away from one's knees. */
import { unit, type Vec3 } from './belfryClay'

/** The near edge of the hood, how high, and half of its width. */
export const HOOD = { x: 1.70, y: 0.05, half: 0.60 } as const
/** Its face: the middle of its foot; and to the right, up and out of it. */
export const FACE = { foot: [1.68, HOOD.y - 0.40, 0] as Vec3, right: [0, 0, 1] as Vec3, up: unit([0.17, 1, 0]), out: unit([-1, 0.17, 0]) } as const
/** From its face to the machine: to the right, up and out. */
export const onDesk = (x: number, y: number, z: number): Vec3 => [0, 1, 2].map((k) => FACE.foot[k]! + FACE.right[k]! * x + FACE.up[k]! * y + FACE.out[k]! * z) as unknown as Vec3
