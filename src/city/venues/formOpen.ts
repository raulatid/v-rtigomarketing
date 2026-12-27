/** Opens a picture with its points as they are, no colour put to them: for the page and for `formWorker.ts`. */
const AS_THEY_ARE: ImageBitmapOptions = { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }
export const openPicture = async (blob: Blob): Promise<ImageBitmap> => createImageBitmap(blob, AS_THEY_ARE)

/** Points down of each strip: seven milliseconds of handing it over, with the largest there is. Cutting each takes as long as going over the whole of it, so there are few. */
const HIGH = 256
/** The same, from top to bottom in strips. */
export async function openStrips(blob: Blob): Promise<ImageBitmap[]> {
  const whole = await openPicture(blob), strips: ImageBitmap[] = []
  for (let y = 0; y < whole.height; y += HIGH) strips.push(await createImageBitmap(whole, 0, y, whole.width, Math.min(HIGH, whole.height - y), AS_THEY_ARE))
  whole.close()
  return strips
}
