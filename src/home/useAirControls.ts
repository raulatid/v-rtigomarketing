import { useEffect } from 'react'
import type { City } from '../city/createCity'
import type { PlaceId } from '../city/venues/venue'

const KEYS: Record<string, readonly [number, number]> = { ArrowLeft: [0.16, 0], ArrowRight: [-0.16, 0], ArrowUp: [0, 0.08], ArrowDown: [0, -0.08] }
/** How far from where it came down, in pixels, a press may stray and still be a tap. A finger rolls as it lifts: it was taken for a drag, and nothing opened. */
const TAP = 5, FINGER_TAP = 16
/** A quick stroke of the finger, in milliseconds and pixels: to the next thing, or the one before. */
const FLICK = { within: 650, over: 44 }

/**
 * Murcia from above, in the hand: a drag turns it, the wheel or two fingers
 * bring it closer, the right button or two fingers move over it, and a tap
 * goes to where it lands, or up to the window it lands on if there is somebody
 * worth seeing in it (`closeups.ts`). Pressed on one of the buildings that open, it opens:
 * from then on the same hand is the building's, until it is left.
 */
export function useAirControls(city: City | null, surface: HTMLElement | null, active: boolean, onEnter: (id: PlaceId) => void): void {
  useEffect(() => {
    if (!city || !surface || !active) return
    const { air, visits } = city
    const fingers = new Map<number, { x: number; y: number }>()
    /** The finger that has something in it, inside: what it holds goes with it, and the view stays. */
    let held: number | null = null
    let dragging = false, sliding = false, turned = 0, began = { x: 0, y: 0, at: 0 }
    /** Where on the picture, -1 to 1 both ways. */
    const at = (event: PointerEvent): [number, number] => {
      const { left, top, width, height } = surface.getBoundingClientRect()
      return [((event.clientX - left) / width) * 2 - 1, 1 - ((event.clientY - top) / height) * 2]
    }
    const point = (event: PointerEvent): void => {
      const hit = visits.id ? visits.over(...at(event)) : air.over(...at(event)) !== null || air.worth(...at(event))
      surface.style.cursor = hit ? 'pointer' : ''
    }
    const spread = (): { x: number; y: number; wide: number } => {
      const [a, b] = [...fingers.values()] as [{ x: number; y: number }, { x: number; y: number }]
      return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, wide: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)) }
    }
    const onDown = (event: PointerEvent): void => {
      surface.setPointerCapture(event.pointerId)
      // With a second finger it is not a tap any more, whatever they do.
      dragging = fingers.size > 0
      if (!dragging) began = { x: event.clientX, y: event.clientY, at: event.timeStamp }
      sliding = event.button === 2 || event.shiftKey
      fingers.set(event.pointerId, { x: event.clientX, y: event.clientY })
      if (event.pointerType === 'touch' && !visits.id) { if (dragging) air.away(); else air.press(...at(event)) }
      if (visits.id && held === null && event.button === 0 && visits.grab(...at(event))) held = event.pointerId
    }
    const onMove = (event: PointerEvent): void => {
      const finger = fingers.get(event.pointerId)
      if (!finger) { if (event.pointerType === 'mouse') point(event); return }
      const dx = event.clientX - finger.x, dy = event.clientY - finger.y, across = Math.max(360, Math.min(innerWidth, 1100))
      if (!dragging) {
        // Nothing moves until it is a drag, and then from where the finger is: the picture does not jump.
        dragging = Math.hypot(event.clientX - began.x, event.clientY - began.y) > (event.pointerType === 'mouse' ? TAP : FINGER_TAP)
        if (dragging && event.pointerType === 'touch') air.away()
        if (held === event.pointerId) visits.pull(...at(event))
        Object.assign(finger, { x: event.clientX, y: event.clientY })
        return
      }
      if (held === event.pointerId) { visits.pull(...at(event)); return }
      if (visits.id) {
        const before = fingers.size === 2 && held === null ? spread() : null
        Object.assign(finger, { x: event.clientX, y: event.clientY })
        if (before && visits.zoom(before.wide / spread().wide)) return
        // With one finger on what it holds, another looks about.
        if (fingers.size === 1 || held !== null) visits.turn(dx / innerHeight, dy / innerHeight)
        return
      }
      if (fingers.size === 2) {
        const before = spread()
        Object.assign(finger, { x: event.clientX, y: event.clientY })
        const after = spread()
        air.zoom(before.wide / after.wide)
        air.pan((after.x - before.x) / innerHeight, (after.y - before.y) / innerHeight)
        return
      }
      Object.assign(finger, { x: event.clientX, y: event.clientY })
      if (sliding) air.pan(dx / innerHeight, dy / innerHeight)
      else air.turn((dx / across) * Math.PI, (dy / innerHeight) * 1.7)
    }
    const onUp = (event: PointerEvent): void => {
      const alone = fingers.size === 1
      if (!fingers.delete(event.pointerId)) return
      const had = held !== null, other = had && held !== event.pointerId
      visits.release(other)
      if (!other) held = null
      if (!alone || event.type !== 'pointerup' || event.button !== 0) return
      if (dragging) {
        // Up and down too, as anybody goes through a page on a telephone. The blog goes with the finger already, and to the sides each building has its own way.
        const down = event.clientY - began.y, across = event.clientX - began.x
        if (event.pointerType === 'touch' && !had && visits.id && visits.id !== 'blog' && event.timeStamp - began.at < FLICK.within && Math.abs(down) > FLICK.over && Math.abs(down) > Math.abs(across) * 1.4) visits.go(-Math.sign(down))
        return
      }
      const [right, up] = at(event)
      if (visits.id) { visits.press(right, up); return }
      const building = air.over(right, up)
      if (building) onEnter(building)
      else air.visit(right, up)
    }
    const onWheel = (event: WheelEvent): void => {
      event.preventDefault()
      const step = event.deltaMode === 1 ? event.deltaY * 16 : event.deltaY, times = Math.exp(Math.max(-240, Math.min(240, step)) * (event.ctrlKey ? 0.008 : 0.0014))
      if (visits.id) {
        if (visits.zoom(times)) return
        // One thing per push of the wheel, however long its tail.
        if (Math.abs(step) < 4 || event.timeStamp - turned < 420) return
        turned = event.timeStamp
        visits.go(Math.sign(step))
        return
      }
      air.zoom(times)
    }
    const onMenu = (event: Event): void => event.preventDefault()
    const onKey = (event: KeyboardEvent): void => {
      const target = event.target as HTMLElement
      if (event.ctrlKey || event.metaKey || event.altKey || target.closest('input, textarea, select, [role="menu"]')) return
      if (visits.id) {
        // Its own keys first, if it has any; what presses a button goes on pressing it.
        if (!target.closest('button, a') && visits.key?.(event.key)) { event.preventDefault(); return }
        if (event.key === 'ArrowRight' || event.key === 'ArrowDown') visits.go(1)
        else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') visits.go(-1)
        else if (event.key === 'Escape') visits.leave()
        else return
        event.preventDefault()
        return
      }
      if (event.key === 'Escape') { if (air.back()) event.preventDefault(); return }
      const turn = KEYS[event.key]
      if (turn) air.turn(...turn)
      else if (event.key === '+') air.zoom(0.8)
      else if (event.key === '-') air.zoom(1.25)
      else return
      event.preventDefault()
    }
    // What goes on for as long as a key is down has to know when it is not.
    const onKeyUp = (event: KeyboardEvent): void => visits.loose(event.key), onBlur = (): void => visits.loose(null)
    surface.addEventListener('pointerdown', onDown)
    surface.addEventListener('pointermove', onMove)
    surface.addEventListener('pointerup', onUp)
    surface.addEventListener('pointercancel', onUp)
    surface.addEventListener('wheel', onWheel, { passive: false })
    surface.addEventListener('contextmenu', onMenu)
    window.addEventListener('keydown', onKey)
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('blur', onBlur)
    return () => {
      surface.style.cursor = ''
      air.away()
      surface.removeEventListener('pointerdown', onDown)
      surface.removeEventListener('pointermove', onMove)
      surface.removeEventListener('pointerup', onUp)
      surface.removeEventListener('pointercancel', onUp)
      surface.removeEventListener('wheel', onWheel)
      surface.removeEventListener('contextmenu', onMenu)
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', onBlur)
    }
  }, [city, surface, active, onEnter])
}
