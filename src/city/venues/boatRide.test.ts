import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { describe, expect, it } from 'vitest'
import { type CityIndex, WATER_LEVEL } from '../format'
import { buildBoatDoor } from './boatDoor'
import type { Hull } from './boatPlan'
import { openBoat } from './boatRide'
import { bench } from './rideBench'

const index = JSON.parse(gunzipSync(readFileSync('public/city/murcia.json.gz')).toString()) as CityIndex
const city = bench(index, buildBoatDoor, openBoat, 'boat-ride')

describe('the boat', () => {
  it('is got into and goes up the river by itself, with her wheel in the picture', async () => {
    for (const [wide, high] of [[1440, 900], [390, 844], [812, 375]] as const) {
      const { camera, ride, said } = city(false, wide, high), { venue, go, inside } = await ride(), { hull } = inside.userData.ride as { hull: Hull }
      go(2.2)
      expect(venue.boarding).toBe(false)
      expect(said[0]).toContain('barca')
      const { x } = hull
      go(8)
      expect(hull.x).toBeLessThan(x - 10)
      expect(camera.position.y).toBeGreaterThan(WATER_LEVEL + 1)
      let on = 0
      for (let right = -0.98; right < 1; right += 0.04) for (let up = -0.98; up < 0.2; up += 0.04) if (venue.grab!(right, up)) { on += 1; venue.release() }
      expect(on).toBeGreaterThan(8)
      venue.leave()
      go(1.8)
      expect(venue.left).toBe(true)
      venue.dispose()
    }
  })
})
