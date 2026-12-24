/**
 * All that is stone about the water: the walls that hold the river, its bridges and the kerbs of the ponds, carved with the
 * landmarks away from the page (`../landmarksWorker.ts`), and with them the spots that depend on where those walls run: what grows
 * at the water's edge and the pillars that are lit. `../scenery.ts` puts the water between them.
 */
import type { CityIndex } from '../format'
import { apart, type Cut } from './cut'
import { Mason, type Stone } from './mason'
import type { Point } from './ring'
import { walled } from './riverPlan'
import { CROSSINGS, crossed, pond, shores } from './riverside'

type Spot = readonly [number, number, number]
export interface River {
  stones: { stone: Stone; cut: Cut }[]
  reeds: Spot[]
  /** Foot and head of each line of light up the wall, one pillar in three. */
  lamps: (readonly [Spot, Spot])[]
}

const inside = (ring: readonly Point[], x: number, z: number): boolean => {
  let hit = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i, i += 1) {
    const a = ring[i]!, b = ring[j]!
    if (a[1] > z !== b[1] > z && x < ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]) + a[0]) hit = !hit
  }
  return hit
}

const WEST = -384, EAST = 945, APART = 19
/** Where to look for a bridge: against one, a line of light would be cut in two by its stone. */
const CLEAR: readonly Point[] = [[0, 0], [3.5, 0], [-3.5, 0], [0, 3.5], [0, -3.5]]

export function carveRiver({ river: waters, decks }: Pick<CityIndex, 'river' | 'decks'>): River {
  const out: River = { stones: [], reeds: [], lamps: [] }, river = waters[0]!
  const isDeck = (x: number, z: number): boolean => crossed(x, z) || decks.some((deck) => inside(deck, x, z))
  const carve = (draw: (m: Mason) => void): void => {
    const mason = new Mason()
    draw(mason)
    const stone = mason.carve()
    out.stones.push({ stone, cut: apart(stone) })
  }
  let walked = APART, last: Spot | null = null
  for (const shape of waters) {
    const open = shape.slice(0, -1)
    if (!walled(shape, river)) {
      carve((m) => pond(m, open, decks.filter((deck) => deck.some(([x, z]) => inside(open, x, z)))))
      continue
    }
    for (const shore of shores(open, isDeck)) {
      carve((m) => shore.draw(m))
      out.reeds.push(...shore.reeds)
      if (shape === river) for (const [foot, head] of shore.pillars) {
        if (last) walked += Math.hypot(foot[0] - last[0], foot[2] - last[2])
        last = foot
        if (walked < APART || foot[0] < WEST || foot[0] > EAST || CLEAR.some(([x, z]) => isDeck(head[0] + x, head[2] + z) || isDeck(foot[0] + x, foot[2] + z))) continue
        walked = 0
        out.lamps.push([foot, head])
      }
    }
  }
  CROSSINGS.forEach(carve)
  return out
}
