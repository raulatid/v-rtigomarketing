import { Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import { grow } from './crownsGrow'
import { reach } from './trees'

const smooth = (a: number, b: number, x: number): number => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t) }

describe('the trees near the eye', () => {
  // Each is looked for in the picture as a ball round its middle: a leaf out of it would come in late, from one side.
  it('has every tree inside the ball it is looked for as, slim or wide, with all its leaves or a third', () => {
    grow().forEach((tree, kind) => {
      const { position, aPart, aCard } = tree.near.attributes, p = new Vector3()
      for (const [across, tall] of [[1, 1], [1.35, 0.8], [0.75, 1.25]] as const) for (const keep of [1, 0.34]) {
        const r = tree.radius * across, h = (tree.crowned ? 13 : tree.height) * tall
        let far = 0
        for (let i = 0; i < position!.count; i += 1) {
          // As in `crownsShader.ts`. What faces the eye is as wide as a bulb.
          if (Math.round(aPart!.getX(i)) % 8 > 3) continue
          const top = aPart!.getZ(i) > 1.5, sway = Math.min(1, aPart!.getZ(i) - (top ? 2 : 0)), bulge = kind === 1 ? 1 : 1 + 0.13 * sway, rank = aCard!.getW(i)
          const wide = rank < 0 ? 0 : smooth(0, 0.12 * keep, keep - rank * 0.999) * (kind === 1 ? 0.8 / Math.sqrt(keep) + 0.2 : 0.92 / Math.sqrt(keep) + 0.08) - 1
          p.set(position!.getX(i) + aCard!.getX(i) * wide, position!.getY(i) + aCard!.getY(i) * wide, position!.getZ(i) + aCard!.getZ(i) * wide)
          far = Math.max(far, Math.hypot(p.x * r * bulge, p.z * r * bulge, top ? p.y * r + h / 2 : (p.y - 0.5) * h))
        }
        const ball = reach(tree, r, h)
        expect(ball, `${kind} ${across} ${keep}`).toBeGreaterThan(far)
        expect(ball, `${kind} ${across} ${keep}`).toBeLessThan(far * 1.6)
      }
    })
  })
})
