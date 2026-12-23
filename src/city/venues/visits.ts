/** Going into a building and coming back: the flight to its gate, the building's own show, and who listens to the hand. */
import * as THREE from 'three'
import { nextPicture } from '../shaders'
import { GATES, type Items, type Venue, type VenueHost, type VenueId } from './venue'

/** What the page needs to know: where the visitor is, and what is in front of them. */
export interface VisitState { id: VenueId; index: number; count: number; /** Past the gate, with the show running. */ inside: boolean }

type Shared = Pick<VenueHost<never>, 'scene' | 'camera' | 'renderer' | 'materials' | 'shared' | 'data' | 'still' | 'small' | 'warm'>
interface Handlers { /** Nobody is touching the city: a good moment to work. */ quiet(): boolean; onVisit(state: VisitState | null): void; onChoose(id: VenueId, index: number): void; /** Back in the air, over this point of the ground. */ onOut(x: number, z: number): void }

const OPENERS: { [K in VenueId]: () => Promise<(host: VenueHost<Items[K][number]>) => Promise<Venue>> } = {
  cases: async () => (await import('./arena')).openArena,
  services: async () => (await import('./theatre')).openTheatre,
  blog: async () => (await import('./towers')).openTowers,
}

export function createVisits(shared: Shared, handlers: Handlers) {
  const { camera, still } = shared
  let id: VenueId | null = null, venue: Venue | null = null, turn = 0
  let clock = 0, length = 1, leaving = false, next: (() => void) | null = null, state: VisitState | null = null
  const p = [0, 1, 2, 3].map(() => new THREE.Vector3()) as [THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3]
  const look0 = new THREE.Vector3(), look1 = new THREE.Vector3(), look = new THREE.Vector3()
  const curve = new THREE.CubicBezierCurve3(...p)
  const say = (change: Partial<VisitState>): void => { if (state) handlers.onVisit((state = { ...state, ...change })) }

  const out = (): void => {
    const [x, , z] = GATES[id!].look
    turn += 1
    venue?.dispose()
    venue = null
    id = state = null
    leaving = false
    handlers.onVisit(null)
    if (next) { const go = next; next = null; go() } else handlers.onOut(x, z)
  }

  /** `visit`: the one it is made for, or 0 while there is none. */
  const make = <K extends VenueId>(which: K, items: Items[K], visit: { turn: number }): Promise<Venue> => OPENERS[which]().then((opener) => opener({
    ...shared, items,
    rest: async () => { do await nextPicture(); while (!visit.turn && (id || !handlers.quiet())) },
    // With the camera already at the gate there is nothing left to stop.
    together: () => (!visit.turn ? 1 : clock < length ? 4 : 16),
    onShow: (index) => { if (visit.turn === turn) say({ index }) },
    onChoose: (index) => { if (visit.turn === turn) handlers.onChoose(which, index) },
  }))
  let expected: { id: VenueId; items: unknown; venue: Promise<Venue>; turn: number } | null = null

  const open = <K extends VenueId>(which: K, items: Items[K]): void => {
    if (id === which && !leaving) return
    if (id) { next = () => open(which, items); leave(); return }
    const gate = GATES[which], me = (turn += 1)
    id = which
    clock = 0
    p[0].copy(camera.position)
    p[3].set(...gate.at)
    const away = p[0].distanceTo(p[3]), share = Math.min(1, away / 260)
    p[1].lerpVectors(p[0], p[3], 0.3).setY(p[0].y + Math.min(30, away * 0.06))
    p[2].set(...gate.from).multiplyScalar(share).add(p[3])
    look0.set(0, 0, -Math.min(away, 320)).applyQuaternion(camera.quaternion).add(p[0])
    look1.set(...gate.look)
    length = still ? 0.01 : Math.min(4.2, 1.9 + away / 520)
    state = { id: which, index: 0, count: items.length, inside: false }
    handlers.onVisit(state)
    const early = expected?.id === which && expected.items === items ? expected : null, visit = early ?? { turn: 0 }
    visit.turn = me
    if (early) expected = null
    void (early?.venue ?? make(which, items, visit)).then((opened) => {
      if (me !== turn) { opened.dispose(); return }
      venue = opened
      if (leaving) out()
    }).catch((error: unknown) => {
      console.error('[city] the building did not open', error)
      if (me === turn) out()
    })
  }
  const leave = (): void => {
    if (!id || leaving) return
    leaving = true
    say({ inside: false })
    // Still on the way there: there is nothing to come out of.
    if (!venue || clock < length) out()
    else venue.leave()
  }

  return {
    open, leave,
    /** Makes one before anybody asks for it, in the moments when nobody touches the city. */
    expect<K extends VenueId>(which: K, items: Items[K]): void {
      if (expected || id === which) return
      const visit = { turn: 0 }, venue = make(which, items, visit)
      expected = Object.assign(visit, { id: which, items, venue })
      // If it could not be, it is made again when somebody goes.
      venue.catch(() => { if (expected?.venue === venue) expected = null })
    },
    get id(): VenueId | null { return id },
    /** On the way to one that is still being made. */
    get coming(): boolean { return id !== null && !venue },
    /** What to draw instead of the city, once in. */
    get indoors(): THREE.Scene | null { return clock >= length ? (venue?.indoors ?? null) : null },
    go(step: number): void { if (venue && state && !leaving) venue.go(state.index + step) },
    turn(right: number, down: number): void { if (!leaving && clock >= length) venue?.turn(right, down) },
    release(): void { venue?.release() },
    press(right: number, up: number): void { if (!leaving && clock >= length) venue?.press(right, up) },
    over(right: number, up: number): boolean { return !leaving && clock >= length && !!venue?.over(right, up) },
    /** Moves the camera. Answers whether it is being visited at all. */
    step(elapsed: number, seconds: number): boolean {
      if (!id) return false
      if (clock < length || !venue) {
        const before = clock
        clock = Math.min(length, clock + elapsed)
        const t = clock / length, ease = t * t * t * (t * (t * 6 - 15) + 10), eye = Math.min(1, ease * 1.35)
        curve.getPoint(ease, camera.position)
        camera.lookAt(look.lerpVectors(look0, look1, eye * eye * (3 - 2 * eye)))
        if (before < length && clock >= length && venue) say({ inside: true })
        return true
      }
      if (!state!.inside && !leaving) say({ inside: true })
      venue.step(elapsed, seconds)
      if (leaving && venue.left) out()
      return id !== null
    },
    dispose(): void { turn += 1; venue?.dispose(); void expected?.venue.then((one) => one.dispose(), () => {}); venue = expected = id = null },
  }
}
export type Visits = ReturnType<typeof createVisits>

/** The building under a line of sight, if any. */
export function venueUnder(eye: THREE.Vector3, sight: THREE.Vector3): VenueId | null {
  let found: VenueId | null = null, nearest = Infinity
  for (const [id, { spot }] of Object.entries(GATES) as [VenueId, (typeof GATES)[VenueId]][]) {
    for (let k = 0; k <= 8; k += 1) {
      const t = ((spot.height * k) / 8 - eye.y) / sight.y
      if (t <= 0 || t >= nearest) continue
      if (Math.hypot(eye.x + sight.x * t - spot.x, eye.z + sight.z * t - spot.z) < spot.radius) { nearest = t; found = id }
    }
  }
  return found
}
