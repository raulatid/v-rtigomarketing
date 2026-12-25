import { describe, expect, it } from 'vitest'
import { whileUp } from './shaders'

describe('waiting for a city that may go', () => {
  it('waits as always while it is up, and never comes back once it is gone', async () => {
    let over = false, turns = 0
    const wait = whileUp(() => Promise.resolve(), () => over)
    void (async () => { for (;;) { await wait(); turns += 1; if (turns === 3) over = true } })()
    await new Promise((done) => setTimeout(done, 20))
    expect(turns).toBe(3)
  })
})
