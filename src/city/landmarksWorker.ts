/**
 * Carves the landmarks away from the page, while the rest of the city is still on its way: only their plans are needed,
 * and those are the small file. It asks for that file itself, so it waits for nobody.
 */
import { type CityIndex, confess, gunzip, packed } from './format'
import { carveLandmarks, type Landmark } from './landmarks'

confess()
self.onmessage = async (event: MessageEvent<string>) => {
  const index = JSON.parse(new TextDecoder().decode(await gunzip(packed(event.data, 'json')))) as CityIndex
  const landmarks: Landmark[] = carveLandmarks(index)
  ;(self as unknown as Worker).postMessage(landmarks, landmarks.flatMap(({ stone: { position, face, paint, wash, index: order } }) => [position, face, paint, wash, order].map((a) => a.buffer as ArrayBuffer)))
}
