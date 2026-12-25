import { describe, expect, it } from 'vitest'
import { Clay } from './belfryClay'
import { MADE } from './craftShader'
import { CRAFT } from './heliPad'
import { skin } from './heliShape'
import { GRIP, HELI, layHelicopter, LEVER_TOP, STICK_FOOT } from './heliCraft'

const solid = new Clay(), panes = new Clay()
for (const work = layHelicopter(solid, panes, true); !work.next().done;);
const { position, index, kind } = solid as unknown as { position: number[]; index: number[]; kind: number[] }
const HOME = { [HELI.stick]: STICK_FOOT, [HELI.lever]: LEVER_TOP } as Record<number, readonly number[]>
/** Where a corner is once each piece is in its place; what turns outside is left out. */
const corner = (i: number): number[] | null => { const part = kind[i * 4 + 2]! % 32, home = HOME[part] ?? [0, 0, 0]; return part === HELI.rotor || part === HELI.fan ? null : [0, 1, 2].map((k) => position[i * 3 + k]! + home[k]!) }
/** Metres from the eyes of whoever flies to the first thing that is not glass: `right` and `up`, in degrees. */
const sees = (right: number, up: number): number => {
  const a = (right * Math.PI) / 180, b = (up * Math.PI) / 180, d = [Math.cos(a) * Math.cos(b), Math.sin(b), Math.sin(a) * Math.cos(b)], o = CRAFT.eyes
  let near = Infinity
  for (let i = 0; i < index.length; i += 3) {
    const [p, q, r] = [corner(index[i]!), corner(index[i + 1]!), corner(index[i + 2]!)]
    if (!p || !q || !r) continue
    const e = q.map((c, k) => c - p[k]!), f = r.map((c, k) => c - p[k]!), h = [d[1]! * f[2]! - d[2]! * f[1]!, d[2]! * f[0]! - d[0]! * f[2]!, d[0]! * f[1]! - d[1]! * f[0]!], det = e[0]! * h[0]! + e[1]! * h[1]! + e[2]! * h[2]!
    if (Math.abs(det) < 1e-12) continue
    const s = o.map((c, k) => c - p[k]!), u = (s[0]! * h[0]! + s[1]! * h[1]! + s[2]! * h[2]!) / det
    if (u < 0 || u > 1) continue
    const w = [s[1]! * e[2]! - s[2]! * e[1]!, s[2]! * e[0]! - s[0]! * e[2]!, s[0]! * e[1]! - s[1]! * e[0]!], v = (d[0]! * w[0]! + d[1]! * w[1]! + d[2]! * w[2]!) / det
    if (v < 0 || u + v > 1) continue
    const t = (f[0]! * w[0]! + f[1]! * w[1]! + f[2]! * w[2]!) / det
    if (t > 0.01) near = Math.min(near, t)
  }
  return near
}

describe('the helicopter', () => {
  it('is made of points that exist, and of no more than a telephone can carry', () => {
    expect(position.every(Number.isFinite)).toBe(true)
    expect(solid.triangles).toBeLessThan(70000)
  })
  it('stands on its skids', () => { let low = 0; for (let i = 1; i < position.length; i += 3) low = Math.min(low, position[i]!); expect(low).toBeCloseTo(-CRAFT.stands, 1) })
  it('lets whoever flies it see out: ahead, to the door and over the head', () => {
    for (const [right, up] of [[0, 0], [0, -10], [-12, 0], [15, 5], [35, 0], [85, -10]] as const) expect(sees(right, up)).toBeGreaterThan(9)
  })
  it('has nothing of its cabin sticking out through its skin', () => {
    // Cloth, leather, screens and rubber are all within; the skin itself, what it stands on and what turns are not.
    const out: string[] = []
    for (let i = 0; i < position.length / 3; i += 1) {
      const p = corner(i), made = kind[i * 4 + 1]!
      if (!p || ![MADE.cloth, MADE.leather, MADE.screen, MADE.dial].includes(made as never) || p[0]! < -1.9 || p[0]! > 2.3) continue
      const [x, y, z] = p as [number, number, number]
      // The string of the skin at that height, and how wide it is there.
      let wide = 0, off = Infinity
      for (let t = 0; t <= 1; t += 0.002) { const q = skin(x + Math.max(0, Math.sin(Math.PI * (t - 0.5))) * 0.3 * Math.max(0, Math.min(1, (x - 0.55) / 0.9)), t, 1), miss = Math.abs(q[1] - y); if (miss < off) { off = miss; wide = off < 0.06 ? q[2] : 0 } }
      if (Math.abs(z) > wide + 0.03) out.push(`${made} ${x.toFixed(2)} ${y.toFixed(2)} ${z.toFixed(2)} > ${wide.toFixed(2)}`)
    }
    expect(out.slice(0, 6)).toEqual([])
  })
  it('has nothing closer to the eyes than a hand', () => { for (let i = 0; i < position.length / 3; i += 1) { const p = corner(i); if (p) expect(Math.hypot(...p.map((c, k) => c - CRAFT.eyes[k]!))).toBeGreaterThan(0.2) } })
  it('has its stick and its lever where the hand and the eyes reach', () => {
    for (const at of [GRIP, LEVER_TOP]) { const [x, y, z] = at.map((c, k) => c - CRAFT.eyes[k]!) as [number, number, number]; expect(Math.hypot(x, y, z)).toBeLessThan(0.85); expect(Math.atan2(-y, x)).toBeLessThan(0.70); expect(Math.abs(Math.atan2(z, x))).toBeLessThan(0.38) }
  })
})
