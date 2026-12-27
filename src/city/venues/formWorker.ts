/** Opens the pictures of `formPack.ts` away from the page. Nothing comes back if it could not: the page does it by itself. */
import { openStrips } from './formOpen'

const answer = (strips: ImageBitmap[] | null): void => (self as unknown as Worker).postMessage(strips, strips ?? [])
self.onmessage = ({ data }: MessageEvent<Blob>) => { openStrips(data).then(answer).catch(() => answer(null)) }
