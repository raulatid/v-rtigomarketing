/**
 * The Segura lit from within, as the city does it: a projector at the foot of
 * one pillar in three draws a line of colour up the wall, some hundred and forty
 * from the footbridge of the Malecón to Vistabella, and the mast takes the same
 * colour. The city changes it with the date; for Christmas, red and green.
 */
import * as THREE from 'three'
import type { Extra, ExtraHost } from './extra'
import { MAST } from './landmarks/riverPlan'
import { MIRROR } from './scenery'
import { type At, type Change, type Rgb, Trace, traceMaterial } from './trace'
import type { Turns } from './turns'

const RED: Rgb = [1.7, 0.1, 0.07], GREEN: Rgb = [0.07, 1.25, 0.25], ICE: Rgb = [0.8, 1, 1.4]
const mix = (a: At, b: At, t: number): At => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
const dim = (c: Rgb, by: number): Rgb => [c[0] * by, c[1] * by, c[2] * by]

export function* buildRiverLights({ lamps, shared, festive, still }: ExtraHost): Turns<Extra> {
  const object = Object.assign(new THREE.Group(), { name: 'river-lights' })
  // Whoever goes by under them has them closer (`venues/boatBanks.ts`).
  Object.assign(object.userData, { lamps })
  if (!festive) return { object }
  const trace = new Trace(420), glare = new Trace(420), mast = new Trace(420)
  /** From the foot up, one colour and then the other: a slow wave that goes down with the water. */
  const draw = (from: At, to: At, colour: Rgb, other: Rgb, across: number, on = trace): void => {
    const change = (by: number): Change => ({ to: dim(other, by), pace: still ? 0 : 0.32, phase: from[0] * -0.012, edge: 0.06 })
    // Brightest where the projector stands.
    on.line(from, mix(from, to, 0.45), colour, across, change(1))
    on.line(mix(from, to, 0.45), to, dim(colour, 0.6), across * 0.85, change(0.6))
    on.line(from, to, dim(colour, 0.3), across * 4.5, change(0.3))
    // The ripples would swallow a line this thin: the water is shown a broader one.
    glare.line(from, to, dim(colour, 1.6), across * 4, change(1.6))
    on.dot([from[0], from[1] + 0.15, from[2]], dim(colour, 0.7), across * 3.4, change(0.7))
  }
  for (const [i, [foot, head]] of lamps.entries()) {
    yield
    draw(foot, head, i % 2 ? RED : GREEN, i % 2 ? GREEN : RED, 0.95)
  }
  for (const side of [-0.75, 0.75]) draw([MAST[0] + side, MAST[1] + 0.4, MAST[2] + side], [MAST[0] + side, MAST[1] + 23, MAST[2] + side], GREEN, RED, 0.9, mast)
  mast.dot([MAST[0], MAST[1] + 28.8, MAST[2]], ICE, 2.6)
  yield
  const material = traceMaterial(shared, 0.02), lines = Object.assign(trace.build(material), { name: 'river-lines' }), shown = glare.build(material)
  for (const mesh of shown.children) {
    mesh.userData.mirrored = true
    mesh.layers.set(MIRROR)
  }
  object.add(lines, Object.assign(mast.build(material), { name: 'river-mast' }), shown)
  return { object }
}
