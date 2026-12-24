import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { describe, expect, it } from 'vitest'
import type { CityIndex } from '../format'
import { carveRiver } from './river'
import { crossed } from './riverside'

const index = JSON.parse(gunzipSync(readFileSync(new URL('../../../public/city/murcia.json.gz', import.meta.url))).toString()) as CityIndex

describe('river', () => {
  const { stones, reeds, lamps } = carveRiver(index)
  it('has its walls, its bridges and the kerbs of the ponds, with every triangle in one of the two parts', () => {
    expect(stones.length).toBeGreaterThan(20)
    for (const { stone, cut: [solid, holed] } of stones) expect(solid.index.length + holed.index.length).toBe(stone.index.length)
    expect(stones.reduce((sum, { stone }) => sum + stone.index.length / 3, 0)).toBeGreaterThan(60_000)
    expect(reeds.length).toBeGreaterThan(100)
  })
  it('lights the wall from the Malecón to Vistabella, one line apart from the next and none across a bridge', () => {
    expect(lamps.length).toBeGreaterThan(80)
    for (const [i, [foot, head]] of lamps.entries()) {
      expect(foot[0]).toBeGreaterThan(-385)
      expect(foot[0]).toBeLessThan(946)
      expect(head[1]).toBeGreaterThan(foot[1])
      expect(crossed(foot[0], foot[2])).toBe(false)
      const next = lamps[i + 1]
      // From one bank to the other it starts again.
      if (next) expect(Math.hypot(next[0][0] - foot[0], next[0][2] - foot[2])).toBeGreaterThan(9)
    }
  })
})
