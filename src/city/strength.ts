/**
 * How much city this device can move, asked before any of it is built. Whoever opens it on a laptop without a graphics
 * card of its own gets the one the telephones have: the same places, with less in what nobody stops to look at.
 */
export type Strength = 'full' | 'light' | 'none'

/** The processor pretending to be a card: a picture every second or two. */
const PRETENDED = /swiftshader|llvmpipe|softpipe|software|basic render/i
/** Cards of their own, and Apple's, which goes with a good memory. The names of the rest are endless, and all of them are inside a processor. */
const STRONG = /apple|nvidia|geforce|quadro|rtx|radeon\s*(\(tm\)\s*)?(rx|pro)|\barc\b/i
/** Of those, the ones that have been around too long. */
const TIRED = /geforce\s*(gt\b|mx)|geforce\s*(gtx\s*)?(\d{3}m|[2-8]\d{2})\b|quadro\s*[km]\d|\bnvs\b/i

export function strengthOf(card: string, { phone, memory = 8, cores = 8 }: { phone: boolean; memory?: number | undefined; cores?: number | undefined }): Strength {
  if (PRETENDED.test(card)) return 'none'
  if (phone || memory < 8 || cores < 6) return 'light'
  return STRONG.test(card) && !TIRED.test(card) ? 'full' : 'light'
}

/** The name of the card, or nothing if the browser keeps it to itself. */
export function cardOf(gl: WebGLRenderingContext | WebGL2RenderingContext): string {
  // Firefox says it here, and complains of whoever asks for the other.
  const plain = String(gl.getParameter(gl.RENDERER) ?? '')
  if (plain && !/^webkit webgl$/i.test(plain)) return plain
  const told = gl.getExtension('WEBGL_debug_renderer_info')
  return told ? String(gl.getParameter(told.UNMASKED_RENDERER_WEBGL) ?? '') : ''
}
