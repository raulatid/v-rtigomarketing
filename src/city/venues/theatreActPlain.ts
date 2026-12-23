/** Any service that has no part of its own: the house's mark in metal, turning slowly under four lamps. */
import * as THREE from 'three'
import { type Builder, land } from './theatreActKit'
import { section } from './theatreForm'
import { traced } from './theatreLetters'
import { FLOOR } from './theatreShader'

export const MARK = 'M33.7 13.6 7.7 39.4l4.7 3.4c92.3 67.2 193 82.8 292.7 45.5 30.2-11.3 63.8-30.1 85-47.4L354.1.2l-3.4 2.3c-37.9 26-78.1 42.2-118.4 47.7-19.1 2.6-39.4 2.9-58.5.7-26.4-3-52.3-10.2-77.5-21.7C79.3 21.5 62.2 11.4 49.9 1.8L47.5 0ZM34.5 99.7 168.6 399.5h62.5L365 99.7l-6 2.9c-20.4 10.2-45.7 20.3-65.4 26l-2.5.9-45.5 101.1-45.4 101.2-45.6-101.1L109.1 129.3l-1.7-.3c-13.6-2.4-43.2-14.2-69.4-27.7Z'
const SIZE = 4.8

export const plain: Builder = async (kit, _act, plan, breathe) => {
  const shapes = traced(MARK, [397, 400])
  await breathe()
  const mark = kit.carve(kit.solid({ colour: 0xc9ccd2, rough: 0.16, metal: 1 }, { colour: 0xe4e6ea, rough: 0.24, metal: 1 }), (form) => { for (const shape of shapes) form.solid(shape.map((ring) => ring.map(([x, y]): [number, number] => [x * SIZE, y * SIZE])), section(0.7, 0.05, 0.05, 4), [0, 0.02, -0.35], true) })
  const group = new THREE.Group(), z = -35.8
  group.add(mark)
  group.position.set(plan.x, FLOOR, z)
  group.scale.setScalar(plan.size)
  return {
    group,
    look: {
      top: [1.7, 1.75, 1.9], left: [0.9, 1.1, 1.6], right: [2.6, 2.3, 1.9], hall: [0.02, 0.011, 0.006], key: [1.1, 1.05, 1.0], aim: [plan.x, 3.6, z],
      behind: ([[-3.6, -1.2], [-1.3, -0.5], [1.3, 0.5], [3.6, 1.2]] as const).map(([from, to]) => ({ at: [plan.x + from, 9.2, -39.6] as const, to: [plan.x + to, FLOOR, -34] as const, colour: [0.85, 0.92, 1.1] as const, open: 5.4, ray: 0.034, follows: 0.6 })) as never,
      wash: [0.035, 0.045, 0.075], washAt: [plan.x, 4.4, 5, 5], house: [0.7, 0.7, 0.8],
    },
    enter(place) { mark.position.y = -(SIZE + 0.6) * (1 - land(place)) },
    step({ seconds, hand }) { group.rotation.y = -0.22 + 0.12 * Math.sin(seconds * 0.35) + hand.on * hand.x * 0.2 },
    dispose() {},
  }
}
