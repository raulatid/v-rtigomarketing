import type { Stone } from './mason'

/** How close two faces that look the same way have to be for the card to mix them up from across the city, in metres. */
const TOUCH = 0.025
/** And how far before a face there may be another that it would hide if it came nearer alone, as a wall its own windows. */
const REACH = 0.3
/** What is smaller across than this is under a pixel from where it happens. */
const SEEN = 0.25
const CELL = 4
/** The mark goes with what it is made of, in the same byte: so many for each sheet it lies over. */
export const LAYER = 32
const MOST = 3
/** At the same place, for what the rounding of a wall far from the middle of the city is. */
const SAME = 0.001
/** What is kept of each piece: the box it takes; the plane it lies in, its middle and its size. */
const BOX = 6, PLANE = 8

/** The same sheets of paper for all of them: ninety landmarks one after another, and to ask for new ones cost more than the sums. */
let room = 0, count = 0, used = 0
let boxes = new Float32Array(0), planes = new Float64Array(0), spans = new Uint32Array(0), heads = new Int32Array(0), links = new Int32Array(0), firsts = new Int32Array(0), sheets = new Int32Array(0)
function widen(more: number): void {
  const box = boxes, plane = planes, span = spans, sheet = sheets
  room = Math.max(more, room * 2)
  boxes = new Float32Array(room * BOX)
  planes = new Float64Array(room * PLANE)
  spans = new Uint32Array(room * 2)
  sheets = new Int32Array(room)
  boxes.set(box)
  planes.set(plane)
  spans.set(span)
  sheets.set(sheet)
}

/** The first piece of the sheet that one belongs to. */
function sheetOf(t: number): number {
  while (sheets[t]! !== t) t = sheets[t] = sheets[sheets[t]!]!
  return t
}

/** How far the face of `t` reaches: `mason.ts` lays each as a fan round its first corner. */
function fan(index: Uint32Array, t: number, many: number): number {
  let end = t + 1
  while (end < many && index[end * 3] === index[t * 3] && index[end * 3 + 1] === index[end * 3 - 1]) end += 1
  return end
}

/** Takes down the fan from `t` to `end`, if it is flat and large enough to be told from across the city. */
function take({ position, face, index }: Stone, t: number, end: number): boolean {
  const a = index[t * 3]! * 3, b = index[t * 3 + 1]! * 3, c = index[end * 3 - 1]! * 3
  const ux = position[b]! - position[a]!, uy = position[b + 1]! - position[a + 1]!, uz = position[b + 2]! - position[a + 2]!
  const vx = position[c]! - position[a]!, vy = position[c + 1]! - position[a + 1]!, vz = position[c + 2]! - position[a + 2]!
  if (ux * ux + uy * uy + uz * uz < SEEN * SEEN || vx * vx + vy * vy + vz * vz < SEEN * SEEN) return false
  const f = (a / 3) * 4, g = (b / 3) * 4, h = (c / 3) * 4
  // Round pieces have a normal for each corner.
  if (face[f] !== face[g] || face[f + 1] !== face[g + 1] || face[f + 2] !== face[g + 2] || face[f] !== face[h] || face[f + 2] !== face[h + 2]) return false
  const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.sqrt(nx * nx + ny * ny + nz * nz)
  if (l < SEEN * SEEN) return false
  if (count === room) widen(4096)
  // Out is where its corners say, for not all of them are laid the same way round.
  const s = nx * face[f]! + ny * face[f + 1]! + nz * face[f + 2]! < 0 ? -l : l, o = count * BOX, p = count * PLANE
  for (let k = 0; k < 3; k += 1) {
    let low = position[a + k]!, high = low
    for (let i = t * 3 + 1; i < end * 3; i += 1) { const q = position[index[i]! * 3 + k]!; if (q < low) low = q; else if (q > high) high = q }
    boxes[o + k] = low
    boxes[o + 3 + k] = high
    planes[p + 4 + k] = (low + high) / 2
  }
  planes[p + 7] = l
  planes[p] = nx / s
  planes[p + 1] = ny / s
  planes[p + 2] = nz / s
  planes[p + 3] = (nx * position[a]! + ny * position[a + 1]! + nz * position[a + 2]!) / s
  // Those that share a corner are one sheet: with only some of them nearer, it would be bent.
  sheets[count] = count
  for (let i = t * 3; i < end * 3; i += 1) {
    const first = firsts[index[i]!]!
    if (first < 0) firsts[index[i]!] = count
    else if (first !== count) sheets[sheetOf(count)] = sheetOf(first)
  }
  spans[count * 2] = t
  spans[count * 2 + 1] = end
  return true
}

/** How much two pieces share of one side. */
const shared = (a: number, b: number): number => Math.min(boxes[a + 3]!, boxes[b + 3]!) - Math.max(boxes[a]!, boxes[b]!)

