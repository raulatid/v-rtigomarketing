/** What nothing shows through, on one side; and on the other what the light goes through. It is arithmetic, and is done where the stone is carved. */
import { type Blocks, intoBlocks } from '../blocks'
import { LAYER } from './layers'
import type { DrawnUpTo, Stone } from './mason'

/** Metres a block of them takes, at most: they are looked at one at a time (`seen.ts`). */
const SIDE = 40

export type Part = Pick<Stone, 'index' | 'upTo'> & { blocks: Blocks }
export type Cut = readonly [solid: Part, holed: Part]

/** Worked iron, balusters and hedges on one side, and on the other what nothing shows through. Each keeps its four finenesses. */
export function apart({ position, index, face, paint, upTo }: Stone, ways = false): Cut {
  const solid = new Uint32Array(index.length), holed = new Uint32Array(index.length), solidTo: DrawnUpTo = [0, 0, 0, 0], holedTo: DrawnUpTo = [0, 0, 0, 0]
  let s = 0, h = 0, i = 0
  upTo.forEach((end, fineness) => {
    for (; i < end; i += 3) {
      const a = index[i]!, kind = face[a * 4 + 3]! & (LAYER - 1), tone = paint[a * 4 + 3]!
      if (kind === 6 || kind === 11 || (kind === 5 && tone > 0 && tone < 255)) { holed[h] = a; holed[h + 1] = index[i + 1]!; holed[h + 2] = index[i + 2]!; h += 3 }
      else { solid[s] = a; solid[s + 1] = index[i + 1]!; solid[s + 2] = index[i + 2]!; s += 3 }
    }
    solidTo[fineness] = s
    holedTo[fineness] = h
  })
  const part = (corners: Uint32Array, to: DrawnUpTo, faced = false): Part => ({ index: corners, upTo: to, blocks: intoBlocks(corners, position, to, SIDE, faced) })
  return [part(solid.slice(0, s), solidTo, ways), part(holed.slice(0, h), holedTo)]
}
