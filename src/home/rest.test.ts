import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { REST, watchRest } from './rest'

const stage = (hidden = false) => {
  const heard = new Set<() => void>()
  const page = { hidden, addEventListener: (_: string, hear: () => void) => { heard.add(hear) }, removeEventListener: (_: string, hear: () => void) => { heard.delete(hear) } }
  const rest = vi.fn(), stop = watchRest(page as unknown as Document, rest)
  return { rest, stop, heard, show: (shown: boolean) => { page.hidden = !shown; for (const hear of [...heard]) hear() } }
}
beforeEach(() => { vi.useFakeTimers() })
afterEach(() => { vi.useRealTimers() })

describe('giving the city back while nobody looks', () => {
  it('happens once, and only after a good while', () => {
    const { rest, show, heard } = stage()
    vi.advanceTimersByTime(REST * 3)
    expect(rest).not.toHaveBeenCalled()
    show(false)
    vi.advanceTimersByTime(REST - 1)
    expect(rest).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1)
    expect(rest).toHaveBeenCalledTimes(1)
    expect(heard.size).toBe(0)
  })
  it('starts again from nothing each time that somebody looks', () => {
    const { rest, show } = stage()
    for (let k = 0; k < 4; k += 1) { show(false); vi.advanceTimersByTime(REST - 1); show(true); vi.advanceTimersByTime(1000) }
    expect(rest).not.toHaveBeenCalled()
  })
  it('counts for a page that was opened behind another, and not for one that is gone', () => {
    const behind = stage(true)
    vi.advanceTimersByTime(REST)
    expect(behind.rest).toHaveBeenCalledTimes(1)
    const gone = stage(true)
    gone.stop()
    vi.advanceTimersByTime(REST)
    expect(gone.rest).not.toHaveBeenCalled()
  })
})
