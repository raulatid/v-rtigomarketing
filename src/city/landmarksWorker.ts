/**
 * Carves the landmarks away from the page, while the rest of the city is still on its way: only their plans are needed,
 * and those are the small file. It asks for that file itself, so it waits for nobody.
 *
 * Twice: first, all at once, what is told of them from across the city, which is what it opens on; and when it is asked for
 * the rest, one by one with their detail, `null` after the last.
 */
import { type CityIndex, confess, gunzip, packed } from './format'
import { carveLandmarks, type Landmark } from './landmarks'

/** `base` to begin with; and then `modest`, for whoever has little room for detail. */
export type Order = { base: string } | { modest: boolean }
/** The ones that open, and the tower that everything goes round: seen from close by whatever the screen. */
const VISITED = new Set(['romea', 'toros', 'fuertes', 'catedral'])

const post = (message: Landmark[] | Landmark | null, landmarks: readonly Landmark[]): void => (self as unknown as Worker).postMessage(message, landmarks.flatMap(
  ({ stone: { position, face, paint, wash }, cut: [solid, holed] }) => [position, face, paint, wash, solid.index, holed.index].map((a) => a.buffer as ArrayBuffer),
))
/** The triangles go in two parts, and there is no need to send them again all together. */
const NONE = new Uint32Array(0)
const light = (landmark: Landmark): Landmark => ({ ...landmark, stone: { ...landmark.stone, index: NONE } })

confess()
let index: Promise<CityIndex> | null = null
self.onmessage = async ({ data }: MessageEvent<Order>) => {
  if ('base' in data) {
    index = gunzip(packed(data.base, 'json')).then((json) => JSON.parse(new TextDecoder().decode(json)) as CityIndex)
    const landmarks = carveLandmarks(await index, () => 0).map(light)
    post(landmarks, landmarks)
    return
  }
  carveLandmarks(await index!, (name) => (!data.modest || VISITED.has(name) ? 2 : 1), (landmark) => post(light(landmark), [landmark]))
  post(null, [])
}
