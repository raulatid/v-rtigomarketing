/**
 * The Segura lit from within, as the city does it: a projector at the foot of
 * one pillar in three draws a line of colour up the wall, some hundred and forty
 * from the footbridge of the Malecón to Vistabella, and the mast takes the same
 * colour. The city changes it with the date; for Christmas, red and green.
 */
import * as THREE from 'three'
import type { Extra, ExtraHost } from './extra'
import { crossed, MAST, shores } from './landmarks/riverside'
import { MIRROR, within } from './scenery'
import { type At, type Change, type Rgb, Trace, traceMaterial } from './trace'
import type { Turns } from './turns'

const RED: Rgb = [1.7, 0.1, 0.07], GREEN: Rgb = [0.07, 1.25, 0.25], ICE: Rgb = [0.8, 1, 1.4]
const WEST = -384, EAST = 945, APART = 19
/** Where to look for a bridge: against one, a line of light would be cut in two by its stone. */
const CLEAR: readonly (readonly [number, number])[] = [[0, 0], [3.5, 0], [-3.5, 0], [0, 3.5], [0, -3.5]]
const mix = (a: At, b: At, t: number): At => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
const dim = (c: Rgb, by: number): Rgb => [c[0] * by, c[1] * by, c[2] * by]

export function* buildRiverLights({ data, shared, festive, still }: ExtraHost): Turns<Extra> {
  const object = new THREE.Group()
  if (!festive) return { object }
  const trace = new Trace(420), glare = new Trace(420), { river, decks } = data.index
  /** From the foot up, one colour and then the other: a slow wave that goes down with the water. */
  const draw = (from: At, to: At, colour: Rgb, other: Rgb, across: number): void => {
    const change = (by: number): Change => ({ to: dim(other, by), pace: still ? 0 : 0.32, phase: from[0] * -0.012, edge: 0.06 })
    // Brightest where the projector stands.
    trace.line(from, mix(from, to, 0.45), colour, across, change(1))
    trace.line(mix(from, to, 0.45), to, dim(colour, 0.6), across * 0.85, change(0.6))
    trace.line(from, to, dim(colour, 0.3), across * 4.5, change(0.3))
    // The ripples would swallow a line this thin: the water is shown a broader one.
    glare.line(from, to, dim(colour, 1.6), across * 4, change(1.6))
    trace.dot([from[0], from[1] + 0.15, from[2]], dim(colour, 0.7), across * 3.4, change(0.7))
  }
  const isDeck = (x: number, z: number): boolean => crossed(x, z) || within(decks, x, z)
  let walked = APART, last: At | null = null, count = 0
  for (const { pillars } of shores(river[0]!.slice(0, -1), isDeck)) for (const [foot, head] of pillars) {
    yield
    if (last) walked += Math.hypot(foot[0] - last[0], foot[2] - last[2])
    last = foot
    if (walked < APART || foot[0] < WEST || foot[0] > EAST || CLEAR.some(([x, z]) => isDeck(head[0] + x, head[2] + z) || isDeck(foot[0] + x, foot[2] + z))) continue
    walked = 0
    count += 1
    if (count % 2) draw(foot, head, GREEN, RED, 0.95)
    else draw(foot, head, RED, GREEN, 0.95)
  }
  for (const side of [-0.75, 0.75]) draw([MAST[0] + side, MAST[1] + 0.4, MAST[2] + side], [MAST[0] + side, MAST[1] + 23, MAST[2] + side], GREEN, RED, 0.9)
  trace.dot([MAST[0], MAST[1] + 28.8, MAST[2]], ICE, 2.6)
  yield
  const material = traceMaterial(shared, 0.02), lines = trace.build(material), shown = glare.build(material)
  for (const mesh of shown.children) {
    mesh.userData.mirrored = true
    mesh.layers.set(MIRROR)
  }
  object.add(lines, shown)
  return { object }
}
