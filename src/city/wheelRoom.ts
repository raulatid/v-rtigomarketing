/** Room for the wheel. Apart from `wheel.ts`, which arrives with the city already open, because the trees are planted before. */
import type { CityData } from './cityWorker'
import { MAP_MIN } from './format'

/** Where it stands and which way it runs: the same as in `venues/wheelPlan.ts`, that is not here so as not to come with it. */
export const SITE = [-370, 155.1, -0.2] as const
/** The young trees that would have their branches in its cabins are planted in the corner of the map, where nobody is. And those before its steps. The great fig beside it stays. */
export function clearWheel({ trees, crowns }: Pick<CityData, 'trees' | 'crowns'>): void {
  const c = Math.cos(SITE[2]), s = Math.sin(SITE[2])
  crowns.forEach((wide, i) => {
    const x = trees[i * 4]! - SITE[0], z = trees[i * 4 + 1]! - SITE[1]
    if (wide < 6 && Math.abs(x * c - z * s) < 19 && Math.abs(x * s + z * c - 5) < 10.5) trees.set([MAP_MIN.x + 3, MAP_MIN.z + 3], i * 4)
  })
}
