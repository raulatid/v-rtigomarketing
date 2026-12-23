/**
 * The figure of whoever is being told about: letters a metre and a half high
 * with milky fronts, standing on a black step. They come up through them one
 * after another while a lamp goes by, and the last ones go down first.
 */
import * as THREE from 'three'
import type { Kit } from './theatreActKit'
import type { Win } from './theatreCue'
import { Form, rounded, section } from './theatreForm'
import { word } from './theatreLetters'
import { FLOOR } from './theatreShader'

/** Metres: how high, how thick, and seconds to come up and to go down. */
const HIGH = 1.5, THICK = 0.3, UP = 0.8, DOWN = 0.2
/** The black step they stand on: what they count is read on its front. */
export const STEP = 0.42
export interface Place { /** Their left edge, or their middle. */ x: number; z: number; centred: boolean; /** The most they may take across. */ wide: number }

export function buildFigure(kit: Kit, win: Win, place: Place) {
  const uRise = { value: new THREE.Vector2(0, 0.9) }, uSweep = { value: new THREE.Vector4(-99, 0.7, FLOOR + STEP, HIGH) }
  const material = kit.solid({ colour: 0xb4b7bd, rough: 0.2, metal: 1 }, { colour: 0xfff8ee, rough: 0.35, glow: 1.55 }, { uRise, uSweep })
  const mesh = new THREE.Mesh(new THREE.BufferGeometry(), material), group = new THREE.Group()
  mesh.frustumCulled = false
  group.add(mesh)
  group.visible = false
  let width = 0, passing = 9, rise = 0
  /** Its pieces, one a turn: nothing of it takes a frame. */
  async function carve(breathe: () => Promise<void>): Promise<void> {
    const made = word(kit.type, win.figure), form = new Form()
    for (const step of made.steps) { step(); await breathe() }
    const em = Math.min(HIGH / made.high, place.wide / made.width), n = made.glyphs.length
    width = made.width * em
    for (const [i, { shapes, x, width: own, off }] of made.glyphs.entries()) {
      form.turn = n > 1 ? i / (n - 1) : 0
      for (const shape of shapes) form.solid(shape.map((ring) => ring.map(([a, b]): [number, number] => [(a + x) * em, b * em])), section(THICK, 0.03, 0.014, 3), [0, 0, 0])
      // What does not reach the ground stands on two thin rods.
      if (off > 0.05) for (const t of [0.4, 0.6]) form.solid([rounded(0.03, off * em + 0.06, 0.012, 2).map(([a, b]): [number, number] => [a + (x + own * t) * em, b + (off * em) / 2])], section(0.03, 0.006, 0.006, 1), [0, 0, THICK * 0.4])
      await breathe()
    }
    kit.keep(form.fill(mesh.geometry))
    uSweep.value.w = made.high * em
    group.position.set(place.centred ? place.x - width / 2 : place.x, FLOOR + STEP, place.z)
  }
  return {
    group, carve,
    get up(): number { return rise },
    /** Where the lamp that goes along them is now; null when it has gone by. */
    get passing(): number | null { return passing < 1.25 && rise > 0 ? group.position.x + ((passing - 0.1) / 1.0) * width : null },
    step(elapsed: number, wanted: boolean, still: boolean): void {
      if (wanted && rise === 0) passing = 0
      passing += elapsed
      rise = still ? (wanted ? 1 : 0) : Math.max(0, Math.min(1, rise + (wanted ? elapsed / UP : -elapsed / DOWN)))
      uRise.value.x = rise
      uSweep.value.x = still ? -99 : group.position.x - 1.2 + (passing / 1.1) * (width + 2.4)
      group.visible = rise > 0
    },
  }
}
export type Figure = ReturnType<typeof buildFigure>
