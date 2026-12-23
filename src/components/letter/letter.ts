import { prefersReducedMotion } from '../../platform/motionPreference'
import { nameless, part } from './dom'
import { startJourney, type Journey } from './journey'
import { createPen } from './pen'
import './letter.css'

export type Submission = 'idle' | 'submitting' | 'success' | 'error'

export interface Letter {
  /** What the form is doing now. */
  tell(submission: Submission): void
  close(): void
}

const HERE = '/textures/letter/'
const SHEET = ['grain', 'edge']
const ENVELOPE = ['pocket', 'flap', 'lining', 'wax', 'seal', 'stamp']
/** The window and the desk are for whoever has room for them beside the sheet. */
const ROOMY = '(min-width: 1000px) and (min-height: 560px)'

const fetched = new Map<string, Promise<void>>()
function fetchPicture(name: string): Promise<void> {
  let picture = fetched.get(name)
  if (!picture) {
    picture = new Promise((resolve) => {
      const image = new Image()
      image.onload = image.onerror = () => resolve()
      image.src = `${HERE}${name}.webp`
    })
    fetched.set(name, picture)
  }
  return picture
}

export function fetchPictures(): void {
  const names = matchMedia(ROOMY).matches ? [...SHEET, 'frame', 'desk', 'pen'] : SHEET
  for (const name of names) void fetchPicture(name)
}

/** The isotype, pressed into the paper without ink. */
const MARK = 'M33.7 13.6 7.7 39.4l4.7 3.4c92.3 67.2 193 82.8 292.7 45.5 30.2-11.3 63.8-30.1 85-47.4L354.1.2l-3.4 2.3c-37.9 26-78.1 42.2-118.4 47.7-19.1 2.6-39.4 2.9-58.5.7-26.4-3-52.3-10.2-77.5-21.7C79.3 21.5 62.2 11.4 49.9 1.8L47.5 0ZM34.5 99.7 168.6 399.5h62.5L365 99.7l-6 2.9c-20.4 10.2-45.7 20.3-65.4 26l-2.5.9-45.5 101.1-45.4 101.2-45.6-101.1L109.1 129.3l-1.7-.3c-13.6-2.4-43.2-14.2-69.4-27.7Z'

/** The dialog leaves the page the moment it closes: what goes away on the screen is its copy. */
function seeOff(root: HTMLElement): void {
  const ghost = root.cloneNode(true) as HTMLElement
  nameless(ghost)
  ghost.inert = true
  ghost.dataset.state = 'leaving'
  ghost.querySelector('.letter-stage')?.remove()
  document.body.append(ghost)
  window.setTimeout(() => ghost.remove(), 460)
}

/** Puts a room around a form's dialog and a pen over its sheet. */
export function openLetter(root: HTMLElement, sheet: HTMLElement): Letter {
  const still = prefersReducedMotion()
  const roomy = matchMedia(ROOMY).matches
  const room = part('letter-room')
  // The blog has no city behind it: the window brings its own.
  if (root.closest('.blog-surface')) room.append(part('letter-night'), part('letter-snow'))
  const layers: Array<[HTMLElement, number]> = []
  if (roomy) {
    const frame = part('letter-frame'), desk = part('letter-desk')
    layers.push([frame, 9], [desk, 20])
    room.append(frame, desk)
  }
  root.prepend(room)

  const mark = part('letter-mark')
  mark.innerHTML = `<svg viewBox="0 0 397 400"><path d="${MARK}"/></svg>`
  sheet.querySelector('.letter-paper')?.append(mark)

  let closed = false
  void Promise.all([...SHEET, ...(roomy ? ['frame', 'desk'] : [])].map(fetchPicture)).then(() => {
    if (!closed) root.dataset.letter ??= 'set'
    // The rest while it is being written: it is not needed until it is sent.
    for (const name of ENVELOPE) void fetchPicture(name)
  })

  const pen = roomy && !still && matchMedia('(hover: hover)').matches ? createPen(sheet) : null

  // The room answers to the head that looks at it: what is near moves most.
  let look = { x: 0, y: 0 }, seen = { x: 0, y: 0 }, frameId = 0
  const lean = (): void => {
    frameId = 0
    seen = { x: seen.x + (look.x - seen.x) * 0.09, y: seen.y + (look.y - seen.y) * 0.09 }
    for (const [layer, depth] of layers) layer.style.translate = `${(-seen.x * depth).toFixed(2)}px ${(-seen.y * depth * 0.5).toFixed(2)}px`
    if (Math.abs(look.x - seen.x) + Math.abs(look.y - seen.y) > 0.004) frameId = requestAnimationFrame(lean)
  }
  const onMove = (event: PointerEvent): void => {
    if (event.pointerType !== 'mouse') return
    look = { x: (event.clientX / innerWidth) * 2 - 1, y: (event.clientY / innerHeight) * 2 - 1 }
    frameId ||= requestAnimationFrame(lean)
  }
  if (layers.length > 0 && !still) root.addEventListener('pointermove', onMove)

  let journey: Journey | null = null
  return {
    tell(submission) {
      if (still) return
      if (submission === 'submitting' && !journey) {
        pen?.leave()
        journey = startJourney(root, sheet, (state) => {
          root.dataset.letter = state
          if (state === 'here') { journey = null; pen?.wake() }
        })
      } else if (submission === 'success') journey?.seal()
      else if (submission === 'error') journey?.reopen()
    },
    close() {
      closed = true
      if (!root.isConnected && !still) seeOff(root)
      cancelAnimationFrame(frameId)
      root.removeEventListener('pointermove', onMove)
      journey?.stop()
      pen?.dispose()
      mark.remove()
      room.remove()
      delete root.dataset.letter
      delete root.dataset.creased
    },
  }
}
