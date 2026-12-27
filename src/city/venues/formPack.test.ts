import type * as THREE from 'three'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { FormPack, formPictures, layDown } from './formPack'

/** The same that `scripts/murcia-forms/pack.py` does, for one triangle and one more point. */
function packed(): ArrayBuffer {
  const bytes: number[] = [], column = (values: number[], wide: 1 | 2): number => {
    const from = bytes.length, full = wide === 1 ? 0xff : 0xffff, steps = values.map((v, i) => (v - (i ? values[i - 1]! : 0)) & full)
    for (let b = 0; b < wide; b += 1) bytes.push(...steps.map((s) => (s >> (8 * b)) & 0xff))
    return from
  }
  const place = column([0, 65535, 0, 32768], 2)
  column([0, 0, 65535, 40000], 2)
  column([7, 7, 7, 7], 2)
  const normal = column([128, 255, 128, 0], 1)
  column([255, 128, 0, 128], 1)
  const lit = column([0, 64, 255, 3], 1)
  column([9, 9, 9, 200], 1)
  // Two triangles, 0 1 2 and 2 1 3: how far each corner is behind the newest.
  const back = [0, 0, 0, 1, 2, 0], index = bytes.length
  bytes.push(...back.map((b) => b & 0xff), ...back.map((b) => b >> 8))
  const head = new TextEncoder().encode(JSON.stringify({ pieces: [{ name: 'one', points: 4, corners: 6, index, columns: [{ name: 'position', parts: 3, wide: 2, low: [-1, 0, 2], span: [2, 10, 0], from: place }, { name: 'normal', parts: 2, wide: 1, from: normal }, { name: 'lit', parts: 2, wide: 1, raw: true, from: lit }] }] }))
  const out = new Uint8Array(4 + head.length + bytes.length)
  new DataView(out.buffer).setUint32(0, head.length, true)
  out.set(head, 4)
  out.set(bytes, 4 + head.length)
  return out.buffer
}

describe('what comes made', () => {
  it('is what was packed', () => {
    const work = new FormPack(packed()).geometry('one')
    let step = work.next()
    while (!step.done) step = work.next()
    const geometry = step.value, at = geometry.getAttribute('position'), n = geometry.getAttribute('normal')
    expect([...geometry.index!.array]).toEqual([0, 1, 2, 2, 1, 3])
    expect([at.getX(0), at.getY(0), at.getZ(0)]).toEqual([-1, 0, 2])
    expect(at.getX(1)).toBeCloseTo(1)
    expect(at.getY(2)).toBeCloseTo(10)
    expect(at.getX(3)).toBeCloseTo(0, 3)
    for (let i = 0; i < 4; i += 1) expect(Math.hypot(n.getX(i), n.getY(i), n.getZ(i))).toBeCloseTo(1, 3)
    expect(n.getY(0)).toBeGreaterThan(0.99)
    expect(n.getX(1)).toBeGreaterThan(0.99)
    expect(n.getY(2)).toBeLessThan(-0.99)
  })
  it('hands over as they are the numbers that stand for nothing it knows of', () => {
    const work = new FormPack(packed()).geometry('one')
    let step = work.next()
    while (!step.done) step = work.next()
    const lit = step.value.getAttribute('lit')
    expect([...lit.array]).toEqual([0, 9, 64, 9, 255, 9, 3, 200])
    expect(lit.getX(2)).toBe(1)
  })
  it('says what is missing', () => { expect(() => new FormPack(packed()).geometry('two').next()).toThrow(/two/) })
})

describe('the pictures that go on it', () => {
  const image = (width: number, height: number) => ({ width, height, close: vi.fn() })
  /** A page and another thread: what comes of asking either for a picture. */
  const pages = (aside: 'opens' | 'fails' | 'breaks' | 'is silent' | 'is not there') => {
    const told = { here: [] as unknown[], ended: 0, there: [] as ReturnType<typeof image>[] }
    vi.stubGlobal('fetch', async (url: string) => ({ ok: true, blob: async () => url }))
    vi.stubGlobal('createImageBitmap', async (blob: unknown) => { told.here.push(blob); return image(512, 256) })
    vi.stubGlobal('Worker', class {
      onmessage?: (event: { data: unknown }) => void
      onerror?: () => void
      constructor() { if (aside === 'is not there') throw new Error('no such thing') }
      postMessage() {
        if (aside === 'is silent') return
        const strips = [image(512, 128), image(512, 100)]
        if (aside === 'opens') told.there.push(...strips)
        setTimeout(() => { if (aside === 'breaks') this.onerror?.(); else this.onmessage?.({ data: aside === 'opens' ? strips : null }) }, 1)
      }
      terminate() { told.ended += 1 }
    })
    return told
  }
  /** A card that says what comes to it: where each strip is laid, and whether the smaller ones are made with it. */
  const card = () => {
    const log: unknown[] = [], renderer = {
      initTexture: ({ image }: THREE.DataTexture) => log.push(['room', image.width, image.height]),
      copyTextureToTexture: (_from: unknown, to: THREE.Texture, _part: null, at: THREE.Vector2) => log.push([at.y, to.generateMipmaps]),
    } as unknown as THREE.WebGLRenderer
    return { log, host: { renderer, rest: async () => {}, covered: async () => { log.push('covered') } } }
  }
  afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers() })

  it('are opened on another thread, and go to the card strip by strip, each let go as soon as it is there', async () => {
    const told = pages('opens'), prints = await formPictures(['form', 'light']), { log, host } = card()
    expect([told.here, told.ended, told.there.length]).toEqual([[], 1, 4])
    await layDown(prints.slice(0, 1), host)
    expect(log).toEqual([['room', 512, 228], [0, false], 'covered', [128, true]])
    expect(told.there.map(({ close }) => close.mock.calls.length > 0)).toEqual([true, true, false, false])
    // Nobody came for it.
    prints[1]!.texture.dispose()
    expect(told.there.every(({ close }) => close.mock.calls.length > 0)).toBe(true)
  })

  it.each(['fails', 'breaks', 'is silent', 'is not there'] as const)('are opened here in one piece, as ever, when the other thread %s', async (aside) => {
    vi.useFakeTimers()
    const told = pages(aside), asked = formPictures(['form', 'light'])
    await vi.advanceTimersByTimeAsync(4000)
    const prints = await asked, { log, host } = card()
    expect(told.here).toEqual(['form', 'light'])
    await layDown(prints.slice(0, 1), host)
    expect(log).toEqual([['room', 512, 256], 'covered', [0, true]])
  })
})
