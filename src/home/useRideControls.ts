import { useEffect } from 'react'
import type { City } from '../city/createCity'

const KEYS: Record<string, 'up' | 'down' | 'left' | 'right' | 'boost'> = {
  KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left',
  KeyD: 'right', ArrowRight: 'right', ShiftLeft: 'boost', ShiftRight: 'boost',
}
/** How far the thumb goes for full throttle or full lock, in pixels. */
const STICK = 62

interface Actions { onBite(): void; onSip(): void; onLeave(): void }

/**
 * Keys, mouse and thumbs into the scooter's controls. On glass, the left half
 * of the picture is the stick and the right half looks round; with a mouse any
 * drag looks round. `stick` is the ring that shows where the thumb landed.
 */
export function useRideControls(city: City | null, surface: HTMLElement | null, stick: HTMLElement | null, active: boolean, actions: Actions): void {
  useEffect(() => {
    if (!city || !surface || !active) return
    const held = new Set<string>()
    let thumb: { id: number; x: number; y: number } | null = null, eye: { id: number; x: number; y: number } | null = null
    const { controls } = city
    const read = (): void => {
      if (thumb) return
      controls.throttle = (held.has('up') ? 1 : 0) - (held.has('down') ? 1 : 0)
      controls.steer = (held.has('right') ? 1 : 0) - (held.has('left') ? 1 : 0)
      controls.boost = held.has('boost')
    }
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.ctrlKey || event.metaKey || event.altKey) return
      const key = KEYS[event.code]
      if (key) {
        held.add(key)
        read()
        event.preventDefault()
        return
      }
      if (event.repeat) return
      if (event.code === 'KeyE') actions.onBite()
      else if (event.code === 'KeyQ') actions.onSip()
      else if (event.code === 'Escape') actions.onLeave()
    }
    const onKeyUp = (event: KeyboardEvent): void => {
      const key = KEYS[event.code]
      if (key) { held.delete(key); read() }
    }
    const release = (): void => { held.clear(); thumb = eye = null; if (stick) stick.hidden = true; read() }
    const onDown = (event: PointerEvent): void => {
      surface.setPointerCapture(event.pointerId)
      const point = { id: event.pointerId, x: event.clientX, y: event.clientY }
      if (event.pointerType !== 'mouse' && !thumb && event.clientX < innerWidth / 2) {
        thumb = point
        if (stick) {
          stick.hidden = false
          stick.style.translate = `${event.clientX}px ${event.clientY}px`
          stick.style.setProperty('--x', '0px')
          stick.style.setProperty('--y', '0px')
        }
      } else if (!eye) eye = point
    }
    const onMove = (event: PointerEvent): void => {
      if (thumb?.id === event.pointerId) {
        const dx = event.clientX - thumb.x, dy = event.clientY - thumb.y, reach = Math.max(1, Math.hypot(dx, dy) / STICK)
        const x = dx / reach / STICK, y = dy / reach / STICK
        controls.steer = Math.abs(x) < 0.12 ? 0 : x
        controls.throttle = Math.abs(y) < 0.14 ? 0 : -y
        stick?.style.setProperty('--x', `${x * STICK}px`)
        stick?.style.setProperty('--y', `${y * STICK}px`)
      } else if (eye?.id === event.pointerId) {
        const share = 2.6 / Math.max(360, innerHeight)
        city.look((event.clientX - eye.x) * -share, (event.clientY - eye.y) * -share)
        eye.x = event.clientX
        eye.y = event.clientY
      }
    }
    const onUp = (event: PointerEvent): void => {
      if (thumb?.id === event.pointerId) { thumb = null; if (stick) stick.hidden = true; read() }
      if (eye?.id === event.pointerId) eye = null
    }
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('blur', release)
    surface.addEventListener('pointerdown', onDown)
    surface.addEventListener('pointermove', onMove)
    surface.addEventListener('pointerup', onUp)
    surface.addEventListener('pointercancel', onUp)
    return () => {
      release()
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', release)
      surface.removeEventListener('pointerdown', onDown)
      surface.removeEventListener('pointermove', onMove)
      surface.removeEventListener('pointerup', onUp)
      surface.removeEventListener('pointercancel', onUp)
    }
  }, [city, surface, stick, active, actions])
}
