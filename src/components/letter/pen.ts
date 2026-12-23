import { part } from './dom'

export interface Pen { leave(): void; wake(): void; dispose(): void }

type Line = HTMLInputElement | HTMLTextAreaElement
const isLine = (target: EventTarget | null): target is Line =>
  (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) && target.classList.contains('letter-input')

const ruler = document.createElement('canvas').getContext('2d')

/** Where the next letter goes, from the top left of the field. */
function caretOf(line: Line): { x: number; y: number } {
  const style = getComputedStyle(line)
  const at = line.type === 'email' ? line.value.length : line.selectionEnd ?? line.value.length
  const before = line.value.slice(0, at)
  const left = parseFloat(style.paddingLeft), width = line.clientWidth - left - parseFloat(style.paddingRight)
  if (!ruler) return { x: left, y: line.clientHeight - 14 }
  ruler.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`
  if (line instanceof HTMLInputElement) return { x: left + Math.min(ruler.measureText(before).width, width), y: line.clientHeight - 13 }
  // The message folds by words, as the browser folds it.
  let row = 0, x = 0
  for (const [index, paragraph] of before.split('\n').entries()) {
    if (index > 0) { row += 1; x = 0 }
    for (const word of paragraph.split(/(?<=\s)/)) {
      const long = ruler.measureText(word).width
      if (x > 0 && x + ruler.measureText(word.trimEnd()).width > width) { row += 1; x = 0 }
      x += long
    }
  }
  const pitch = parseFloat(style.lineHeight)
  return { x: left + Math.min(x, width), y: parseFloat(style.paddingTop) + (row + 0.78) * pitch - line.scrollTop }
}

/**
 * A fountain pen over the line that is being written. It follows the hand and
 * never gets in its way: it cannot be pressed, its body falls over what nobody
 * is reading, and it goes when nobody is writing.
 */
export function createPen(sheet: HTMLElement): Pen {
  const shadow = part('letter-pen letter-pen--shadow'), body = part('letter-pen')
  sheet.append(shadow, body)
  let line: Line | null = null, awake = true
  /** On the desk, beside the sheet, when there is a desk to be seen there. */
  const rest = (): typeof at => {
    // Where it is laid out, not where it is now: it may still be on its way in.
    const left = sheet.offsetLeft, top = sheet.offsetTop - (sheet.offsetParent?.scrollTop ?? 0)
    if (left < 330) return { x: sheet.offsetWidth + 330, y: 60, lift: 80, turn: -34 }
    return { x: left * 0.16 - left, y: innerHeight - 38 - top, lift: 1, turn: -5 }
  }
  let at = { x: 0, y: 0, lift: 0, turn: 0 }, to = at
  let frame = 0, last = 0, wrote = 0, idle = 0

  const aim = (): void => {
    if (!line || !awake) { to = rest(); return }
    const field = line.getBoundingClientRect(), paper = sheet.getBoundingClientRect(), caret = caretOf(line)
    // A hand that stops writing draws back to the margin, and what is written can be read.
    const resting = performance.now() - wrote > 1100
    to = resting
      ? { x: field.right - paper.left + 12, y: field.bottom - paper.top - 16, lift: 12, turn: -44 }
      // Over a line already answered, or below the message, whose lines above are being read.
      : { x: field.left - paper.left + caret.x + 2, y: field.top - paper.top + caret.y, lift: 1.5, turn: line instanceof HTMLTextAreaElement ? 33 : -52 }
  }
  const draw = (now: number): void => {
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016)
    last = now
    // The tremor of the stroke, for as long as a key takes.
    const stroke = Math.max(0, 1 - (now - wrote) / 170)
    const reach = 1 - Math.exp(-dt * (stroke > 0 ? 24 : 9))
    at = { x: at.x + (to.x - at.x) * reach, y: at.y + (to.y - at.y) * reach, lift: at.lift + (to.lift - at.lift) * reach, turn: at.turn + (to.turn - at.turn) * reach }
    const dx = Math.sin(now * 0.055) * 1.6 * stroke, dy = Math.sin(now * 0.083) * 2.4 * stroke, turn = at.turn + Math.sin(now * 0.05) * 1.4 * stroke
    body.style.transform = `translate3d(${(at.x + dx).toFixed(2)}px, ${(at.y + dy - at.lift).toFixed(2)}px, 0) rotate(${turn.toFixed(2)}deg)`
    shadow.style.transform = `translate3d(${(at.x + dx + 5 + at.lift * 0.7).toFixed(2)}px, ${(at.y + dy + 3 + at.lift * 0.5).toFixed(2)}px, 0) rotate(${(turn + 7 - 11 * Math.min(1, Math.max(0, turn / 33))).toFixed(2)}deg)`
    shadow.style.opacity = (0.34 / (1 + at.lift * 0.05)).toFixed(3)
    const far = Math.abs(to.x - at.x) + Math.abs(to.y - at.y) + Math.abs(to.lift - at.lift)
    if (stroke > 0 || far > 0.2) frame = requestAnimationFrame(draw)
    else { frame = 0; last = 0 }
  }
  const go = (): void => {
    aim()
    frame ||= requestAnimationFrame(draw)
    clearTimeout(idle)
    if (line) idle = window.setTimeout(() => { aim(); frame ||= requestAnimationFrame(draw) }, 1150)
  }
  const onFocus = (event: FocusEvent): void => { line = isLine(event.target) ? event.target : null; wrote = 0; go() }
  const onBlur = (event: FocusEvent): void => { if (!isLine(event.relatedTarget)) { line = null; go() } }
  const onInput = (event: Event): void => { if (isLine(event.target)) { line = event.target; wrote = performance.now(); go() } }
  const onKey = (event: Event): void => { if (event.target === line) go() }
  window.addEventListener('resize', go)
  sheet.addEventListener('focusin', onFocus)
  sheet.addEventListener('focusout', onBlur)
  sheet.addEventListener('input', onInput)
  sheet.addEventListener('keyup', onKey)
  sheet.addEventListener('click', onKey)
  at = to = rest()
  draw(performance.now())
  if (isLine(document.activeElement) && sheet.contains(document.activeElement)) { line = document.activeElement; go() }
  return {
    leave() { awake = false; go() },
    wake() { awake = true; line = isLine(document.activeElement) ? document.activeElement : null; go() },
    dispose() {
      cancelAnimationFrame(frame)
      clearTimeout(idle)
      window.removeEventListener('resize', go)
      sheet.removeEventListener('focusin', onFocus)
      sheet.removeEventListener('focusout', onBlur)
      sheet.removeEventListener('input', onInput)
      sheet.removeEventListener('keyup', onKey)
      sheet.removeEventListener('click', onKey)
      body.remove()
      shadow.remove()
    },
  }
}
