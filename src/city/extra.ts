/** Something the city has besides its streets, that may move: the sky's visitors, the great tree, the wheel, the river's lights. */
import type * as THREE from 'three'
import type { CityData } from './cityWorker'
import type { Materials, Shared } from './materials'

export interface ExtraHost {
  data: CityData
  materials: Materials
  shared: Shared
  /** Christmas: what is only for it is not built outside it (`season.ts`). */
  festive: boolean
  /** Whoever asked for less motion gets none. */
  still: boolean
  small: boolean
  /** An upright window, as `src/home/loading/plates.ts` chooses its picture: the city comes out from behind it and has to match. */
  tall: boolean
}

export interface Extra {
  object: THREE.Object3D
  /** Once a frame while the city is what is seen. */
  update?(seconds: number, elapsed: number, eye: THREE.Vector3): void
}
