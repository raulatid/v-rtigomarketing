import type { CityIndex } from '../format'
import { carveLandmarks, type Landmark } from '.'
import { type Afar, joined, LEFT_OUT } from './joined'

/**
 * What the city opens on. A telephone, on all of them in one piece, each of which changes for its own as one comes near
 * (`afar.ts`). A computer, on each by itself: there the change is seen, a whole ring of seats from one picture to the next.
 */
export function opening(index: CityIndex, small: boolean): { landmarks: Landmark[]; afar: Afar | null } {
  const all = carveLandmarks(index, () => 0, undefined, small ? LEFT_OUT.metres : 0)
  return small ? { landmarks: [], afar: joined(all) } : { landmarks: all, afar: null }
}
