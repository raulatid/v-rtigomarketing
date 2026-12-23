import { readFileSync, statSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { describe, expect, it } from 'vitest'
import { putBack } from './columns'
import { Facade } from './facades'
import { BIN_BYTES, FACADE_BYTES, PICTURES, type CityIndex } from './format'

/** The city as it is served: what `build_city.py` and `facades.py` wrote, read the way the browser reads it. */
const index = JSON.parse(gunzipSync(readFileSync('public/city/murcia.json.gz')).toString()) as CityIndex
const packed = gunzipSync(readFileSync('public/city/murcia.bin.gz'))
const bin = new Uint8Array(putBack(packed.buffer.slice(packed.byteOffset, packed.byteOffset + packed.length) as ArrayBuffer, index))

const [from, count] = index.sections.facades
const records = new Uint8Array(bin.buffer, bin.byteOffset + from, count * FACADE_BYTES)

describe('the packed city', () => {
  it('weighs what the loading bar expects', () => {
    expect(statSync('public/city/murcia.bin.gz').size).toBe(BIN_BYTES)
  })

  it('asks for each picture with the stamp of the one there is', () => {
    for (const [name, bytes] of Object.entries(PICTURES)) expect([name, statSync(`public/city/${name}.webp`).size]).toEqual([name, bytes])
  })

  it('gives every building a facade that exists', () => {
    const [at, buildings] = index.sections.buildings
    const worn = new Set<number>()
    for (let i = 0; i < buildings; i += 1) worn.add(bin[at + i * 8 + 2]! + bin[at + i * 8 + 7]! * 256)
    expect(Math.max(...worn)).toBeLessThan(count)
    expect(Math.min(...worn)).toBeGreaterThan(0)
    // Nearly every photographed building wears its own; the rest borrow from them.
    expect(worn.size).toBeGreaterThan(1500)
  })

  it('has openings in every row of every record', () => {
    for (let record = 1; record < count; record += 1) {
      const front = new Facade(records, record)
      expect(front.spacing, `record ${record}`).toBeGreaterThan(1.5)
      expect(front.spacing, `record ${record}`).toBeLessThan(5)
      for (const floor of [1, 3, 6]) expect(front.opening(floor, 7, 0, 4), `record ${record}`).toBeLessThan(8)
    }
  })

  it('runs streets, trees and lamps inside the map', () => {
    expect(index.streets.length).toBeGreaterThan(2500)
    for (const [name, , width, , line] of index.streets) {
      expect(name).toBeLessThan(index.names.length)
      expect(width).toBeGreaterThan(0)
      expect(line.length).toBeGreaterThanOrEqual(4)
    }
    for (const section of ['trees', 'lamps', 'crossings'] as const) expect(index.sections[section][1]).toBeGreaterThan(100)
  })
})
