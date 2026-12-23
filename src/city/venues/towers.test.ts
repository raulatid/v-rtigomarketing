import { describe, expect, it } from 'vitest'
import { BULB_VERTEX, MONUMENT_FRAGMENT } from '../glsl'
import { fronts, GLASS_TOP } from '../landmarks/twinTowers'
import { BODY_CHANGES, GLARE_CHANGES } from './towersBody'
import { Strip } from './towersGlass'
import { panesOf, ROW, shorten, weave } from './towersPage'
import { bandOf, frameFor, headOf, sideOf } from './towersRide'

const strips = fronts().map((front) => new Strip(front)) as [Strip, Strip]

describe('the towers with their lights in hand', () => {
  // They are the city's own shader with a few words changed: if the city changes them first, this is what tells.
  it.each([['stone', MONUMENT_FRAGMENT, BODY_CHANGES], ['glare', BULB_VERTEX, GLARE_CHANGES]] as const)('finds in the %s every word it changes, once', (_, source, changes) => {
    for (const [from] of changes) expect(source.split(from).length - 1, from).toBe(1)
  })
})

describe('a front', () => {
  it('is whole panes wide and reads left to right from outside', () => {
    expect(strips.map(({ wide }) => panesOf(wide))).toEqual([18, 16])
    for (const [k, strip] of strips.entries()) {
      const { out } = fronts()[k]!, a = strip.at(0), b = strip.at(1), { nx, nz } = strip.at(0.5)
      expect(nx * out[0] + nz * out[1]).toBeGreaterThan(0.95)
      // Right, for whoever faces the glass.
      expect((b.x - a.x) * nz - (b.z - a.z) * nx).toBeGreaterThan(18)
    }
  })
})

describe('the ride', () => {
  const screens = [[278, 817], [320, 568], [740, 360], [1280, 800], [1920, 1080], [390, 844], [768, 1024], [844, 390], [2560, 1080]] as const
  it.each(screens)('at %d by %d keeps every article on whole panes of the glass', (width, height) => {
    for (const count of [1, 2, 3, 6, 25, 80]) {
      const frame = frameFor(width, height, count, strips[0].wide)
      for (let i = 0; i < count; i += 1) {
        const [foot, head] = bandOf(frame, i, i)
        expect(head / ROW).toBeCloseTo(headOf(frame, i), 6)
        expect(Number.isInteger(headOf(frame, i))).toBe(true)
        expect(head).toBeLessThan(GLASS_TOP)
        expect(foot).toBeGreaterThan(12)
        if (i) expect(headOf(frame, i)).toBeLessThanOrEqual(headOf(frame, i - 1))
      }
    }
  })
  it.each(screens)('at %d by %d never lays an article over the next one of its tower', (width, height) => {
    const frame = frameFor(width, height, 25, strips[0].wide)
    for (const s of [0, 0.5, 7.3, 24]) for (let j = 0; j + 2 < 25; j += 1) expect(bandOf(frame, s, j)[0]).toBeGreaterThan(bandOf(frame, s, j + 2)[1])
  })
  it('goes from tower to tower', () => {
    expect([0, 1, 2, 3].map((s) => Math.round(sideOf(s)))).toEqual([0, 1, 0, 1])
  })
})

describe('an excerpt on a low screen', () => {
  const lines = ['Recoger datos es barato y', 'mirarlos no. La diferencia', 'casi nunca se ve.'], fits = (text: string): boolean => text.length <= 24
  it('stays whole when it fits', () => expect(shorten(lines, 3, fits)).toEqual(lines))
  it('ends in a whole word and dots when it does not', () => {
    expect(shorten(lines, 2, fits)).toEqual([lines[0], 'mirarlos no. La…'])
    expect(shorten(lines, 0, fits)).toEqual([])
  })
})

describe('an article without a picture', () => {
  it('has a window for every letter of its title, and dark ones between the words', () => {
    for (const title of ['Una analítica sobre la que nadie actúa es un coste', 'SEO', 'Velocidad y poco más']) {
      const windows = weave(title, 7, 18), words = title.split(' ')
      expect(windows).toHaveLength(7 * 18)
      expect(windows.slice(0, words[0]!.length).every(Boolean)).toBe(true)
      expect(windows[words[0]!.length]).toBeNull()
    }
  })
})
