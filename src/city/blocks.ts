/**
 * The city goes to the card in big pieces, so that few orders draw it all, and of each piece the picture usually shows a
 * corner: four in five of the triangles were worked out for nothing. So the triangles of a piece are kept in blocks, one
 * after another, and only those in sight are asked for (`seen.ts`). This half is arithmetic, and is done in the workers.
 */

/** For each block: its box (from, to), where its corners start and end in the index, and how fine what it holds is. */
export type Blocks = Float32Array
export const BLOCK = 9

/** Every other bit, so that blocks that are neighbours in the city are so in the list too, and one order draws several. */
const spread = (n: number): number => {
  let out = 0
  for (let bit = 0; bit < 12; bit += 1) out += ((n >> bit) & 1) * 4 ** bit
  return out
}

/** Puts the index in order, by blocks of `side` metres, within each of the finenesses that end at `ends`. */
export function intoBlocks(index: Uint32Array, position: Float32Array, ends: readonly number[], side: number): Blocks {
  const blocks: number[] = []
  let from = 0
  ends.forEach((end, fineness) => {
    const count = (end - from) / 3, block = new Uint32Array(count), known = new Map<number, number>(), sizes: number[] = [], keys: number[] = []
    for (let t = 0; t < count; t += 1) {
      const a = index[from + t * 3]! * 3, i = Math.floor(position[a]! / side) + 2048, j = Math.floor(position[a + 2]! / side) + 2048, key = i * 4096 + j
      let id = known.get(key)
      if (id === undefined) {
        id = sizes.length
        known.set(key, id)
        sizes.push(0)
        keys.push(spread(i) * 2 + spread(j))
      }
      block[t] = id
      sizes[id]! += 3
    }
    const order = keys.map((_, id) => id).sort((a, b) => keys[a]! - keys[b]!), next: number[] = [], place: number[] = []
    let start = from
    for (const id of order) {
      next[id] = start
      place[id] = blocks.length
      blocks.push(Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity, start, start + sizes[id]!, fineness)
      start += sizes[id]!
    }
    const old = index.slice(from, end)
    for (let t = 0; t < count; t += 1) {
      const id = block[t]!, at = place[id]!
      for (let corner = 0; corner < 3; corner += 1) {
        const vertex = old[t * 3 + corner]!
        index[next[id]!] = vertex
        next[id]! += 1
        for (let c = 0; c < 3; c += 1) {
          const value = position[vertex * 3 + c]!
          if (value < blocks[at + c]!) blocks[at + c] = value
          if (value > blocks[at + 3 + c]!) blocks[at + 3 + c] = value
        }
      }
    }
    from = end
  })
  return new Float32Array(blocks)
}
