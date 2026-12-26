import { describe, expect, it } from 'vitest'
import type { Landmark } from '.'
import { BLOCK } from '../blocks'
import { apart } from './cut'
import { FINENESSES, joined } from './joined'
import type { Stone } from './mason'

/** A wall ten metres wide that stands at `x`. */
const wall = (name: string, x: number): Landmark => {
  const stone: Stone = {
    position: new Float32Array([x, 0, 0, x + 10, 0, 0, x + 10, 6, 0, x, 6, 0]), face: new Int8Array(16).fill(x), paint: new Uint8Array(16).fill(x), wash: new Uint8Array(16).fill(x + 1),
    index: new Uint32Array([0, 1, 2, 0, 2, 3]), upTo: [6, 6, 6, 6],
  }
  return { name, stone, cut: apart(stone, true) }
}
const spots = (index: Uint32Array, position: Float32Array): string[] => [...index].map((corner) => [...position.subarray(corner * 3, corner * 3 + 3)].join())

describe('the landmarks in one piece', () => {
  const all = [wall('one', 0), wall('two', 100)], { stone, cut, among } = joined(all)

  it('keep every triangle where it was, and its paint', () => {
    for (const half of [0, 1] as const) expect(spots(cut[half].index, stone.position)).toEqual(all.flatMap((one) => spots(one.cut[half].index, one.stone.position)))
    expect(cut[0].index.length + cut[1].index.length).toBe(12)
    expect([stone.face[15], stone.face[16], stone.paint[16], stone.wash[16]]).toEqual([0, 100, 100, 101])
  })

  it('know whose each block is, and follow one another', () => {
    for (const { index, blocks } of cut) {
      let end = 0
      for (let b = 0; b < blocks.length; b += BLOCK) {
        expect(blocks[b + 6]).toBe(end)
        end = blocks[b + 7]!
        const { box } = among[Math.floor(blocks[b + 8]! / FINENESSES)]!
        expect([blocks[b], blocks[b + 3]]).toEqual([box[0], box[3]])
      }
      expect(end).toBe(index.length)
    }
    expect(among).toEqual([{ name: 'one', box: [0, 0, 0, 10, 6, 0] }, { name: 'two', box: [100, 0, 0, 110, 6, 0] }])
  })
})
