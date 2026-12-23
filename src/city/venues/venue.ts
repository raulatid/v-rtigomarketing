/**
 * The three buildings that open: the bullring with the clients, the Teatro de
 * Romea with the services and the Fuertes towers with the blog. The city flies
 * the camera to a building's gate (`visits.ts`); from there on the building
 * owns it, until it is asked to leave and brings it back to the gate.
 */
import type * as THREE from 'three'
import type { BlogPost, CaseStudy, Service } from '../../content/types'
import type { CityData } from '../cityWorker'
import type { Materials, Shared } from '../materials'

export type VenueId = 'cases' | 'services' | 'blog'
export type Post = Pick<BlogPost, 'id' | 'title' | 'excerpt' | 'cover' | 'publishedAt'>
export interface Items { cases: readonly CaseStudy[]; services: readonly Service[]; blog: readonly Post[] }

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
  /** Sends every piece of this to the card, a little in each picture. After its shaders are written and before anybody sees it. */
  warm(object: THREE.Object3D): Promise<void>
  /** Until the next picture; or, while nobody has asked for the building yet, until nobody is touching the city. */
  rest(): Promise<void>
  /** How many shaders to ask for at once: the closer to the gate, the more. */
  together(): number
  /** Another item is now the one in front. */
  onShow(index: number): void
  /** The one in front was pressed. */
  onChoose(index: number): void
}

export interface Venue {
  /** Drawn instead of the city when it is not null: indoors nobody pays for the streets. */
  readonly indoors: THREE.Scene | null
  /** Once a frame from the moment the camera is at the gate. */
  step(elapsed: number, seconds: number): void
  /** Arrows and keys: puts an item in front. Any whole number; it wraps round. */
  go(index: number): void
  /** A drag, in shares of the picture's height, right and down. */
  turn(right: number, down: number): void
  /** The hand lets go. */
  release(): void
  /** A press on a point of the picture, -1 to 1 both ways. */
  press(right: number, up: number): void
  /** Whether that point answers to a press. */
  over(right: number, up: number): boolean
  /** Starts the way out, short. */
  leave(): void
  /** The camera is back at the gate. */
  readonly left: boolean
  dispose(): void
}
export type OpenVenue<T> = (host: VenueHost<T>) => Promise<Venue>

interface Gate {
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
}
export const GATES: Record<VenueId, Gate> = {
  cases: { at: [482, 46, -18], look: [528, 2, -104.6], from: [-60, 50, 110], spot: { x: 528, z: -104.6, radius: 56, height: 16 }, light: [1, 0.6, 0.26], sign: [1, 0.5, 0.12] },
  services: { at: [-191.206, 2.35, -282.459], look: [-190.905, 3.5, -293.955], from: [-3, 80, 84], spot: { x: -190.5, z: -326, radius: 36, height: 20 }, light: [1, 0.42, 0.3], sign: [1, 0.24, 0.13] },
  blog: { at: [858, 50, -706], look: [905, 48, -785], from: [-90, 34, 120], spot: { x: 912, z: -788, radius: 46, height: 98 }, light: [0.24, 0.4, 1], sign: [0.2, 0.46, 1] },
}
