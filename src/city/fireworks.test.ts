import { describe, expect, it } from 'vitest'
import { fit, type Picture } from './fireworks'
import { type Burst, compose, dots, gleam, LETS_GO, MOST, Sparks, type Stage, STAR, typeset } from './fireworksShow'

const RAD = Math.PI / 180
/** As the city opens: a desk, a phone held upright and one on its side. */
const DESK: Picture = { across: 0.679, up: 0.4245, pitch: -14.3 * RAD, header: 92 / 900 }
const PHONE: Picture = { across: 0.2775, up: 0.6009, pitch: -15.8 * RAD, header: 72 / 812 }
const LYING: Picture = { across: 0.919, up: 0.4245, pitch: -14.3 * RAD, header: 72 / 375 }

const stage = (more: Partial<Stage> = {}): Stage => ({ x: 300, y: 300, z: -400, right: [0.8, 0.6], letter: 100, lines: 1, room: 600, low: 190, high: 360, few: false, ...more })
const show = (more?: Partial<Stage>): { sparks: Sparks; bursts: Burst[] } => { const sparks = new Sparks(); return { bursts: compose(stage(more), sparks), sparks } }
/** Each star of the letters where it hangs, along the line and up, from the middle of the block. */
const written = ({ parts: [born, way, , how, then], count }: Sparks): [number, number][] => Array.from({ length: count }, (_, i) => i * 4)
  .filter((i) => then![i + 2] === STAR && how![i]! > 4)
  .map((i) => [(born![i]! + way![i]! - 300) * 0.8 + (born![i + 2]! + way![i + 2]! + 400) * 0.6, born![i + 1]! + way![i + 1]! - 300])

describe('the fireworks of the new year', () => {
  it('writes FELIZ 2027, nine letters that fill their block and no more', () => {
    for (const lines of [1, 2] as const) {
      const { letters, wide, high } = typeset(lines), all = letters.flatMap(({ strokes }) => strokes.flat())
      expect(letters).toHaveLength(9)
      expect(Math.max(...all.map(([x]) => Math.abs(x)))).toBeCloseTo(wide / 2, 1)
      expect(Math.max(...all.map(([, y]) => Math.abs(y)))).toBeCloseTo(high / 2, 1)
      const left = letters.map(({ x }) => x)
      // Each to the right of the one before, in its line.
      for (let i = 1; i < 9; i += 1) if (i !== 5 || lines === 1) expect(left[i]!).toBeGreaterThan(left[i - 1]!)
    }
  })

  it('puts a star every so often along each stroke, and does not close a ring twice', () => {
    expect(dots([[0, 0], [0, 1]], 0.25)).toHaveLength(5)
    const ring = dots([[0, 0], [1, 0], [1, 1], [0, 1], [0, 0]], 0.5)
    expect(ring).toHaveLength(8)
    expect(new Set(ring.map(String)).size).toBe(8)
  })

  it('has the stars of the letters where the letters are', () => {
    for (const lines of [1, 2] as const) {
      const { wide, high } = typeset(lines), at = written(show({ lines }).sparks)
      expect(at.length).toBeGreaterThan(500)
      for (const [x, y] of at) {
        expect(Math.abs(x)).toBeLessThan((wide / 2) * 100 + 6)
        expect(Math.abs(y)).toBeLessThan((high / 2) * 100 + 4)
      }
    }
  })

  it('goes up before it bursts, and has an end', () => {
    for (const few of [false, true]) {
      const { sparks, bursts } = show({ few }), values = sparks.parts.flatMap((one) => [...one.subarray(0, sparks.count * 4)])
      expect(sparks.count).toBeLessThan(few ? 2800 : MOST)
      expect(values.every(Number.isFinite)).toBe(true)
      expect(Math.min(...bursts.map(({ time }) => time))).toBeGreaterThan(1.5)
      expect(sparks.ends).toBeGreaterThan(LETS_GO)
      expect(sparks.ends).toBeLessThan(18)
    }
  })

  it('can be read for five seconds', () => {
    const { bursts } = show()
    expect(LETS_GO - bursts.slice(0, 9).reduce((last, { time }) => Math.max(last, time), 0)).toBeGreaterThan(4.5)
  })

  it('never makes the city go on and off', () => {
    const { bursts } = show(), light: number[] = []
    for (let t = 0; t < 18; t += 1 / 60) { const [r, g, b] = gleam(bursts, t, [0, 0, 0]); light.push(0.3 * r + 0.6 * g + 0.1 * b) }
    expect(Math.max(...light)).toBeLessThan(1.4)
    expect(light[light.length - 1]).toBeLessThan(0.02)
    // A flash is a rise and a fall of a tenth of the most there is: never three of them in a second.
    const turns: number[] = []
    let low = light[0]!, high = light[0]!, rising = true
    light.forEach((now, i) => {
      if (rising) { high = Math.max(high, now); if (now < high - 0.1) { rising = false; low = now; turns.push(i / 60) } } else { low = Math.min(low, now); if (now > low + 0.1) { rising = true; high = now } }
    })
    for (const from of turns) expect(turns.filter((t) => t >= from && t < from + 1).length).toBeLessThan(3)
  })
})

describe('where it goes in the picture', () => {
  const top = ({ up, header }: Picture): number => Math.atan((1 - 2 * header) * up)
  it('is under the header and over the signs when the eye may be lifted', () => {
    for (const picture of [DESK, PHONE, LYING]) {
      const { letter, lines, middle, lift } = fit(picture, true)!, half = (typeset(lines).high * letter) / 2
      expect(lift).toBeGreaterThan(0.1)
      expect(lift).toBeLessThan(0.23)
      expect(Math.atan(middle + half)).toBeLessThanOrEqual(top(picture) + picture.pitch + lift + 1e-6)
      expect(middle - half).toBeGreaterThan(0.06)
      expect((typeset(lines).wide * letter) / 2).toBeLessThan(picture.across * 0.85)
    }
  })
  it('takes two lines on an upright screen, and one on the others', () => {
    expect(fit(PHONE, true)!.lines).toBe(2)
    expect(fit(DESK, true)!.lines).toBe(1)
    expect(fit(LYING, true)!.lines).toBe(1)
  })
  it('lets the eye be while somebody has the city in hand: it waits for them to look up, or to let go', () => {
    expect(fit(DESK, false)).toBeNull()
    expect(fit(PHONE, false)).toBeNull()
    const up = fit({ ...DESK, pitch: 0 }, false)!
    expect(up.lift).toBe(0)
    expect(up.letter).toBeCloseTo(fit(DESK, true)!.letter, 3)
  })
  it('never comes down to the signs, however little sky there is', () => {
    for (let pitch = -0.4; pitch < 0.3; pitch += 0.02) for (const picture of [DESK, PHONE, LYING]) {
      const place = fit({ ...picture, pitch }, false)
      if (place) expect(place.middle - (typeset(place.lines).high * place.letter) / 2).toBeGreaterThan(0.1)
    }
  })
  it('does not go up for whoever is looking at the ground', () => {
    expect(fit({ ...DESK, pitch: -0.9 }, false)).toBeNull()
  })
})
