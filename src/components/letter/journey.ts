import { nameless, part } from './dom'

export interface Journey {
  /** The server said yes: the seal comes down and the letter goes. */
  seal(): void
  /** It did not: the envelope opens and gives the letter back. */
  reopen(): void
  stop(): void
}

/** `away` while the drawing stands for the sheet, `here` when the sheet is itself again. */
type SheetState = 'away' | 'here'

const SOFT = 'cubic-bezier(.45,.05,.3,1)'
const IN_OUT = 'cubic-bezier(.6,0,.35,1)'
const OUT = 'cubic-bezier(.16,.9,.3,1)'
/** Each flap of paper bends over this many strips instead of turning like a door. */
const STRIPS = 3
const PACK_MS = 2350
const FLY_MS = 1900

/**
 * A copy of the sheet as it is now, with what was written where the fields were.
 * Nothing in it can be reached, and no id of the page is repeated.
 */
function copyOf(sheet: HTMLElement): HTMLElement {
  const copy = sheet.cloneNode(true) as HTMLElement
  const written = [...sheet.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('.letter-input')]
  copy.querySelectorAll('.letter-input').forEach((field, index) => {
    const line = part(field.className)
    line.textContent = written[index]?.value ?? ''
    field.replaceWith(line)
  })
  copy.querySelectorAll('.form-honeypot, .form-sr-only, .letter-pen').forEach((node) => node.remove())
  nameless(copy)
  copy.classList.add('letter-copy')
  return copy
}

interface Packet { root: HTMLElement; upper: HTMLElement[]; lower: HTMLElement[]; shades: HTMLElement[]; box: DOMRect }

/** The sheet in thirds, the outer two in strips hinged to one another. */
function packetOf(sheet: HTMLElement): Packet {
  const box = sheet.getBoundingClientRect(), third = box.height / 3, strip = third / STRIPS
  const master = copyOf(sheet)
  master.style.cssText = `width:${box.width}px;height:${box.height}px`
  const shades: HTMLElement[] = []
  // Two soft edges side by side let the light through, so a strip lies a little
  // over what it is hinged to: `above` or `below` it. Never the middle, which
  // would show a thread of its ink past the crease once the rest is folded.
  const face = (top: number, height: number, { above = 0, below = 0 }, className = ''): HTMLElement => {
    const copy = master.cloneNode(true) as HTMLElement
    // The back is the same sheet seen from behind: what was above is below.
    copy.style.top = `${className ? top + height - box.height : above - top}px`
    const shade = part('letter-shade')
    shades.push(shade)
    const element = part(`letter-face ${className}`, copy, shade)
    element.style.top = `${-above}px`
    element.style.height = `${above + height + below}px`
    return element
  }
  const chain = (from: number, step: 1 | -1): HTMLElement[] => Array.from({ length: STRIPS }, (_, index) => {
    const top = step > 0 ? from + index * strip : from - (index + 1) * strip
    const element = part(`letter-strip letter-strip--${step > 0 ? 'down' : 'up'}`, face(top, strip, step > 0 ? { above: 1.5 } : { below: 1.5 }), face(top, strip, { below: 1.5 }, 'letter-face--back'))
    element.style.height = `${strip}px`
    return element
  })
  const link = (strips: HTMLElement[]): HTMLElement[] => { strips.reduce((outer, inner) => { outer.append(inner); return inner }); return strips }
  const upper = link(chain(third, -1)), lower = link(chain(third * 2, 1))
  upper[0].style.top = `${third - strip}px`
  lower[0].style.top = `${third * 2}px`
  const middle = face(third, third, { below: -1 })
  middle.style.top = `${third}px`
  const root = part('letter-packet', middle, lower[0], upper[0])
  root.style.cssText = `left:${box.left}px;top:${box.top}px;width:${box.width}px;height:${box.height}px`
  return { root, upper, lower, shades, box }
}

