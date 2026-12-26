/**
 * Murcia as its own map: up over the south bank, looking past the cathedral to the Christ of Monteagudo, everywhere one can go into is
 * in the picture, each place under its name. There is nothing drawn over the city: the names are those of `signs.ts`, and the five
 * places that have none from the air have theirs from here, only for as long as the map lasts. It comes once the city is open.
 */
import * as THREE from 'three'
import type { ExtraHost } from '../extra'
import { WATER_LEVEL } from '../format'
import { PLACE } from '../monteagudoModel'
import type { Pose } from '../orbit'
import type { Turns } from '../turns'
import { AXIS } from './belfryBells'
import { STAGE } from './belfryDoor'
import { HIM } from './christDoor'
import { DOORS, type DoorId } from './doors'
import { PAD } from './heliPad'
import { GOLD, HEADER, nameSize, type Sign, type Signs, TOGETHER } from './signs'
import { GATES } from './venue'
import { WHEEL } from './wheelPlan'

/** What each name points at: the top of the thing itself, or the back of the sardine by the boat. */
const SPOTS: Record<DoorId, Sign['spot']> = {
  belfry: { x: AXIS.x, z: AXIS.z, height: STAGE.high },
  wheel: { x: WHEEL.x, z: WHEEL.z, height: WHEEL.hub + WHEEL.radius },
  boat: { x: -172, z: 203, height: WATER_LEVEL + 2.5 },
  helicopter: { x: PAD.x, z: PAD.z, height: PAD.y + 3 },
  christ: { ...PLACE, height: HIM.crown },
}
export const names = (festive: boolean): Sign[] =>
  (Object.keys(SPOTS) as DoorId[]).filter((id) => festive || !DOORS[id].festive).map((id) => ({ id, spot: SPOTS[id], tint: [GOLD[0], GOLD[1], GOLD[2]] }))

/** The five names, as many to a mesh as those of the city, that draw with the same shader. */
export function* buildNames({ festive }: Pick<ExtraHost, 'festive'>, signs: Signs): Turns<{ object: THREE.Object3D }> {
  const object = new THREE.Group(), all = names(festive)
  object.name = 'names'
  for (let i = 0; i < all.length; i += TOGETHER) object.add(yield* signs.more(all.slice(i, i + TOGETHER)))
  return { object }
}

const { atan, atan2, cos, hypot, max, min, PI, sin, tan } = Math
/** Which way it looks, from the north to the east, and over which point of the town it is held: across a screen, and up an upright one, that is narrow and has to look along the town. Across, some degrees less and the moon goes behind the ask in the header. */
const ACROSS = { heading: (40 * PI) / 180, x: 30, z: 50 }, UPRIGHT = { heading: (48 * PI) / 180, x: 100, z: 20 }
/**
 * Metres it goes up for each one it goes back. An upright picture is narrow, so that it cannot come any nearer: the taller it is the
 * higher it goes, and the city stands up in it from the header to the way out.
 */
const climbs = (width: number, height: number): number => (width < height ? max(0.5, min(0.78, 0.42 * (height / width) - 0.15)) : 0.38)
/** Metres it goes back, at the least and at the most. */
const BACK = { near: 400, far: 3200, step: 10 } as const
/** Pixels from each side to the nearest place, at the least: as far in as a name may stand (`signs.ts`), or its thread would come out from beside the word. */
const LEAST = 20
/** Pixels at the foot of the picture that belong to the way out: under it, and beside it on a phone on its side. */
const FOOT = { under: 110, beside: 26, low: 520 } as const

/**
 * From where to look, as near as it can be with every place in a picture of this many pixels: the Christ always under the header, with
 * room for his name, and the others inside the edges. `fov` in degrees, up and down.
 */
export function overlook(festive: boolean, width: number, height: number, fov: number): Pose {
  const upright = width < height, climb = climbs(width, height), { heading, x, z } = upright ? UPRIGHT : ACROSS, s = sin(heading), c = cos(heading)
  const half = tan((fov * PI) / 360), aspect = width / height, letter = nameSize(width, height), side = max(LEAST, min(48, width / 30))
  const line = upright ? max(HEADER + letter * 4, height * 0.26) : HEADER + letter * 3.8, foot = height - (!upright && height <= FOOT.low ? FOOT.beside : FOOT.under)
  const spots = [...Object.values(GATES), ...names(festive)].map(({ spot }) => spot), him = SPOTS.christ
  const from = (back: number): { pose: Pose; all: boolean } => {
    const eye = { x: x - s * back, y: 40 + climb * back, z: z + c * back }
    const down = atan2(eye.y - him.height, (him.x - eye.x) * s - (him.z - eye.z) * c) + atan((1 - (2 * line) / height) * half), cd = cos(down), sd = sin(down)
    const all = spots.every((spot) => {
      const dx = spot.x - eye.x, dy = spot.height - eye.y, dz = spot.z - eye.z, ahead = dx * s - dz * c, away = ahead * cd - dy * sd
      const right = (dx * c + dz * s) / (away * half * aspect), up = (ahead * sd + dy * cd) / (away * half)
      return away > 50 && Math.abs(right) * width < width - side * 2 && ((1 - up) * height) / 2 < foot
    })
    return { pose: { ...eye, atX: x, atY: eye.y - back * tan(down), atZ: z }, all }
  }
  let back: number = BACK.near
  while (back < BACK.far && !from(back).all) back += BACK.step
  return from(back).pose
}
/** Metres from the eye to the point it goes round. */
export const reachOf = ({ x, y, z, atX, atY, atZ }: Pose): number => hypot(x - atX, y - atY, z - atZ)
