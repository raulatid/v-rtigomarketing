import fs from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { describe, expect, it } from 'vitest'
import type { CityIndex } from '../format'
import { floorsKept, REMADE, WHOLE } from './remade'

const index = JSON.parse(gunzipSync(fs.readFileSync('public/city/murcia.json.gz')).toString()) as CityIndex
const raw = gunzipSync(fs.readFileSync('public/city/murcia.bin.gz'))
const kept = floorsKept(index, raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength) as ArrayBuffer)

describe('what is built anew', () => {
  it('finds a building of its own under every spot', () => {
    // Two spots on one roof, or a spot in a yard, and there would be fewer.
    expect(kept.filter((floors) => floors !== WHOLE).length).toBe(REMADE.length)
    expect(kept.filter((floors) => floors === 0).length).toBe(REMADE.filter(([, , floors]) => floors === 0).length)
  })

  it('has no spot inside a landmark, which the packed city already leaves out', () => {
    const inside = (ring: readonly (readonly [number, number])[], x: number, z: number): boolean =>
      ring.reduce((odd, [ax, az], i) => { const [bx, bz] = ring[(i + 1) % ring.length]!; return (az > z) !== (bz > z) && x < ax + ((z - az) / (bz - az)) * (bx - ax) ? !odd : odd }, false)
    for (const [x, z] of REMADE) for (const [name, plans] of Object.entries(index.plans)) for (const plan of plans) expect(inside(plan, x, z), `${name} ${x} ${z}`).toBe(false)
  })
})
