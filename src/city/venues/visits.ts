/** Going into a building and coming back: the flight to its gate, the building's own show, and who listens to the hand. */
import * as THREE from 'three'
import type { Door } from '../extra'
import { nextPicture, whileUp } from '../shaders'
import { type Gate, GATES, type Items, type ItemsOf, type PlaceId, type Venue, type VenueHost, type VenueId } from './venue'

/** What the page needs to know: where the visitor is, and what is in front of them. */
export interface VisitState { id: PlaceId; index: number; count: number; /** Past the gate, with the show running. */ inside: boolean; /** What is in front, if the place says so itself (`onSay`). */ said?: string }

type Shared = Pick<VenueHost<never>, 'scene' | 'camera' | 'renderer' | 'materials' | 'shared' | 'data' | 'still' | 'small' | 'warm'>
interface Handlers { /** Nobody is touching the city: a good moment to work. */ quiet(): boolean; onVisit(state: VisitState | null): void; onChoose(id: VenueId, index: number): void; /** Back in the air, over this point of the ground. */ onOut(x: number, z: number): void }

const OPENERS: { [K in PlaceId]: () => Promise<(host: VenueHost<ItemsOf<K>[number]>) => Promise<Venue>> } = {
  cases: async () => (await import('./arena')).openArena,
  services: async () => (await import('./theatre')).openTheatre,
  blog: async () => (await import('./towers')).openTowers,
  belfry: async () => (await import('./belfry')).openBelfry,
  wheel: async () => (await import('./wheelRide')).openWheel,
  boat: async () => (await import('./boatRide')).openBoat,
  helicopter: async () => (await import('./heliRide')).openHelicopter,
  christ: async () => (await import('./christ')).openChrist,
}

/** What there is to see in those of `doors.ts`, for whoever makes them ready: always the same nothing. */
export const NOTHING: readonly never[] = []

