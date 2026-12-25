/** The corner of the Reina Sofía where the helicopter stands (`../landmarks/reinaSofia.ts`): what the city has to know of it before anybody flies it. In the city's metres. */

/** The platform: its middle, how high it is, and its painted ring. */
export const PAD = { x: 707.4, z: 198, y: 34.56, r: 12 } as const
/** The machine: how high its skids carry its middle over the ground, how far its rotor reaches, and where the eyes are of whoever flies it: ahead, up and to the right. */
export const CRAFT = { stands: 1.62, rotor: 5.1, eyes: [0.92, 0.36, 0.42] } as const
/** Which way it stands on the platform: looking up the river, to the cathedral. */
export const PARKED = Math.PI + 0.12

/** The hospital seen from over it, round its two wings and the platform. */
const PLAN: readonly (readonly [number, number])[] = [
  [611, 216], [616, 232], [664, 218.6], [684, 214.8], [708, 213.6], [719.5, 214.8], [755.5, 117.4], [736, 122], [717.6, 171], [703, 184], [669, 199.4],
]
/** The top of it, and of what is pressed with it. */
export const HOSPITAL = { x: 690, z: 203, top: 36 } as const
export function onHospital(x: number, z: number): boolean {
  let within = false
  for (let i = 0, j = PLAN.length - 1; i < PLAN.length; j = i, i += 1) {
    const [ax, az] = PLAN[i]!, [bx, bz] = PLAN[j]!
    if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) within = !within
  }
  return within
}
/** How high over the street a line of sight comes into the hospital, or -1 if it goes by. `eye` and `way`, in the city's metres. */
export function meets(eye: { x: number; y: number; z: number }, way: { x: number; y: number; z: number }): number {
  if (way.y >= -1e-4) return -1
  const from = Math.max(0, (HOSPITAL.top - eye.y) / way.y), to = -eye.y / way.y, steps = Math.min(160, Math.ceil(to - from) + 1)
  for (let k = 0; k <= steps; k += 1) { const t = from + ((to - from) * k) / steps; if (onHospital(eye.x + way.x * t, eye.z + way.z * t)) return eye.y + way.y * t }
  return -1
}
