/**
 * Carves the landmarks away from the page, while the rest of the city is still on its way: only their plans are needed,
 * and those are the small file. It asks for that file itself, so it waits for nobody.
 *
 * Three times: first, all at once, what is told of them from across the city, which is what it opens on, and all the stone of the
 * river; right after, without being asked, those that one goes into, with all they have, so that whoever goes straight in finds
 * them finished; and when it is asked for the rest, one by one with their detail, `null` after the last.
 */
import { type CityIndex, confess, gunzip, packed } from './format'
import { carveLandmarks, type Landmark } from './landmarks'
import type { Afar } from './landmarks/joined'
import { opening } from './landmarks/opening'
import { carveRiver, type River } from './landmarks/river'

/** `base` to begin with, `small` for a telephone; and then `modest`, for whoever has little room for detail. */
export type Order = { base: string; small: boolean } | { modest: boolean }
/** The ones that open, and the tower that everything goes round: seen from close by whatever the screen. */
const VISITED = new Set(['romea', 'toros', 'fuertes', 'catedral'])

/** What the city opens on (`opening`), and the stone of its river. */
export interface Seen { landmarks: Landmark[]; afar: Afar | null; river: River }
type Carved = Pick<Landmark, 'stone' | 'cut'>
const post = (message: Seen | Landmark | null, carved: readonly Carved[]): void => (self as unknown as Worker).postMessage(message, carved.flatMap(
  ({ stone: { position, face, paint, wash }, cut: [solid, holed] }) => [position, face, paint, wash, solid.index, holed.index].map((a) => a.buffer as ArrayBuffer),
))
/** The triangles go in two parts, and there is no need to send them again all together. */
const NONE = new Uint32Array(0)
const light = <T extends Carved>(carved: T): T => ({ ...carved, stone: { ...carved.stone, index: NONE } })
const one = (landmark: Landmark): void => post(light(landmark), [landmark])

confess()
let index: Promise<CityIndex> | null = null
self.onmessage = async ({ data }: MessageEvent<Order>) => {
  if ('base' in data) {
    index = gunzip(packed(data.base, 'json')).then((json) => JSON.parse(new TextDecoder().decode(json)) as CityIndex)
    const { landmarks: all, afar } = opening(await index, data.small), landmarks = all.map(light), carved = carveRiver(await index), stones = carved.stones.map(light)
    post({ landmarks, afar, river: { ...carved, stones } }, [...landmarks, ...(afar ? [afar] : []), ...stones])
    carveLandmarks(await index, (name) => (VISITED.has(name) ? 2 : null), one)
    return
  }
  carveLandmarks(await index!, (name) => (VISITED.has(name) ? null : data.modest ? 1 : 2), one)
  post(null, [])
}
