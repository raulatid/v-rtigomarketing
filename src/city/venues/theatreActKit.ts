/** What the acts are made with: their materials, the light that all of them share, and what the stage asks of each. */
import * as THREE from 'three'
import type { Materials } from '../materials'
import { type Colour, handOverPicture } from '../shape'
import type { Type } from './board'
import { LINES, PHONE_FRAGMENT, PHONE_VERTEX, RIG, SOLID_FRAGMENT, SOLID_VERTEX } from './theatreActShader'
import type { Act } from './theatreCue'
import { Form } from './theatreForm'

type Spot = readonly [number, number, number]
/** A lamp behind the object: where it hangs, where it looks, half its opening in degrees and how much of its ray is seen. */
export interface Lamp { at: Spot; to: Spot; colour: Colour; open: number; ray: number; /** How much it turns towards the hand. */ follows?: number }
/** How an act is lit. */
export interface Look {
  top: Colour
  left: Colour
  right: Colour
  hall: Colour
  /** The key, from over the stalls, and where it looks. */
  key: Colour
  aim: Spot
  behind: readonly [Lamp, Lamp, Lamp, Lamp]
  /** The wash on the cloth at the back, its middle and its reach. */
  wash: Colour
  washAt: readonly [number, number, number, number]
  /** What of all this gets to the house. */
  house: Colour
}
export interface Moment {
  seconds: number
  elapsed: number
  /** Seconds that it has been in its place. */
  since: number
  /** Where the hand is, -1 to 1 from the middle of the object, and how much it is there. */
  hand: { x: number; y: number; on: number }
}
/** One act's object. */
export interface Prop {
  group: THREE.Group
  look: Look
  /** Its lit face, if it has one: what it leaves on everything round it. */
  pane?: { at: THREE.Vector3; to: THREE.Vector3; half: THREE.Vector2; colour: THREE.Vector3 }
  /** From 0, out of sight, to 1, in its place, by whatever machinery it uses. */
  enter(place: number): void
  step(moment: Moment): void
  dispose(): void
}
export interface Plan { upright: boolean; /** The middle of the object, and its share of its full size. */ x: number; size: number }
export interface Skin { colour: number; rough: number; metal?: number; glow?: number }

/** The city outside, for whoever wants a piece of it. */
export interface City { scene: THREE.Scene; materials: Materials }

export function createKit(renderer: THREE.WebGLRenderer, noise: { value: THREE.Texture | null }, type: Type, city: City) {
  const vectors = (): THREE.Vector3[] => Array.from({ length: RIG }, () => new THREE.Vector3())
  const air = {
    uTime: { value: 0 }, uBelow: { value: 0 }, uNoise: noise, uHeight: { value: 900 }, uHouse: { value: 0 },
    uLampAt: { value: vectors() }, uLampTo: { value: vectors() }, uLampColour: { value: vectors() }, uLampCone: { value: Array.from({ length: RIG }, () => new THREE.Vector2(0.99, 0.98)) }, uRayShape: { value: Array.from({ length: RIG }, () => new THREE.Vector4()) },
    uTop: { value: new THREE.Vector3() }, uLeft: { value: new THREE.Vector3() }, uRight: { value: new THREE.Vector3() }, uHall: { value: new THREE.Vector3() },
    uPaneAt: { value: new THREE.Vector3(0, 4, -36) }, uPaneTo: { value: new THREE.Vector3(0, 0, 1) }, uPaneHalf: { value: new THREE.Vector2(1, 1) }, uPaneColour: { value: new THREE.Vector3() },
    uWash: { value: new THREE.Vector3() }, uWashAt: { value: new THREE.Vector4(0, 4, 4, 4) },
  }
  const made: { dispose(): void }[] = [], prints: THREE.Texture[] = []
  const keep = <T extends { dispose(): void }>(one: T): T => { made.push(one); return one }
  const linear = (hex: number): THREE.Vector3 => { const { r, g, b } = new THREE.Color(hex); return new THREE.Vector3(r, g, b) }
  const own = (vertexShader: string, fragmentShader: string, uniforms: Record<string, THREE.IUniform>, more: THREE.ShaderMaterialParameters = {}): THREE.ShaderMaterial => keep(new THREE.ShaderMaterial({ ...more, uniforms: { ...air, ...uniforms }, vertexShader, fragmentShader }))
  return {
    air, renderer, type, city, own, keep,
    /** Every picture made for the acts: the card takes them before anybody looks. */
    prints,
    /** A solid finish, and another for the faces of what is cut out of a plate. */
    solid(side: Skin, face: Skin = side, { brushed = false, ...uniforms }: { brushed?: boolean } & Record<string, unknown> = {}): THREE.ShaderMaterial {
      const letters = 'uRise' in uniforms
      return own(SOLID_VERTEX, SOLID_FRAGMENT, {
        uColour: { value: linear(side.colour) }, uSkin: { value: new THREE.Vector3(side.rough, side.metal ?? 0, side.glow ?? 0) },
        uFaceColour: { value: linear(face.colour) }, uFaceSkin: { value: new THREE.Vector3(face.rough, face.metal ?? 0, face.glow ?? 0) },
        ...(uniforms as Record<string, THREE.IUniform>),
      }, { defines: { ...(brushed && { BRUSHED: '' }), ...(letters && { LETTERS: '' }) } })
    },
    phone: (uniforms: Record<string, THREE.IUniform>): THREE.ShaderMaterial => own(PHONE_VERTEX, PHONE_FRAGMENT, { uLine: { value: Array.from({ length: LINES }, () => new THREE.Vector4()) }, uWritten: { value: 0 }, uLit: { value: 1 }, ...uniforms }),
    carve(material: THREE.Material, work: (form: Form) => void): THREE.Mesh {
      const form = new Form()
      work(form)
      const mesh = new THREE.Mesh(keep(form.fill()), material)
      mesh.frustumCulled = false
      return mesh
    },
    /** A picture of the site's own, decoded. */
    async image(src: string): Promise<HTMLImageElement> {
      const image = new Image()
      image.src = src
      await image.decode()
      return image
    },
    texture(source: HTMLCanvasElement): THREE.CanvasTexture {
      const texture = keep(handOverPicture(new THREE.CanvasTexture(source)))
      texture.colorSpace = THREE.SRGBColorSpace
      texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy())
      prints.push(texture)
      return texture
    },
    dispose(): void { made.forEach((one) => one.dispose()) },
  }
}
export type Kit = ReturnType<typeof createKit>
/** Builds an act's object, letting frames go by between its pieces. */
export type Builder = (kit: Kit, act: Act, plan: Plan, breathe: () => Promise<void>) => Promise<Prop>

export const ease = (t: number): number => { const c = Math.max(0, Math.min(1, t)); return c * c * (3 - 2 * c) }
/** Fast at first and soft to arrive: how something heavy is brought to its mark. */
export const land = (t: number): number => 1 - (1 - Math.max(0, Math.min(1, t))) ** 3
