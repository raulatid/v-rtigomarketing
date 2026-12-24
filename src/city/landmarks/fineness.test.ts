import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { expect, it } from 'vitest'
import type { CityIndex } from '../format'
import { carveLandmarks, type Landmark } from '.'

const index = JSON.parse(gunzipSync(readFileSync('public/city/murcia.json.gz')).toString()) as CityIndex

it('carves only the ones it is asked for, and those with all they have', () => {
  const plain = carveLandmarks(index, () => 0), some: Landmark[] = []
  carveLandmarks(index, (name) => (name === 'romea' || name === 'catedral' ? 2 : null), (one) => some.push(one))
  expect(some.map(({ name }) => name).sort()).toEqual(['catedral', 'romea'])
  // In the place of the plain ones: the same names, and several times as much to see from close by.
  for (const { name, cut: [solid, holed] } of some) {
    const before = plain.find((one) => one.name === name)!
    expect(solid.index.length + holed.index.length).toBeGreaterThan(4 * (before.cut[0].index.length + before.cut[1].index.length))
  }
}, 20_000)
