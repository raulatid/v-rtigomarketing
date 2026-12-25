/** Going into a building and coming back: the flight to its gate, the building's own show, and who listens to the hand. */
import * as THREE from 'three'
import { type Crossing, SHUTS } from '../crossing'
import type { Door } from '../extra'
import { nextPicture, whileUp } from '../shaders'
import { type Gate, GATES, type Items, type ItemsOf, type PlaceId, type Venue, type VenueHost, type VenueId } from './venue'

/** What the page needs to know: where the visitor is, and what is in front of them. */
export interface VisitState { id: PlaceId; index: number; count: number; /** Past the gate, with the show running. */ inside: boolean; /** At the gate, and it is not open yet. */ waiting?: boolean; /** What is in front, if the place says so itself (`onSay`). */ said?: string }

interface Shared extends Pick<VenueHost<never>, 'scene' | 'camera' | 'renderer' | 'materials' | 'shared' | 'data' | 'still' | 'small'> {
  /** `sendAll`, in `../arrivals.ts`. */
  warm(object: THREE.Object3D, turn: () => Promise<number>): Promise<void>
}
interface Handlers { /** Nobody is touching the city: a good moment to work. */ quiet(): boolean; /** Nobody would notice if the picture stood still for an instant for the sake of this one. */ spare(which: PlaceId): boolean; /** What hides the last of the way there, where it takes hiding: on a telephone. */ crossing?: Crossing | null; onVisit(state: VisitState | null): void; onChoose(id: VenueId, index: number): void; /** Back in the air, over this point of the ground. */ onOut(x: number, z: number, pace?: THREE.Vector3): void }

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

/** Seconds of the flight in which the camera has hardly moved yet, and nobody can tell that it stands still; and pieces that go in one picture. */
const SETS_OFF = 0.35, ONE_PICTURE = 4
/** Of the time the card takes from the flight, how much faster it goes until it has it back. */
const CATCHES_UP = 0.6
/** Milliseconds the doorway of a telephone waits at the most for the rest of a place that could be seen already: what is missing would stop it in one's face. */
const HOLDS = 900
/** Of the time that goes by behind it: whatever the place does to receive one is for when it is seen. */
const UNSEEN = 1e-4
/** Metres that one drifts past a gate with nobody to open it, at the most: past the last roofs there is nothing to see. */
const ADRIFT = 320
/** How many are kept ready for whoever may not come: each of them is a building in the memory of the card. And one more for a hand that is on it, for so many milliseconds. */
const KEPT = 2, LENT = 20_000
/** One being made, or made: `turn` is the visit it is for, 0 while there is none, or under it when nobody wants it any more. */
interface Making { items: unknown; venue: Promise<Venue>; turn: number }