export function startJourney(root: HTMLElement, sheet: HTMLElement, say: (state: SheetState) => void): Journey {
  const W = Math.min(innerWidth * 0.88, 640, innerHeight * 1.05), H = W / 2
  const rest = { x: innerWidth / 2, y: innerHeight * 0.58 }
  const place = `left:${rest.x - W / 2}px;top:${rest.y - H / 2}px;width:${W}px;height:${H}px`
  const lidOpen = part('letter-lid letter-lid--open'), lidShut = part('letter-lid letter-lid--shut')
  const wax = part('letter-wax'), seal = part('letter-wax letter-wax--sealed'), stamp = part('letter-stamp')
  const back = part('letter-mail', part('letter-mail__inside'), lidOpen)
  const front = part('letter-mail', part('letter-mail__pocket'), lidShut, wax, seal)
  const press = part('letter-mail', stamp)
  for (const mail of [back, front, press]) mail.style.cssText = place
  let packet = packetOf(sheet)
  const stage = part('letter-stage', back, packet.root, front, press)
  root.append(stage)
  say('away')

  let dead = false, answer = 'none' as 'none' | 'yes' | 'no', settle: () => void = () => {}
  const answered = new Promise<void>((resolve) => { settle = resolve })
  const running = new Set<Animation>()

  /** One part's share of a passage, which can be played backwards as a whole. */
  type Play = (element: Element, frames: Keyframe[], at: number, lasts: number, easing?: string) => void
  const passage = async (total: number, rewind: boolean, score: (play: Play) => void, speed = 1): Promise<void> => {
    const mine: Animation[] = []
    score((element, frames, at, lasts, easing = 'linear') => {
      const animation = element.animate(frames, { duration: lasts / speed, delay: (rewind ? total - at - lasts : at) / speed, direction: rewind ? 'reverse' : 'normal', easing, fill: 'both' })
      mine.push(animation)
      running.add(animation)
    })
    await Promise.all(mine.map((animation) => animation.finished)).catch(() => { /* Cancelled: `dead` says the rest. */ })
    for (const animation of mine) running.delete(animation)
  }

  /** From the sheet on the desk to the envelope shut, and the wax on it. */
  const pack = (play: Play): void => {
    const { box } = packet, third = box.height / 3
    const scale = Math.min((W * 0.93) / box.width, (H * 0.9) / third)
    const dx = rest.x - (box.left + box.width / 2), dy = rest.y - (box.top + box.height / 2)
    const above = dy - H * 0.5 - third * scale * 0.42
    const at = (x: number, y: number, k: number, tilt: number) => `translate3d(${x}px, ${y}px, 0) scale(${k}) rotateX(${tilt}deg)`
    // A letter has no button on it.
    for (const button of packet.root.querySelectorAll('.letter-send')) play(button, [{ opacity: 1 }, { opacity: 0 }], 0, 220)
    // One movement from the desk to the pocket: over it, a breath, and in.
    play(packet.root, [
      { transform: at(0, 0, 1, 0), easing: 'cubic-bezier(.45,0,.75,.6)' },
      { transform: at(dx * 0.6, above * 0.5, 1 - (1 - scale) * 0.62, 17), offset: 0.34, easing: 'cubic-bezier(.25,.4,.4,1)' },
      { transform: at(dx, above, scale, 0), offset: 0.69 },
      { transform: at(dx, above - H * 0.04, scale, 0), offset: 0.76, easing: IN_OUT },
      { transform: at(dx, dy + H * 0.015, scale, 0) },
    ], 0, 1700)
    const bend = (strips: HTMLElement[], turn: 1 | -1, lift: number, from: number, lasts: number): void => {
      // The free edge goes first and the crease is pressed last, as a hand does it.
      const steps = 14
      strips.forEach((strip, index) => play(strip, Array.from({ length: steps + 1 }, (_, step) => {
        const u = step / steps, ease = u * u * (3 - 2 * u)
        const angle = index === 0 ? 180 * ease ** 1.25 : 34 * Math.sin(Math.PI * u) ** 1.2 * (1 - u * 0.5)
        return { transform: `translateZ(${index === 0 ? lift * ease : 0}px) rotateX(${(turn * angle).toFixed(2)}deg)` }
      }), from, lasts))
    }
    bend(packet.lower, 1, 1, 40, 640)
    bend(packet.upper, -1, 2, 470, 680)
    // What turns away from the lamp darkens, and lights again as it lies down.
    for (const [strips, from, lasts] of [[packet.lower, 40, 640], [packet.upper, 470, 680]] as const) {
      for (const strip of strips) {
        const [facing, behind] = strip.querySelectorAll(':scope > .letter-face > .letter-shade')
        play(facing, [{ opacity: 0 }, { opacity: 1 }], from, lasts * 0.6)
        play(behind, [{ opacity: 1 }, { opacity: 0.9, offset: 0.4 }, { opacity: 0 }], from, lasts)
      }
    }
    const settleIn = [{ transform: `translate3d(0, ${innerHeight - rest.y + H * 0.6}px, 0) rotate(3deg)` }, { transform: 'none' }]
    for (const mail of [back, front]) play(mail, settleIn, 560, 640, OUT)
    play(lidOpen, [{ transform: 'rotateX(0deg)', visibility: 'visible' }, { transform: 'rotateX(-90deg)', visibility: 'visible', offset: 0.999 }, { transform: 'rotateX(-90deg)', visibility: 'hidden' }], 1540, 190, 'cubic-bezier(.5,0,1,1)')
    play(lidShut, [{ transform: 'rotateX(90deg)', visibility: 'hidden' }, { transform: 'rotateX(90deg)', visibility: 'visible', offset: 0.001 }, { transform: 'rotateX(0deg)', visibility: 'visible' }], 1730, 240, 'cubic-bezier(0,0,.4,1)')
    play(wax, [{ opacity: 0, transform: 'scale(.12)' }, { opacity: 1, transform: 'scale(.3)', offset: 0.12 }, { opacity: 1, transform: 'scale(.93)' }], 1930, 420, OUT)
    play(stamp, [{ opacity: 0, transform: 'translate3d(46%, -62%, 0) scale(1.75) rotate(14deg)' }, { opacity: 1, transform: 'translate3d(30%, -44%, 0) scale(1.4) rotate(7deg)' }], 1950, 400, OUT)
  }

  const strike = (play: Play): void => {
    play(stamp, [
      { transform: 'translate3d(30%, -44%, 0) scale(1.4) rotate(7deg)', easing: 'cubic-bezier(.5,0,.9,.5)' },
      { transform: 'translate3d(0, 0, 0) scale(1) rotate(0deg)', offset: 0.3 },
      { transform: 'translate3d(0, 0, 0) scale(.985) rotate(-3deg)', offset: 0.56, easing: SOFT },
      { transform: 'translate3d(34%, -58%, 0) scale(1.6) rotate(10deg)', opacity: 1, offset: 0.9 },
      { transform: 'translate3d(44%, -70%, 0) scale(1.7) rotate(12deg)', opacity: 0 },
    ], 0, 760)
    play(wax, [{ opacity: 1, transform: 'scale(.93)' }, { opacity: 0, transform: 'scale(1)' }], 240, 60)
    play(seal, [{ opacity: 0, transform: 'scale(.94)' }, { opacity: 1, transform: 'scale(1)' }], 230, 90, OUT)
    // The table answers the blow.
    const blow = [{ transform: 'none' }, { transform: 'translate3d(0, 4px, 0) scale(.992)', offset: 0.25 }, { transform: 'none' }]
    for (const mail of [back, front]) play(mail, blow, 225, 260, OUT)
  }

  /** Out over the city, towards a point it never reaches: size and place come from one distance. */
  const fly = (play: Play): void => {
    const gone = { x: innerWidth * 0.63 - rest.x, y: innerHeight * 0.3 - rest.y }, steps = 32
    const frames = Array.from({ length: steps + 1 }, (_, step) => {
      const u = step / steps, far = 1 / (1 + 40 * u ** 2.6)
      const x = gone.x * (1 - far) - innerWidth * 0.09 * Math.sin(Math.PI * u ** 0.8) * far
      const y = gone.y * (1 - far) - innerHeight * 0.16 * Math.sin(Math.PI * u ** 0.7) * (0.35 + far * 0.65)
      const lift = Math.min(1, u * 3.2)
      return {
        opacity: u > 0.93 ? (1 - u) / 0.07 : 1,
        transform: `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) perspective(1200px) rotateZ(${(-9 * Math.sin(u * 7.2) * lift).toFixed(2)}deg) rotateX(${(46 * lift * (0.75 + 0.25 * Math.sin(u * 9))).toFixed(2)}deg) rotateY(${(24 * Math.sin(u * 6.1) * lift).toFixed(2)}deg) scale(${far.toFixed(4)})`,
      }
    })
    play(front, frames, 0, FLY_MS)
  }

  const finish = (): void => {
    if (dead) return
    dead = true
    for (const animation of running) animation.cancel()
    stage.remove()
  }
  /** Nobody has to watch it: a press goes straight to the answer. */
  const skip = (): void => { if (answer === 'yes' && !dead) { finish(); say('here') } }
  stage.addEventListener('click', skip)

  void (async () => {
    await passage(PACK_MS, false, pack)
    if (dead) return
    stage.classList.add('letter-stage--waiting')
    await answered
    if (dead) return
    stage.classList.remove('letter-stage--waiting')
    if (answer === 'yes') {
      stage.classList.add('letter-stage--sent')
      await passage(760, false, strike)
      if (dead) return
      packet.root.remove()
      back.remove()
      window.setTimeout(() => { if (!dead) say('here') }, FLY_MS * 0.48)
      await passage(FLY_MS, false, fly)
      // Again, in case the clock ran behind: a tab left in the background slows the timer.
      if (!dead) { finish(); say('here') }
      return
    }
    // The letter comes back as it is now, with what went wrong written on it.
    const fresh = packetOf(sheet)
    packet.root.replaceWith(fresh.root)
    packet = fresh
    await passage(PACK_MS, true, pack, 1.4)
    if (dead) return
    finish()
    root.dataset.creased = ''
    say('here')
  })()

  return {
    seal() { answer = 'yes'; settle() },
    reopen() { answer = 'no'; settle() },
    stop: finish,
  }
}
