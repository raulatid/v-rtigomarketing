import fs from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { describe, expect, it } from 'vitest'
import { isLit } from './courts'
import { type CityIndex, MAP_MIN, MAP_SIZE } from './format'

const { pitches, pools } = JSON.parse(gunzipSync(fs.readFileSync('public/city/murcia.json.gz')).toString()) as CityIndex

describe('the courts of the packed city', () => {
  it('stand on the map, with a direction and a size somebody can play on', () => {
    expect(pitches.length).toBeGreaterThan(60)
    for (const [sport, x, z, ux, uz, l, w] of pitches) {
      expect(sport % 10).toBeLessThan(6)
      expect(sport).toBeLessThan(100)
      expect(x).toBeGreaterThan(MAP_MIN.x)
      expect(z).toBeGreaterThan(MAP_MIN.z)
      expect(Math.max(x - MAP_MIN.x, z - MAP_MIN.z)).toBeLessThan(MAP_SIZE)
      expect(Math.hypot(ux, uz)).toBeCloseTo(1, 1)
      expect(l).toBeGreaterThanOrEqual(w)
      expect(l).toBeLessThan(70)
    }
  })
  it('leaves some with their lamps on and most in the dark', () => {
    const lit = pitches.filter(isLit).length / pitches.length
    expect(lit).toBeGreaterThan(0.1)
    expect(lit).toBeLessThan(0.5)
  })
  it('brings pools with an edge to walk round', () => { for (const ring of pools) expect(ring.length).toBeGreaterThan(3) })
})
