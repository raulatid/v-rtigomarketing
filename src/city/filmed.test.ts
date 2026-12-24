import { statSync } from 'node:fs'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createFilmed, FILMS, FOLDER, PICTURES } from './filmed'

const bytes = (file: string): number => statSync(`public${FOLDER}${file}`).size

describe('the people who were filmed beforehand', () => {
  it('asks for each file with the stamp of the one there is', () => {
    for (const [name, size] of Object.entries(PICTURES)) expect([name, bytes(`${name}.webp`)]).toEqual([name, size])
    for (const [name, size] of Object.entries(FILMS)) expect([name, bytes(`${name}.mp4`)]).toEqual([name, size])
  })
  it('brings down half a megabyte for each scene at the most, and half of that on a telephone', () => {
    expect(PICTURES.terrace + FILMS.terrace).toBeLessThan(500_000)
    expect(PICTURES['terrace-small'] + FILMS['terrace-small']).toBeLessThan(250_000)
  })
  describe('and the film', () => {
    afterEach(() => vi.unstubAllGlobals())
    /** A picture that comes at once, and a film that does whatever it is told. */
    const near = async (still: boolean, plays: boolean) => {
      const video = { paused: true, readyState: 0, currentTime: 0, src: '', muted: false, playsInline: false, tags: [] as string[], setAttribute: (name: string) => { video.tags.push(name) }, pause: vi.fn(() => { video.paused = true }), play: vi.fn(async () => { if (!plays) throw new Error('NotAllowedError'); video.paused = false; video.readyState = 4 }) }
      const make = vi.fn(() => video)
      vi.stubGlobal('Image', class { src = ''; decode = async () => {} })
      vi.stubGlobal('document', { createElement: make })
      const one = createFilmed('terrace', { still, small: false, live: 10 }), step = async (far: number, times: number) => { for (let k = 0; k < times; k += 1) { one.step(far, 0.1); await Promise.resolve() } }
      await step(100, 20)
      return { one, video, make, step }
    }
    it('starts from nearby, silent and in its place, and stops when nobody looks', async () => {
      const { one, video, step } = await near(false, true)
      expect([one.ready, video.muted, video.playsInline, video.tags]).toEqual([true, true, true, ['muted', 'playsinline']])
      expect(video.play).not.toHaveBeenCalled()
      await step(5, 10)
      expect(one.uniforms.uShare.value).toBe(0)
      // Its first picture is on the card.
      one.uniforms.uFilm.value.needsUpdate = true
      await step(5, 10)
      expect(one.uniforms.uShare.value).toBe(1)
      await step(50, 10)
      expect([one.uniforms.uShare.value, video.paused]).toEqual([0, true])
    })
    it('leaves the picture if the browser does not let it play', async () => {
      const { one, step } = await near(false, false)
      await step(5, 20)
      expect([one.ready, one.uniforms.uShare.value, one.time]).toEqual([true, 0, 0])
    })
    it('is never asked for by whoever wants no motion', async () => {
      const { one, make, step } = await near(true, true)
      await step(5, 20)
      expect(make).not.toHaveBeenCalled()
      expect(one.ready).toBe(true)
    })
  })
  it('asks for nothing from afar', () => {
    const asked = vi.fn()
    vi.stubGlobal('Image', class { decode = () => new Promise(() => {}); set src(url: string) { asked(url) } })
    const one = createFilmed('terrace', { still: false, small: false, live: 10 })
    one.step(900, 0.016)
    expect(asked).not.toHaveBeenCalled()
    one.step(100, 0.016)
    one.step(90, 0.016)
    expect(asked).toHaveBeenCalledTimes(1)
    expect(one.ready).toBe(false)
    vi.unstubAllGlobals()
  })
})
