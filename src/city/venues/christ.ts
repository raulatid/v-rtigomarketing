/**
 * Up to the Christ of Monteagudo: from the roofs of Murcia over the vega to right before him, and round him as close as the chips in his face. He comes
 * made (`scripts/murcia-forms/`), one skin with the ball he stands on, and the Virgin of his pedestal with him; what he stands on is in
 * `christGround.ts`, his skin in `christShader.ts`, where one may stand in `christPlan.ts` and all that a lookout is in `lookout.ts`.
 */
import * as THREE from 'three'
import { gunzip } from '../format'
import { SCALE } from '../monteagudo'
import { PLACE } from '../monteagudoModel'
import { byTurns } from '../turns'
import { buildChristGround, FLARES } from './christGround'
import { AHEAD, CHRIST_VIEW, HEIGHTS } from './christPlan'
import { FIGURE_FRAGMENT, FIGURE_VERTEX, IRON_FRAGMENT, IRON_VERTEX } from './christShader'
import { FormPack, formPictures } from './formPack'
import { openLookout } from './lookout'
import type { OpenVenue } from './venue'

/** His files and the bytes of each, which is the stamp they are asked for with (`scripts/murcia-forms/pack.py` says them). */
export const FILES = {
  large: { pack: ['christ.bin.gz', 441518], form: ['christ-form.webp', 476832], light: ['christ-light.webp', 285932] },
  small: { pack: ['christ-small.bin.gz', 164569], form: ['christ-form-small.webp', 229300], light: ['christ-light-small.webp', 120822] },
} as const
/** Metres from him at which he takes over from the one that is seen from the city. */
const CHANGE = 460

/**
 * The iron he has round his head: sheaves of blades, each folded along its middle, wider at its end than at its root and cut to a point, one behind the
 * other from the middle one out. Counted and measured on a photograph from right before him: three large ones, whose end is all teeth, and two small ones
 * between them; behind, where the photographs from the back show them, a short one and two thin.
 */
interface Sheaf { blades: readonly number[]; apart: number; fan: number; half: number; fold: number }
const LARGE: Sheaf = { blades: [0.77, 0.93, 1.03, 0.90, 0.80], apart: 0.050, fan: 0.062, half: 0.052, fold: 0.030 }
const SMALL: Sheaf = { blades: [0.61, 0.80, 0.64], apart: 0.032, fan: 0.055, half: 0.036, fold: 0.022 }
/** Which of them, how far round from the top one, and how long and how wide it is for its shape. */
const SHEAVES = [[LARGE, 0, 1.05, 1], [LARGE, 1.57, 1.09, 0.95], [LARGE, -1.57, 1.09, 0.95], [SMALL, 0.84, 1.03, 1], [SMALL, -0.84, 1.03, 1], [SMALL, 2.25, 1.15, 0.5], [SMALL, -2.25, 1.15, 0.5], [SMALL, 3.14, 0.75, 1.1]] as const
/** Where they meet, behind the crown of his head, and how far back they lean. */
const KNOT = [0, 11.86, -0.34] as const, LEAN = 0.32
export function rays(): THREE.BufferGeometry {
  const position: number[] = [], index: number[] = [], up = [Math.cos(LEAN), -Math.sin(LEAN)] as const
  /** On the sheet: along the hour hand, aside from it, and out of it. */
  const put = (a: number, long: number, aside: number, out: number): number => {
    const x = Math.sin(a) * long + Math.cos(a) * aside, y = Math.cos(a) * long - Math.sin(a) * aside
    position.push(KNOT[0] + x, KNOT[1] + y * up[0] - out * up[1], KNOT[2] + y * up[1] + out * up[0])
    return position.length / 3 - 1
  }
  // Each side of each fold has its own points, so that its edges stay sharp. The two sheaves at his sides are one the other's reflection.
  for (const [{ blades, apart, fan, half, fold }, a, long, wide] of SHEAVES) blades.forEach((reach, i) => {
    const k = (i - (blades.length - 1) / 2) * (a < 0 ? -1 : 1), b = k * fan * wide, back = -0.016 * Math.abs(k), end = reach * long, neck = end - 0.10
    const at = (along: number, aside: number, out: number): number => put(a, Math.cos(b) * along - Math.sin(b) * aside, k * apart * wide + Math.sin(b) * along + Math.cos(b) * aside, back + out)
    for (const side of [1, -1]) {
      const w = side * half * wide, [root, foot, edge, ridge, crest, brink, tip] = [at(0, 0, fold), at(0, w * 0.5, 0), at(neck, w, 0), at(neck, 0, fold), at(neck, 0, fold), at(neck, w, 0), at(end, 0, 0)] as const
      for (const [p, q, r] of [[root, foot, edge], [root, edge, ridge], [crest, brink, tip]] as const) index.push(p, ...(side > 0 ? [q, r] : [r, q]))
    }
  })
  // The lightning rod, on the tallest: three sides are enough for it.
  const rod = [0, 1, 2].flatMap((i) => { const b = (i / 3) * Math.PI * 2, x = Math.sin(b) * 0.014, o = Math.cos(b) * 0.014; return [put(0, 0.95, x, o + 0.04), put(0, 1.36, x * 0.5, o * 0.5 + 0.04)] })
  for (let i = 0; i < 3; i += 1) { const j = (i + 1) % 3; index.push(rod[i * 2]!, rod[j * 2]!, rod[j * 2 + 1]!, rod[i * 2]!, rod[j * 2 + 1]!, rod[i * 2 + 1]!) }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  return geometry
}

