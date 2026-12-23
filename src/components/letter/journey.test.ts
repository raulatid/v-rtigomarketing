// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { startJourney } from './journey'

// The one promise of the spectacle: nothing in it says "sent" before the server
// does. The drawing itself is looked at, not tested.

const SHEET = `<div class="letter-sheet"><span class="letter-paper"></span><form>
  <label for="a-name">Me llamo</label><input id="a-name" name="name" class="letter-input" value="Ana Pérez">
</form></div>`

let root: HTMLElement
const say = vi.fn()

beforeEach(() => {
  say.mockClear()
  // jsdom has no animations: every passage ends as soon as it starts.
  Element.prototype.animate = vi.fn(() => ({ finished: Promise.resolve(), cancel: () => {} })) as unknown as typeof Element.prototype.animate
  document.body.innerHTML = `<section>${SHEET}</section>`
  root = document.querySelector('section')!
})

afterEach(() => { delete (Element.prototype as Partial<Element>).animate })

const settle = () => new Promise((resolve) => setTimeout(resolve, 0))
const start = () => startJourney(root, root.querySelector<HTMLElement>('.letter-sheet')!, say)
const stage = () => root.querySelector('.letter-stage')

it('holds the seal over the wax until the server has answered', async () => {
  const journey = start()
  await settle()
  expect(say).toHaveBeenLastCalledWith('away')
  expect(stage()?.classList.contains('letter-stage--waiting')).toBe(true)
  expect(stage()?.classList.contains('letter-stage--sent')).toBe(false)
  journey.seal()
  await settle()
  expect(stage()).toBeNull()
  expect(say).toHaveBeenLastCalledWith('here')
})

it('gives the letter back when it could not be sent, with its folds', async () => {
  const journey = start()
  journey.reopen()
  await settle()
  expect(stage()).toBeNull()
  expect(say).toHaveBeenLastCalledWith('here')
  expect(root.dataset.creased).toBe('')
  expect(root.querySelector('input')!.value).toBe('Ana Pérez')
})

it('draws what was written, and repeats no id or name of the page', () => {
  start()
  expect(stage()?.querySelector('.letter-input')?.textContent).toBe('Ana Pérez')
  expect(stage()?.querySelectorAll('input, [id], [name], [for]')).toHaveLength(0)
  expect(stage()?.getAttribute('aria-hidden')).toBe('true')
})

it('leaves nothing behind when the panel closes on its way', async () => {
  const journey = start()
  journey.stop()
  await settle()
  expect(stage()).toBeNull()
  expect(say).not.toHaveBeenCalledWith('here')
})
