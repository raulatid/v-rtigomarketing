import { describe, expect, it } from 'vitest'
import { MONUMENT_VERTEX } from './glsl'

/** How deep the buffer says something is, from 0 to 1, with the picture beginning at `near`. */
const deep = (metres: number, near: number): number => (4200 / (4200 - near)) * (1 - near / metres)
const gives = Number(/\* ([\d.e-]+) \* gl_Position\.w/.exec(MONUMENT_VERTEX)?.[1]) / 2

describe('stone that looks away', () => {
  it('gives way by more than two ways of reaching the same depth can differ', () => {
    // Three roundings each, of a number close to one.
    expect(gives).toBeGreaterThan(6 * 2 ** -24)
  })
  it('stays behind its own face, and in front of what is a hand behind it', () => {
    for (const metres of [100, 250, 400]) expect(deep(metres + 0.15, 2) - deep(metres, 2), `${metres} m`).toBeGreaterThan(gives)
    // Inside a building the picture begins closer, and there it is less than a millimetre.
    expect(deep(8.001, 0.3) - deep(8, 0.3)).toBeGreaterThan(gives)
  })
})