export const openChrist: OpenVenue<never> = (host) => openLookout(host, async () => {
  const { shared, small, rest } = host, files = FILES[small ? 'small' : 'large'], url = ([name, stamp]: readonly [string, number]): string => `/city/${name}?v=${stamp}`
  // What stands under him is made while he comes.
  const [bytes, [form, light], ground] = await Promise.all([gunzip(url(files.pack)), formPictures([url(files.form), url(files.light)]), byTurns(buildChristGround(shared, host.scene.getObjectByName('horizon')), rest)])
  const pack = new FormPack(bytes), object = Object.assign(new THREE.Group(), { name: 'christ' }), him = new THREE.Group()
  him.position.set(PLACE.x, HEIGHTS.feet, PLACE.z)
  him.rotation.y = Math.atan2(AHEAD[0], AHEAD[1])
  him.updateMatrixWorld()
  const uTurn = { value: new THREE.Matrix3().setFromMatrix4(him.matrixWorld) }
  const skin = new THREE.ShaderMaterial({ uniforms: { ...shared, uForm: { value: form!.texture }, uLuz: { value: light!.texture }, uTurn }, vertexShader: FIGURE_VERTEX, fragmentShader: FIGURE_FRAGMENT })
  const iron = new THREE.ShaderMaterial({ uniforms: { ...shared, uTurn }, vertexShader: IRON_VERTEX, fragmentShader: IRON_FRAGMENT, side: THREE.DoubleSide })
  for (const { name } of pack.pieces) him.add(new THREE.Mesh(await byTurns(pack.geometry(name), rest), skin))
  him.add(new THREE.Mesh(rays(), iron))
  object.add(ground.object, him)
  return {
    object, pictures: [form!, light!], view: CHRIST_VIEW, afar: { foot: { x: PLACE.x, y: 0, z: PLACE.z }, scale: SCALE }, change: CHANGE, instead: ['monteagudo'],
    flares: FLARES, tint: [1, 0.885, 0.7],
    says: 'Ante el Cristo de Monteagudo, sobre su castillo, con la huerta nevada debajo y Murcia enfrente. Las flechas dan la vuelta, más y menos acercan y alejan, y Escape vuelve a la ciudad.',
    dispose() {
      ground.dispose()
      for (const one of him.children as THREE.Mesh[]) one.geometry.dispose()
      for (const one of [skin, iron, form!.texture, light!.texture]) one.dispose()
    },
  }
})
