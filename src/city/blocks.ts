/**
 * The city goes to the card in big pieces, so that few orders draw it all, and of each piece the picture usually shows a
 * corner: four in five of the triangles were worked out for nothing. So the triangles of a piece are kept in blocks, one
 * after another, and only those in sight are asked for (`seen.ts`). This half is arithmetic, and is done in the workers.
 */

/** For each block: its box (from, to), where its corners start and end in the index, how fine what it holds is, and which way it all looks. */
export type Blocks = Float32Array
export const BLOCK = 10
/** The ways a wall may look, an eighth of the compass each. What lies flat, or leans, looks every way: `ROUND`. */
export const WAYS = 8
export const ROUND = -1

/** Every other bit, so that blocks that are neighbours in the city are so in the list too, and one order draws several. */
const spread = (n: number): number => {
  let out = 0
  for (let bit = 0; bit < 12; bit += 1) out += ((n >> bit) & 1) * 4 ** bit
  return out
}

/** Which of the ways a standing triangle looks, by the order of its corners. */
function wayOf(position: Float32Array, a: number, b: number, c: number): number {
  const ux = position[b]! - position[a]!, uy = position[b + 1]! - position[a + 1]!, uz = position[b + 2]! - position[a + 2]!
  const vx = position[c]! - position[a]!, vy = position[c + 1]! - position[a + 1]!, vz = position[c + 2]! - position[a + 2]!
  const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, flat = Math.hypot(x, z)
  return flat < 1e-9 || Math.abs(y) > flat * 0.02 ? ROUND : ((Math.round((Math.atan2(z, x) / Math.PI / 2) * WAYS) % WAYS) + WAYS) % WAYS
}

/** Puts the index in order, by blocks of `side` metres, within each of the finenesses that end at `ends`. `apart`: and each block by the way its walls look. */
export function intoBlocks(index: Uint32Array, position: Float32Array, ends: readonly number[], side: number, apart = false): Blocks {
  const blocks: number[] = []
  let from = 0
  ends.forEach((end, fineness) => {
    const count = (end - from) / 3, block = new Uint32Array(count), known = new Map<number, number>(), sizes: number[] = [], keys: number[] = [], ways: number[] = []
    for (let t = 0; t < count; t += 1) {
      const a = index[from + t * 3]! * 3, i = Math.floor(position[a]! / side) + 2048, j = Math.floor(position[a + 2]! / side) + 2048, way = apart ? wayOf(position, a, index[from + t * 3 + 1]! * 3, index[from + t * 3 + 2]! * 3) : ROUND, key = (i * 4096 + j) * (WAYS + 1) + way + 1
      let id = known.get(key)
      if (id === undefined) {
        id = sizes.length
        known.set(key, id)
        sizes.push(0)
        keys.push(spread(i) * 2 + spread(j))
        ways.push(way)
      }
      block[t] = id
      sizes[id]! += 3
    }
    const order = keys.map((_, id) => id).sort((a, b) => keys[a]! - keys[b]! || ways[a]! - ways[b]!), next: number[] = [], place: number[] = []
    let start = from
    for (const id of order) {
      next[id] = start
      place[id] = blocks.length
      blocks.push(Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity, start, start + sizes[id]!, fineness, ways[id]!)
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