export function createVisits(shared: Shared, handlers: Handlers) {
  const { camera, still } = shared
  let id: PlaceId | null = null, venue: Venue | null = null, turn = 0, gate: Gate = GATES.cases
  let clock = 0, length = 1, leaving = false, pending = false, next: (() => void) | null = null, state: VisitState | null = null
  const p = [0, 1, 2, 3].map(() => new THREE.Vector3()) as [THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3]
  const look0 = new THREE.Vector3(), look1 = new THREE.Vector3(), look = new THREE.Vector3()
  const curve = new THREE.CubicBezierCurve3(...p)
  const say = (change: Partial<VisitState>): void => { if (state) handlers.onVisit((state = { ...state, ...change })) }

  const out = (): void => {
    const [x, , z] = gate.look
    turn += 1
    venue?.dispose()
    venue = null
    id = state = null
    leaving = false
    handlers.onVisit(null)
    if (next) { const go = next; next = null; go() } else handlers.onOut(x, z)
  }

  let over = false
  const picture = whileUp(nextPicture, () => over)
  /** `visit`: the one it is made for, or 0 while there is none. */
  const make = <K extends PlaceId>(which: K, items: ItemsOf<K>, visit: { turn: number }): Promise<Venue> => OPENERS[which]().then((opener) => opener({
    ...shared, items,
    rest: async () => { do await picture(); while (!visit.turn && (id || !handlers.quiet())) },
    // With the camera already at the gate there is nothing left to stop, unless there is somebody going in.
    together: () => (!visit.turn ? 1 : clock < length || venue ? 4 : 16),
    onShow: (index) => { if (visit.turn === turn) say({ index }) },
    onChoose: (index) => { if (visit.turn === turn) handlers.onChoose(which as VenueId, index) },
    onSay: (said) => { if (visit.turn === turn) say({ said }) },
  }))
  /** Made before anybody asks for them, one of each at most. */
  const expected = new Map<PlaceId, { items: unknown; venue: Promise<Venue>; turn: number }>()

  const open = <K extends PlaceId>(which: K, items: ItemsOf<K>, at: Gate): void => {
    if (id === which && !leaving) return
    if (id) { next = () => open(which, items, at); leave(); return }
    const me = (turn += 1)
    gate = at
    id = which
    clock = 0
    p[0].copy(camera.position)
    p[3].set(...gate.at)
    const away = p[0].distanceTo(p[3]), share = Math.min(1, away / 260)
    p[1].lerpVectors(p[0], p[3], 0.3).setY(p[0].y + Math.min(30, away * 0.06))
    p[2].set(...gate.from).multiplyScalar(share).add(p[3])
    look0.set(0, 0, -Math.min(away, 320)).applyQuaternion(camera.quaternion).add(p[0])
    look1.set(...gate.look)
    length = still ? 0.01 : Math.min(gate.within ?? 4.2, 1.9 + away / 520)
    state = { id: which, index: 0, count: items.length, inside: false }
    handlers.onVisit(state)
    const ready = expected.get(which), early = ready?.items === items ? ready : null, visit = early ?? { turn: 0 }
    visit.turn = me
    if (early) expected.delete(which)
    void (early?.venue ?? make(which, items, visit)).then((opened) => {
      if (me !== turn) { opened.dispose(); return }
      venue = opened
      opened.approach?.()
      pending = true
      void Promise.resolve(opened.whole).then(() => { if (me === turn) pending = false })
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
    open<K extends VenueId>(which: K, items: Items[K]): void { open<VenueId>(which, items, GATES[which]) },
    /** Into one of `doors.ts`, by the gate on the side one sees it from. */
    climb(which: Door['id'], at: Gate): void { open(which, NOTHING, at) },
    leave,
    /** Makes one before anybody asks for it, in the moments when nobody touches the city. */
    async expect<K extends PlaceId>(which: K, items: ItemsOf<K>): Promise<void> {
      if (expected.has(which) || id === which) return
      const visit = { turn: 0 }, venue = make(which, items, visit), one = Object.assign(visit, { items, venue })
      expected.set(which, one)
      // If it could not be, it is made again when somebody goes.
      await venue.then((made) => made.whole).catch(() => { if (expected.get(which) === one) expected.delete(which) })
    },
    get id(): PlaceId | null { return id },
    /** On the way to one that is still being made, or in it. */
    get coming(): boolean { return id !== null && (!venue || pending) },
    /** In the air towards one, or getting into it. */
    get onTheWay(): boolean { return id !== null && (clock < length || !venue || pending || !!venue.boarding) },
    /** What to draw instead of the city, once in. */
    get indoors(): THREE.Scene | null { return clock >= length ? (venue?.indoors ?? null) : null },
    go(step: number): void { if (venue && state && !leaving) venue.go(state.index + step) },
    turn(right: number, down: number): void { if (!leaving && clock >= length) venue?.turn(right, down) },
    /** Whether where one is there is closer and further away; if not, the wheel is for something else. */
    zoom(times: number): boolean { const on = !leaving && clock >= length && !!venue?.zoom; if (on) venue!.zoom!(times); return on },
    release(view = false): void { venue?.release(view) },
    press(right: number, up: number): void { if (!leaving && clock >= length) venue?.press(right, up) },
    over(right: number, up: number): boolean { return !leaving && clock >= length && !!venue?.over(right, up) },
    grab(right: number, up: number): boolean { return !leaving && clock >= length && !!venue?.grab?.(right, up) },
    pull(right: number, up: number): void { if (!leaving) venue?.pull?.(right, up) },
    key(key: string): boolean { return !leaving && clock >= length && !!venue?.key?.(key) },
    loose(key: string | null): void { venue?.loose?.(key) },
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
    dispose(): void {
      over = true
      turn += 1
      venue?.dispose()
      for (const { venue: one } of expected.values()) void one.then((made) => made.dispose(), () => {})
      expected.clear()
      venue = id = null
    },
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
