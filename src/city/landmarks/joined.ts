/** All the landmarks as they are told from afar, in a single piece of stone: arithmetic, for the worker that carves them. */
import { BLOCK } from '../blocks'
import type { Landmark } from '.'
import type { Cut, Part } from './cut'
import type { Stone } from './mason'

/** `among`: in the order of the numbers their blocks carry where the others say how fine they are; and the ball each fits in, x, y, z and radius. */
export interface Afar { stone: Stone; cut: Cut; among: { name: string; ball: readonly [number, number, number, number] }[] }

const NONE = new Uint32Array(0)

export function joined(all: readonly Landmark[]): Afar {
  const corners = all.reduce((sum, { stone }) => sum + stone.position.length / 3, 0)
  const position = new Float32Array(corners * 3), face = new Int8Array(corners * 4), paint = new Uint8Array(corners * 4), wash = new Uint8Array(corners * 4)
  const among: Afar['among'] = [], starts: number[] = []
  let at = 0
  for (const { name, stone } of all) {
    starts.push(at)
    position.set(stone.position, at * 3)
    face.set(stone.face, at * 4)
    paint.set(stone.paint, at * 4)
    wash.set(stone.wash, at * 4)
    at += stone.position.length / 3
    among.push({ name, ball: ballOf(stone.position) })
  }
  /** One of the two halves of each, one after another. */
  const half = (which: 0 | 1): Part => {
    const parts = all.map(({ cut }) => cut[which]), index = new Uint32Array(parts.reduce((sum, part) => sum + part.index.length, 0)), blocks = new Float32Array(parts.reduce((sum, part) => sum + part.blocks.length, 0))
    let end = 0, block = 0
    parts.forEach((part, k) => {
      for (let i = 0; i < part.index.length; i += 1) index[end + i] = part.index[i]! + starts[k]!
      for (let b = 0; b < part.blocks.length; b += BLOCK) {
        blocks.set(part.blocks.subarray(b, b + BLOCK), block)
        blocks[block + 6]! += end
        blocks[block + 7]! += end
        blocks[block + 8] = k
        block += BLOCK
      }
      end += part.index.length
    })
    return { index, blocks, upTo: [end, end, end, end] }
  }
  return { stone: { position, face, paint, wash, index: NONE, upTo: [0, 0, 0, 0] }, cut: [half(0), half(1)], among }
}

function ballOf(position: Float32Array): readonly [number, number, number, number] {
  const low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity]
  for (let i = 0; i < position.length; i += 1) { const c = i % 3, value = position[i]!; if (value < low[c]!) low[c] = value; if (value > high[c]!) high[c] = value }
  const [x, y, z] = low.map((from, c) => (from + high[c]!) / 2) as [number, number, number]
  return [x, y, z, Math.hypot(high[0]! - x, high[1]! - y, high[2]! - z)]
}
