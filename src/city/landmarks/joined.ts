/** All the landmarks as they are told from afar, in a single piece of stone: arithmetic, for the worker that carves them. */
import { BLOCK } from '../blocks'
import type { Landmark } from '.'
import type { Cut, Part } from './cut'
import type { Stone } from './mason'

/** `among`: in the order of the numbers their blocks carry where the others say how fine they are, `FINENESSES` for each; and the box each fits in, from and to. */
export interface Afar { stone: Stone; cut: Cut; among: { name: string; box: Box }[] }
export type Box = readonly [x0: number, y0: number, z0: number, x1: number, y1: number, z1: number]

/** What is told of each from anywhere, and what is not from the other end of the city (`SLIMMER`, in `mason.ts`). */
export const FINENESSES = 2
const NONE = new Uint32Array(0)

/** What the plain ones leave out, in metres (`Mason`), and from how far each stands for all of it: there that is a point and a half of a telephone's screen. */
export const LEFT_OUT = { metres: 0.55, from: 260 } as const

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
    among.push({ name, box: boxOf(stone.position) })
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
        blocks[block + 8] = k * FINENESSES + blocks[block + 8]!
        block += BLOCK
      }
      end += part.index.length
    })
    return { index, blocks, upTo: [end, end, end, end] }
  }
  return { stone: { position, face, paint, wash, index: NONE, upTo: [0, 0, 0, 0] }, cut: [half(0), half(1)], among }
}

function boxOf(position: Float32Array): Box {
  const box: [number, number, number, number, number, number] = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]
  for (let i = 0; i < position.length; i += 1) { const c = i % 3, value = position[i]!; if (value < box[c]!) box[c] = value; if (value > box[c + 3]!) box[c + 3] = value }
  return box
}
