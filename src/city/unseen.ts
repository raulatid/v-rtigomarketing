/**
 * When to change the picture's size or what is left out of the city, on a telephone: every light and window changes at once,
 * and on a city that hardly moves it is seen. In the flight to a place, or with the city going by under the hand, it is not.
 */
import type { Camera } from 'three'
import { Quaternion, Vector3 } from 'three'

/** Radians and metres a second from which nobody follows a window with the eye. The tour goes at a hundredth and at five. */
const TURNS = 0.35, GOES = 60
/** Seconds that a moment like that is waited for: those pictures go on coming late. */
const WAITS = 8

export interface Unseen {
  /** Where the eye is in this picture, `elapsed` seconds after the last; `covered` if there is something else to look at. */
  look(camera: Camera, elapsed: number, covered: boolean): void
  /** Whether what has been due since then may be done now. */
  may(since: number, now: number): boolean
}

export function createUnseen(waits = WAITS): Unseen {
  const at = new Vector3(), turned = new Quaternion()
  let fast = false
  return {
    look(camera, elapsed, covered) {
      fast = covered || turned.angleTo(camera.quaternion) > TURNS * elapsed || at.distanceTo(camera.position) > GOES * elapsed
      at.copy(camera.position)
      turned.copy(camera.quaternion)
    },
    may: (since, now) => fast || now - since >= waits,
  }
}
