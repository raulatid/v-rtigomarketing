import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { expect, it } from 'vitest'
import type { CityIndex } from '../format'
import { carveLandmarks, type Landmark } from '.'
import { opening } from './opening'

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

it('opens on a computer with each by itself and nothing left out, so that none of them changes for another as one comes near', () => {
  const told = ({ name, stone, cut }: Landmark): unknown[] => [name, stone.position.length, cut[0].index.length, cut[1].index.length], all = carveLandmarks(index, () => 0)
  const { landmarks, afar } = opening(index, false), telephone = opening(index, true)
  expect(afar).toBeNull()
  expect(landmarks.map(told)).toEqual(all.map(told))
  expect(telephone.landmarks).toEqual([])
  expect(telephone.afar!.among.map(({ name }) => name)).toEqual(all.map(({ name }) => name))
}, 20_000)