/** 1 if `t` is over `s`, 2 if only before it, the same below zero if it is the other way round, and 0 if they have nothing to do with each other. */
function against({ face, paint, index }: Stone, t: number, s: number): number {
  // How far the smaller is before the larger, from its own middle: the plane of a small one is not to be trusted far from it.
  const q = t * PLANE, p = s * PLANE, small = planes[q + 7]! <= planes[p + 7]! * 1.01, m = small ? q : p, g = small ? p : q
  const ahead = planes[g]! * planes[m + 4]! + planes[g + 1]! * planes[m + 5]! + planes[g + 2]! * planes[m + 6]! - planes[g + 3]!
  if (ahead > REACH || ahead < -REACH) return 0
  const o = t * BOX, e = s * BOX, w = shared(o, e), h = shared(o + 1, e + 1), d = shared(o + 2, e + 2)
  if (w < -REACH || h < -REACH || d < -REACH || (w > SEEN ? 1 : 0) + (h > SEEN ? 1 : 0) + (d > SEEN ? 1 : 0) < 2) return 0
  if (planes[p]! * planes[q]! + planes[p + 1]! * planes[q + 1]! + planes[p + 2]! * planes[q + 2]! < 0.9999) return 0
  const first = ahead > -SAME === small ? 1 : -1
  if (ahead > TOUCH || ahead < -TOUCH) return 2 * first
  const a = index[spans[t * 2]! * 3]! * 4, b = index[spans[s * 2]! * 3]! * 4
  return face[a + 3] === face[b + 3] && paint[a] === paint[b] && paint[a + 1] === paint[b + 1] && paint[a + 2] === paint[b + 2] && paint[a + 3] === paint[b + 3] ? 0 : first
}

/** Holds a piece against those that look its way and are behind the same cells of its flattest side, and leaves it there for the next. */
function hold(stone: Stone, t: number, size: number, pairs: number[]): void {
  const o = t * BOX, a = stone.index[spans[t * 2]! * 3]! * 4, fx = stone.face[a]!, fy = stone.face[a + 1]!, fz = stone.face[a + 2]!
  const nx = Math.abs(fx), ny = Math.abs(fy), nz = Math.abs(fz), way = (fx * 73 + fy * 179 + fz * 283) | 0, i = ny >= nx && ny >= nz ? 0 : 1, j = i === 1 && nx < nz ? 0 : 2
  const u1 = Math.floor(boxes[o + 3 + i]! / CELL), v0 = Math.floor(boxes[o + j]! / CELL), v1 = Math.floor(boxes[o + 3 + j]! / CELL)
  for (let u = Math.floor(boxes[o + i]! / CELL); u <= u1; u += 1) for (let v = v0; v <= v1; v += 1) {
    const key = (Math.imul(u, 73856093) ^ Math.imul(v, 19349663) ^ Math.imul(way, 83492791)) >>> 8 & (size - 1)
    for (let link = heads[key]!; link >= 0; link = links[link + 1]!) {
      const s = links[link]!, over = against(stone, t, s)
      if (over === 0) continue
      const mine = sheetOf(t), other = sheetOf(s), more = over === 1 || over === -1 ? 1 : 0
      if (mine !== other) pairs.push(over > 0 ? mine : other, over > 0 ? other : mine, more)
    }
    if (used + 2 > links.length) { const short = links; links = new Int32Array(Math.max(short.length * 2, 8192)); links.set(short) }
    links[used] = t
    links[used + 1] = heads[key]!
    heads[key] = used
    used += 2
  }
}

/**
 * A pane laid a finger before another, a band painted on a wall: from afar both are at the same depth, and which one is seen
 * changes with every picture, whole windows at a time. Here each is told how many it lies over, for the shader to draw it that
 * much nearer, and with it whatever is before it, or a wall that comes over another would hide its windows. Of two at the very same place the smaller goes on top, as a window on its wall; and of two alike, the one laid
 * last. Answers how many lie over another.
 */
export function layered(stone: Stone): number {
  const { position, face, index } = stone, many = index.length / 3, corners = position.length / 3
  count = used = 0
  if (firsts.length < corners) firsts = new Int32Array(corners * 2)
  firsts.fill(-1, 0, corners)
  for (let t = 0, end = 0; t < many; t = end) {
    end = fan(index, t, many)
    if (take(stone, t, end)) count += 1
  }
  /** One, the other it has to be as near as, and how many more. */
  const pairs: number[] = []
  let size = 256
  while (size < count * 2) size *= 2
  if (heads.length < size) heads = new Int32Array(size)
  heads.fill(-1, 0, size)
  for (let t = 0; t < count; t += 1) hold(stone, t, size, pairs)
  const over = new Uint8Array(count)
  for (let more = true; more;) {
    more = false
    for (let i = 0; i < pairs.length; i += 3) {
      const up = Math.min(MOST, over[pairs[i + 1]!]! + pairs[i + 2]!)
      if (up > over[pairs[i]!]!) { over[pairs[i]!] = up; more = true }
    }
  }
  let all = 0
  for (let t = 0; t < count; t += 1) {
    const up = over[sheetOf(t)]!
    if (!up) continue
    all += 1
    for (let i = spans[t * 2]! * 3; i < spans[t * 2 + 1]! * 3; i += 1) { const w = index[i]! * 4 + 3; if (face[w]! < up * LAYER) face[w] = up * LAYER + (face[w]! % LAYER) }
  }
  return all
}
