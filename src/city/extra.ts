/** Something the city has besides its streets, that may move: the sky's visitors, the great tree, the wheel, the river's lights. */
import type * as THREE from 'three'
import type { CityData } from './cityWorker'
import type { River } from './landmarks/river'
import type { Materials, Shared } from './materials'
import type { DoorId } from './venues/doors'
import type { Gate } from './venues/venue'

export interface ExtraHost {
  data: CityData
  /** Where the walls of the river are lit (`landmarks/river.ts`). */
  lamps: River['lamps']
  materials: Materials
  shared: Shared
  /** Christmas: what is only for it is not built outside it (`season.ts`). */
  festive: boolean
  /** Whoever asked for less motion gets none. */
  still: boolean
  small: boolean
  /** An upright window, as `src/home/loading/plates.ts` chooses its picture: the city comes out from behind it and has to match. */
  tall: boolean
  /** What whoever looks is about: the city turns on its own, somebody has it in hand, it is a map with its names, or they are at something else that is not to be disturbed. */
  watch(): 'flight' | 'hand' | 'map' | 'busy'
}

/** The way into one of `venues/doors.ts`, seen from the city. */
export interface Door {
  id: DoorId
  /** Whether a point of the picture is on it. `tall`: of the picture, in CSS pixels. */
  under(right: number, up: number, camera: THREE.PerspectiveCamera, tall: number, finger: boolean): boolean
  /** A hand is over it, or not any more. */
  point(on: boolean): void
  /** By where one comes from: there is somebody on the way. */
  gate(eye: { x: number; y: number; z: number }): Gate
}

export interface Extra {
  object: THREE.Object3D
  /** Once a frame while the city is what is seen. */
  update?(seconds: number, elapsed: number, eye: THREE.Vector3): void
  door?: Door
  /** How much it would have the eye look up now, in radians. */
  readonly gaze?: number
}