export function createVisits(shared: Shared, handlers: Handlers) {
  const { camera, still } = shared
  let making: Making | null = null, over = false
  let id: PlaceId | null = null, venue: Venue | null = null, turn = 0, gate: Gate = GATES.cases
  /** How far one has drifted past the curve, and which way. */
  let ran = 0
  const onward = new THREE.Vector3()
  let clock = 0, length = 1, set = 0, leaving = false, pending = false, next: (() => void) | null = null, state: VisitState | null = null
  /** For this visit: a short flight that nothing new is drawn in, and all of it at once behind the doorway it ends at. */
  let quick: Crossing | null = null, there = 0
  const p = [0, 1, 2, 3].map(() => new THREE.Vector3()) as [THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3]
  const look0 = new THREE.Vector3(), look1 = new THREE.Vector3(), look = new THREE.Vector3()
  const curve = new THREE.CubicBezierCurve3(...p)
  const say = (change: Partial<VisitState>): void => { if (state) handlers.onVisit((state = { ...state, ...change })) }

  const out = (): void => {
    const [x, , z] = gate.look
    turn += 1
    // Whoever thinks better of it half way leaves it as it is, for the next time: what the card still has to finish waits for the gate.
    if (id && making && !venue && !expected.has(id)) {
      if (expected.size >= KEPT) lend(id)
      expected.set(id, Object.assign(making, { turn: 0 }))
    }
    making = null
    quick?.clear()
    handlers.crossing?.settle()
    quick = null
    const pace = venue?.pace
    venue?.dispose()
    venue = null
    id = state = null
    leaving = false
    handlers.onVisit(null)
    if (next) { const go = next; next = null; go() } else handlers.onOut(x, z, pace)
  }

  const picture = whileUp(nextPicture, () => over)
  /** Whoever waits for a moment to draw something for the first time. They are asked again in each picture, and are forgotten with the city. */
  const waiting = new Set<() => void>()
  const covered = (which: PlaceId, visit: Making): Promise<number> => new Promise((done, failed) => {
    const ask = (): void => {
      const mine = visit.turn === turn, some = visit.turn ? !(mine && quick) && clock < SETS_OFF : !id && handlers.spare(which)
      if (visit.turn < 0) failed(new Error('nobody came for it'))
      else if (some) done(ONE_PICTURE)
      // What is still missing once one is in goes a piece at a time: there it is seen.
      else if (mine && quick && state?.inside) done(1)
      else if (visit.turn && (!mine || (quick ? quick.shut : clock >= length))) done(Infinity)
      else { waiting.add(ask); return }
      waiting.delete(ask)
    }
    if (!over) ask()
  })
  const make = <K extends PlaceId>(which: K, items: ItemsOf<K>, visit: Making): Promise<Venue> => OPENERS[which]().then((opener) => opener({
    ...shared, items,
    // What the card has of one that nobody came for goes with it.
    warm: (object) => shared.warm(object, () => covered(which, visit)).catch((error: unknown) => { object.traverse((one) => (one as THREE.Mesh).geometry?.dispose()); throw error }),
    covered: () => covered(which, visit),
    rest: async () => { do await picture(); while (!visit.turn && (id || !handlers.quiet())) },
    // With the camera already at the gate there is nothing left to stop, unless there is somebody going in.
    together: () => (!visit.turn ? 1 : clock < length || venue ? 4 : 16),
    onShow: (index) => { if (visit.turn === turn) say({ index }) },
    onChoose: (index) => { if (visit.turn === turn) handlers.onChoose(which as VenueId, index) },
    onSay: (said) => { if (visit.turn === turn) say({ said }) },
  }))
  const begin = <K extends PlaceId>(which: K, items: ItemsOf<K>, turn: number): Making => { const one = { items, turn } as Making; one.venue = make(which, items, one); return one }
  /** Made before anybody asks for them, one of each at most. */
  const expected = new Map<PlaceId, Making>()
  /** The one more, for the hand that was on it: a hand passes over many. */
  let lent: { which: PlaceId; since: number } | null = null
  const giveBack = (): void => {
    const one = lent && expected.get(lent.which)
    if (one) {
      expected.delete(lent!.which)
      one.turn = -1
      void one.venue.then((made) => made.dispose(), () => {})
    }
    lent = null
  }
  const lend = (which: PlaceId): void => {
    if (lent?.which !== which) giveBack()
    lent = { which, since: performance.now() }
  }

  const open = <K extends PlaceId>(which: K, items: ItemsOf<K>, at: Gate): void => {
    if (id === which && !leaving) return
    if (id) { next = () => open(which, items, at); leave(); return }
    const me = (turn += 1)
    gate = at
    id = which
    clock = 0
    set = performance.now()
    p[0].copy(camera.position)
    p[3].set(...gate.at)
    const away = p[0].distanceTo(p[3]), share = Math.min(1, away / 260)
    p[1].lerpVectors(p[0], p[3], 0.3).setY(p[0].y + Math.min(30, away * 0.06))
    p[2].set(...gate.from).multiplyScalar(share).add(p[3])
    look0.set(0, 0, -Math.min(away, 320)).applyQuaternion(camera.quaternion).add(p[0])
    look1.set(...gate.look)
    ran = 0
    onward.copy(look1).sub(p[3]).normalize()
    // What is only passed on the way has no doors to go in by.
    quick = (!gate.drift && handlers.crossing) || null
    there = 0
    length = still ? 0.01 : quick ? Math.min(1.8, Math.max(1.2, 1 + away / 600)) : Math.min(gate.within ?? 4.2, 1.9 + away / 520)
    state = { id: which, index: 0, count: items.length, inside: false }
    handlers.onVisit(state)
    const ready = expected.get(which), early = ready?.items === items ? ready : null, visit = making = early ?? begin(which, items, me)
    visit.turn = me
    if (early) expected.delete(which)
    if (lent?.which === which) lent = null
    void visit.venue.then((opened) => {
      // Kept for later, or somebody else's already.
      if (visit.turn !== me) return
      if (me !== turn) { opened.dispose(); return }
      venue = opened
      making = null
      opened.approach?.()
      pending = true
      void Promise.resolve(opened.whole).then(() => { if (me === turn) pending = false })
      if (leaving) out()
    }).catch((error: unknown) => {
      if (over) return
      console.error('[city] the building did not open', error)
      if (making === visit) making = null
      // Nobody is given it again.
      for (const [name, one] of expected) if (one === visit) expected.delete(name)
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
    /** Makes one before anybody asks for it, in the moments when nobody touches the city: all but what waits for the gate. `touched`: a hand is on it. */
    expect<K extends PlaceId>(which: K, items: ItemsOf<K>, touched = false): void {
      if (lent?.which === which) { if (touched) lend(which); else lent = null }
      if (expected.has(which) || id === which) return
      if (touched) lend(which)
      else if (expected.size - Number(!!lent) >= KEPT) return
      const one = begin(which, items, 0)
      expected.set(which, one)
      // If it could not be, it is made again when somebody goes.
      one.venue.then((made) => made.whole).catch(() => { if (expected.get(which) === one) expected.delete(which) })
    },
    get id(): PlaceId | null { return id },
    /** On the way to one that is still being made, or in it. */
    get coming(): boolean { return id !== null && (!venue || pending) },
    /** Whatever changes in the picture now, nobody sees it change. */
    get hidden(): boolean { return !!quick?.shut },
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
      if (lent && performance.now() - lent.since > LENT) giveBack()
      for (const ask of waiting) ask()
      if (!id) return false
      if (clock < length || !venue) {
        const before = clock, late = (performance.now() - set) / 1000 - clock
        // Whatever it stood still for as it set off is made up on the way: one is there no later.
        clock = Math.min(length, clock + elapsed * (1 + CATCHES_UP * Math.min(1, Math.max(0, late * 4 - 0.4))))
        // The short one is still going when it gets there: it is through the door.
        const t = clock / length, ease = quick ? t * t * (2.5 - 1.5 * t) : t * t * t * (t * (t * 6 - 15) + 10), eye = Math.min(1, ease * 1.35)
        curve.getPoint(ease, camera.position)
        look.lerpVectors(look0, look1, eye * eye * (3 - 2 * eye))
        if (gate.drift && !still) {
          // It takes over as the curve lets go, so that nobody feels where the one ends.
          ran += gate.drift * t * t * (3 - 2 * t) * Math.max(0, 1 - ran / ADRIFT) * elapsed
          camera.position.addScaledVector(onward, ran)
          look.addScaledVector(onward, ran)
        }
        camera.lookAt(look)
        if (quick) { if ((!venue || pending) && clock >= length - SHUTS) quick.close() }
        else if (gate.drift && !still && !venue && clock >= length - SHUTS) handlers.crossing?.near()
        else if (before < length && clock >= length && (venue || !gate.drift || still)) say(venue ? { inside: true } : { waiting: true })
        return true
      }
      there ||= performance.now()
      handlers.crossing?.settle()
      const seen = state!.inside || !quick || quick.step(!pending || performance.now() - there > HOLDS)
      if (seen && !state!.inside && !leaving) say({ inside: true, waiting: false })
      venue.step(seen ? elapsed : UNSEEN, seconds)
      if (leaving && venue.left) out()
      return id !== null
    },
    /** The picture is on the canvas, and nobody has wiped it yet. */
    drawn(): void { venue?.drawn?.() },
    dispose(): void {
      over = true
      waiting.clear()
      quick = null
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
