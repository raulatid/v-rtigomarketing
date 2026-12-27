import type * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { buildMonteagudo } from '../monteagudo'
import { BRICK, CONCRETE, PLACE } from '../monteagudoModel'
import type { Shared } from '../materials'
import { atOnce } from '../turns'
import { buildChristGround, pools } from './christGround'
import { AHEAD, HEIGHTS } from './christPlan'

const made = ((): { object: THREE.Group; turns: number } => {
  const horizon = buildMonteagudo({} as Shared), all = { getObjectByName: (name: string) => (name === 'monteagudo' ? horizon : undefined) } as unknown as THREE.Object3D, work = buildChristGround({} as Shared, all)
  let turns = 0
  for (;;) { const step = work.next(); if (step.done) return { object: step.value.object, turns }; turns += 1 }
})()
const [near, rock] = made.object.children as [THREE.Mesh, THREE.Mesh], at = near.geometry.getAttribute('position'), face = near.geometry.getAttribute('aFace')

describe('what the Christ stands on', () => {
  it('is made in turns, whole, and with no point out of its place', () => {
    expect(made.turns).toBeGreaterThan(30)
    expect(at.count).toBeGreaterThan(12000)
    expect(at.count).toBeLessThan(40000)
    for (let i = 0; i < at.count; i += 1) {
      const far = Math.hypot(at.getX(i), at.getZ(i)), y = at.getY(i)
      expect(far < 360 && y > -5 && y < 126).toBe(true)
    }
  })
  it('turns its front to where he looks, and has brick and concrete up to under his feet', () => {
    let brick = 0, concrete = 0, top = 0
    for (let i = 0; i < at.count; i += 1) {
      const x = at.getX(i), y = at.getY(i), z = at.getZ(i), kind = Math.round(face.getW(i) * 127), ahead = x * AHEAD[0] + z * AHEAD[1], aside = Math.abs(x * AHEAD[1] - z * AHEAD[0])
      if (Math.hypot(x, z) > 5 || y < 110) continue
      if (kind === BRICK) brick += 1
      if (kind === CONCRETE) { concrete += 1; top = Math.max(top, y) }
      // What stands out in front, away from its corners, looks ahead.
      if (kind === CONCRETE && ahead > 3 && aside < 1.5 && y > 117.8 && y < 122.2) expect(face.getX(i) * AHEAD[0] + face.getZ(i) * AHEAD[1]).toBeGreaterThan(0.3)
    }
    expect(brick).toBeGreaterThan(500)
    expect(concrete).toBeGreaterThan(2000)
    expect(top).toBeCloseTo(HEIGHTS.top + 0.45, 1)
  })
  it('says what it is made of alike in the three corners of a triangle: the graphics card asks only the first', () => {
    const index = near.geometry.index!, kind = (i: number): number => Math.floor(face.getW(index.getX(i)) * 127 + 0.5)
    let odd = 0
    for (let i = 0; i < index.count; i += 3) if (kind(i) !== kind(i + 1) || kind(i) !== kind(i + 2)) odd += 1
    expect(odd).toBe(0)
  })
  it('takes only the crag from what the city has', () => {
    const [{ start, count }] = rock.geometry.groups as [{ start: number; count: number }], index = rock.geometry.index!
    expect(start).toBeGreaterThan(0)
    // After it, what is told from the city: the same with half the threads, crag and all.
    expect(index.count - start - count).toBeGreaterThan(count)
    expect(index.count - start - count).toBeLessThan((start + count) * 0.6)
    expect(Array.isArray(rock.material)).toBe(true)
  })
  it('lights the ground under each lamp and nowhere else', () => {
    const map = atOnce(pools([PLACE.x + 300, 5, PLACE.z - 200], [], 256)), spot = (x: number, z: number): number => map[Math.floor((z / 2400 + 0.5) * 256) * 256 + Math.floor((x / 2400 + 0.5) * 256)]!
    expect(spot(300, -200)).toBeGreaterThan(120)
    expect(spot(-300, 200)).toBe(0)
  })
})
