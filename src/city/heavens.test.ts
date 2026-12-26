import { Box3, type BufferAttribute, Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import { flash } from './heavensSky'
import { sculptPlane, sculptTeam } from './heavensTeam'
import { moonAge } from './moon'

describe('the sky over Murcia', () => {
  it('has tonight\'s moon', () => {
    // Full on Christmas Eve of 2026, new on the 7th of January.
    expect(moonAge(new Date('2026-12-24T01:28:00Z'))).toBeCloseTo(0.5, 1)
    const january = moonAge(new Date('2027-01-07T20:24:00Z'))
    expect(Math.min(january, 1 - january)).toBeLessThan(0.03)
  })

  it('never flashes more than twice in a second', () => {
    for (const gap of [0, 0.55, 0.9]) {
      let peaks = 0
      for (let t = 0.01; t < 4; t += 0.01) {
        const now = flash(t, gap, 0.9)
        if (now > flash(t - 0.01, gap, 0.9) && now >= flash(t + 0.01, gap, 0.9)) peaks += 1
        expect(now).toBeLessThan(1.1)
      }
      expect(peaks).toBeLessThanOrEqual(2)
    }
  })

  it('keeps to its triangles', () => {
    const { geometry, whole } = sculptTeam(), most = geometry.index!.count
    expect(whole / 3 + sculptPlane().index!.count / 3).toBeLessThan(24_000)
    expect((most - whole) / 3).toBeLessThan(5_600)
  })

  it('is as large near as it is far away', () => {
    const { geometry, whole } = sculptTeam(), { position, aRig } = geometry.attributes, index = geometry.index!
    // Of each flying thing and each limb, the box that holds it.
    const boxes = [0, whole].map((from) => {
      const of = new Map<string, Box3>(), p = new Vector3()
      for (let i = from; i < (from ? index.count : whole); i += 1) {
        const v = index.getX(i), key = [aRig!.getX(v), aRig!.getY(v), aRig!.getZ(v)].join()
        of.set(key, (of.get(key) ?? new Box3()).expandByPoint(p.fromBufferAttribute(position as BufferAttribute, v)))
      }
      return of
    })
    expect([...boxes[1]!.keys()].sort()).toEqual([...boxes[0]!.keys()].sort())
    for (const [key, box] of boxes[1]!) {
      const { min, max } = boxes[0]!.get(key)!
      expect(Math.max(box.min.distanceTo(min), box.max.distanceTo(max)), key).toBeLessThan(0.12)
    }
  })
})
