/**
 * The three buildings that open: the bullring with the clients, the Teatro de
 * Romea with the services and the Fuertes towers with the blog. The city flies
 * the camera to a building's gate (`visits.ts`); from there on the building
 * owns it, until it is asked to leave and brings it back to the gate.
 *
 * And those of `doors.ts`, as the belfry of the cathedral and the wheel, that open the same way and are none of them:
 * there is nothing to read in them, so they are in no menu and have no sign over them,
 * and their gates are not in `GATES` but on the side one comes from (`Door` in `../extra.ts`).
 */
import type * as THREE from 'three'
import type { BlogPost, CaseStudy, Service } from '../../content/types'
import type { CityData } from '../cityWorker'
import type { Materials, Shared } from '../materials'
import type { DoorId } from './doors'

export type VenueId = 'cases' | 'services' | 'blog'
/** Everywhere one can go into. */
export type PlaceId = VenueId | DoorId
export type Post = Pick<BlogPost, 'id' | 'title' | 'excerpt' | 'cover' | 'publishedAt'>
export interface Items { cases: readonly CaseStudy[]; services: readonly Service[]; blog: readonly Post[] }
/** What there is to see in each: nothing, in those of `doors.ts`. */
export type ItemsOf<K extends PlaceId> = K extends VenueId ? Items[K] : readonly never[]

export interface VenueHost<T> {
  items: readonly T[]
  /** The city's own scene: a building adds its pieces here and takes them away in `dispose`. */
  scene: THREE.Scene
  /** Stands at the gate when the building opens, looking at its `look`. */
  camera: THREE.PerspectiveCamera
  renderer: THREE.WebGLRenderer
  materials: Materials
  shared: Shared
  data: CityData
  /** Somebody asked their system for less motion: cuts and fades, no flights. */
  still: boolean
  /** A phone. */
  small: boolean
  /**
   * Sends every piece of this to the card, a little in each picture, as `covered` lets it. After its shaders are written and before anybody sees it.
   * `aloft`: it is seen from the air, and does not wait for the gate.
   */
  warm(object: THREE.Object3D, aloft?: boolean): Promise<void>
  /**
   * Until something may be drawn for the first time, and how many pieces of it. Writing a shader stops nobody, but the card finishes it
   * the first time it draws with it, and the picture stands still for as long: not in the air, on the way there.
   * `evenly`: in the air as well, one at a time, but for the last metres: there it is told none, 0, and has the gate to wait for.
   */
  covered(evenly?: boolean): Promise<number>
  /** Until the next picture; or, while nobody has asked for the building yet, until nobody is touching the city. */
  rest(): Promise<void>
  /** How many shaders to ask for at once: the closer to the gate, the more. */
  together(): number
  /** Another item is now the one in front. */
  onShow(index: number): void
  /** The one in front was pressed. */
  onChoose(index: number): void
  /** What is in front, told to whoever does not see it: for a place whose things are not in the page. */
  onSay?(text: string): void
}

export interface Venue {
  /** If it opens before all of it is made: when the rest is. */
  readonly whole?: Promise<void>
  /** There is somebody on the way: it may have been ready long before. */
  approach?(): void
  /** One is getting into it, or out: nothing else is to be made meanwhile. */
  readonly boarding?: boolean
  /** Drawn instead of the city when it is not null: indoors nobody pays for the streets. */
  readonly indoors: THREE.Scene | null
  /** Once a frame from the moment the camera is at the gate. */
  step(elapsed: number, seconds: number): void
  /** Arrows and keys: puts an item in front. Any whole number; it wraps round. */
  go(index: number): void
  /** A drag, in shares of the picture's height, right and down. */
  turn(right: number, down: number): void
  /** Two fingers, or the wheel: under one closer, over one further away. Without it, the wheel goes from one item to the next. */
  zoom?(times: number): void
  /** The hand lets go. `view`: only of the view, and another finger goes on holding what it has. */
  release(view?: boolean): void
  /** A press on a point of the picture, -1 to 1 both ways. */
  press(right: number, up: number): void
  /** Whether that point answers to a press. */
  over(right: number, up: number): boolean
  /** The hand comes down on a point: whether it closes on something there. From then on it is that what the hand moves (`pull`), and not the view. */
  grab?(right: number, up: number): boolean
  pull?(right: number, up: number): void
  /** A key, before anybody else has it: whether it was of any use here. */
  key?(key: string): boolean
  /** That key is up again, for what goes on for as long as it is down. `null`: all of them, nobody is at the keyboard any more. */
  loose?(key: string | null): void
  /** Starts the way out, short. */
  leave(): void
  /** The picture of this frame has just been drawn, and is still there to be copied. */
  drawn?(): void
  /** The camera is back at the gate. */
  readonly left: boolean
  /** Metres a second that it was still going then, over the city: whoever takes it up goes on from there. */
  readonly pace?: THREE.Vector3
  dispose(): void
}
export type OpenVenue<T> = (host: VenueHost<T>) => Promise<Venue>

export interface Gate {
  /** Where the camera arrives and what it looks at. */
  at: readonly [number, number, number]
  look: readonly [number, number, number]
  /** The way the last stretch comes from: seen from the gate, away from the building. */
  from: readonly [number, number, number]
  /** What answers to a press from the air: a round tower of air over the building. */
  spot: { x: number; z: number; radius: number; height: number }
  /** The colour of its searchlights, and of the word they light: deeper, or the night washes it out. */
  light: readonly [number, number, number]
  sign: readonly [number, number, number]
  /** Seconds of the flight there at most, for what is far and has to be got into soon. */
  within?: number
  /** Metres a second that one still goes on arriving, towards its `look`: for what is far beyond, and is only passed. It has no doors, and one never stands still there. */
  drift?: number
}
export const GATES: Record<VenueId, Gate> = {
  cases: { at: [482, 46, -18], look: [528, 2, -104.6], from: [-60, 50, 110], spot: { x: 528, z: -104.6, radius: 56, height: 16 }, light: [1, 0.6, 0.26], sign: [1, 0.5, 0.12] },
  services: { at: [-191.206, 2.35, -282.459], look: [-190.905, 3.5, -293.955], from: [-3, 80, 84], spot: { x: -190.5, z: -326, radius: 36, height: 20 }, light: [1, 0.42, 0.3], sign: [1, 0.24, 0.13] },
  blog: { at: [858, 50, -706], look: [905, 48, -785], from: [-90, 34, 120], spot: { x: 912, z: -788, radius: 46, height: 98 }, light: [0.24, 0.4, 1], sign: [0.2, 0.46, 1] },
}
