import fs from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { describe, expect, it } from 'vitest'
import { putBack } from '../columns'
import { type CityIndex, WALL_BYTES } from '../format'
import { floorsKept, refaced, REFACED, REMADE, WHOLE } from './remade'

const index = JSON.parse(gunzipSync(fs.readFileSync('public/city/murcia.json.gz')).toString()) as CityIndex
const packed = gunzipSync(fs.readFileSync('public/city/murcia.bin.gz'))
const raw = new Uint8Array(putBack(packed.buffer.slice(packed.byteOffset, packed.byteOffset + packed.length) as ArrayBuffer, index))
const kept = floorsKept(index, raw.buffer)

describe('what is built anew', () => {
  it('finds a building of its own under every spot', () => {
    // Two spots on one roof, or a spot in a yard, and there would be fewer.
    expect(kept.filter((floors) => floors !== WHOLE).length).toBe(REMADE.length)
    expect(kept.filter((floors) => floors === 0).length).toBe(REMADE.filter(([, , floors]) => floors === 0).length)
  })

  it('finds the walls of every front that is drawn again, from end to end', () => {
    const view = new DataView(raw.buffer, raw.byteOffset, raw.byteLength), long = REFACED.map(() => 0)
    for (const tile of index.tiles) for (let i = 0; i < tile[3]!; i += 1) {
      const at = tile[2]! + i * WALL_BYTES, [x0, z0, x1, z1] = [0, 2, 4, 6].map((k) => view.getInt16(at + k, true) / 10) as [number, number, number, number]
      if (view.getUint8(at + 14) || !refaced(x0, z0, x1, z1)) continue
      const l = Math.hypot(x1 - x0, z1 - z0), which = REFACED.findIndex(([ax, az, bx, bz]) => ((x1 - x0) * (bx - ax) + (z1 - z0) * (bz - az)) / l / Math.hypot(bx - ax, bz - az) < -0.99 || ((x1 - x0) * (bx - ax) + (z1 - z0) * (bz - az)) / l / Math.hypot(bx - ax, bz - az) > 0.99)
      long[which]! += l
    }
    REFACED.forEach(([ax, az, bx, bz], i) => expect(long[i], `${ax} ${az}`).toBeCloseTo(Math.hypot(bx - ax, bz - az), 0))
  })

  it('has no spot inside a landmark, which the packed city already leaves out', () => {
    const inside = (ring: readonly (readonly [number, number])[], x: number, z: number): boolean =>
      ring.reduce((odd, [ax, az], i) => { const [bx, bz] = ring[(i + 1) % ring.length]!; return (az > z) !== (bz > z) && x < ax + ((z - az) / (bz - az)) * (bx - ax) ? !odd : odd }, false)
    for (const [x, z] of REMADE) for (const [name, plans] of Object.entries(index.plans)) for (const plan of plans) expect(inside(plan, x, z), `${name} ${x} ${z}`).toBe(false)
  })
})
