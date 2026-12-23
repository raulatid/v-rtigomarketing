/** A plain walled volume over a real plan: what stands where a landmark is not drawn yet. */
import { type Mason, paint, type Point, sides } from './mason'

const WALL = paint(0xb89a72, 'plaster'), ROOF = paint(0x8d7b68), TRIM = paint(0xcdbd9a)

export function mass(m: Mason, plan: readonly Point[], height: number): void {
  for (const [a, b] of sides(plan)) {
    const width = m.at(a, b)
    m.wall(0, width, 0, height, 0, WALL)
    m.cornice(0, width, height - 0.5, 0.5, 0.35, TRIM)
  }
  m.slab(plan, height, ROOF)
}
