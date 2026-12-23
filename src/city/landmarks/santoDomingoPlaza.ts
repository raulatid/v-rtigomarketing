/**
 * What stands in the square of Santo Domingo all year: the planters with their
 * long benches, the florist's and the news stand, the pergola with its wall of
 * pots round the great fig, the people of bronze and the lanterns on the walls.
 */
import { boss, statue } from './carving'
import { IRON, type Mason, paint, type Paint, type Point, sides } from './mason'
import { inset } from './roofs'
import { lantern } from './santoDomingoChapel'
import { closer, Frame, type Local } from './santoDomingoKit'
import { BEDS, BUST, GROUP, GROVE, KIOSKS, LANTERNS, onGrove, PERGOLA } from './santoDomingoPlan'
import { sweep } from './squares'

const CONCRETE = paint(0xa39d92), STONE = paint(0xb4aa98), WOOD = paint(0x6b4226, 'wood'), SOIL = paint(0x2c2118, 'plaster'), BRONZE = paint(0x3f4a3c, 'metal'), BOTTLE = paint(0x15291f, 'lacquer'), BLACK = paint(0x191c1d, 'metal'), STEEL = paint(0x59605f, 'metal'), CLAY = paint(0xa4502f, 'plaster')
const LEAVES = [paint(0x2e5426, 'leaf'), paint(0x3d6430, 'leaf'), paint(0x223f22, 'leaf')], RED = paint(0xb3121c, 'leaf'), WHITE = paint(0xe8e4da, 'leaf'), PINK = paint(0xc8527a, 'leaf'), YELLOW = paint(0xd9a21c, 'leaf')
const COVERS = [0xb02a2a, 0xe2c23a, 0x2d5c94, 0xe6e1d6, 0x2f7f55, 0xd27a2b, 0xdad4c4].map((hex) => paint(hex, 'plaster'))
const WARM = paint(0x8f5a2a, 'glow'), LAMP = paint(0xffd9a0, 'glow'), SIT: Local = [0, 0.33, 0.944], LOW_FLOOD = { colour: [0.62, 0.44, 0.25], from: [0], reach: 5 } as const

/** A mound of flowers or leaves. Those in the ground or in a pot show nothing of what is under their widest; `level` is how flat their tops say they are, and so how much snow they take: what stands under a roof, none. */
function mound(m: Mason, at: Local, r: number, h: number, p: Paint, n = 6, sunk = false, level = 0.42): void {
  const [u, y, d] = at, turn = m.random() * 6.28, rough = Array.from({ length: n }, () => 0.85 + 0.3 * m.random()), low = sunk ? 0.3 : 0.5
  const on = (k: number, q: number, up: number): Local => { const a = turn + (k / n) * Math.PI * 2; return [u + Math.cos(a) * r * q * rough[k % n]!, y + h * up, d + Math.sin(a) * r * q * rough[k % n]!] }
  const out = (k: number, up: number): Local => { const a = turn + (k / n) * Math.PI * 2, c = Math.sqrt(1 - up * up); return [Math.cos(a) * c, up, Math.sin(a) * c] }
  for (let k = 0; k < n; k += 1) {
    if (!sunk) m.quad(on(k + 1, 0.86, 0), on(k, 0.86, 0), on(k, 1, 0.5), on(k + 1, 1, 0.5), p, m.random(), 0.7, [out(k + 1, 0), out(k, 0), out(k, 0.3), out(k + 1, 0.3)])
    m.quad(on(k + 1, 1, low), on(k, 1, low), on(k, 0.62, 0.9), on(k + 1, 0.62, 0.9), p, m.random(), 0.95, [out(k + 1, 0.3), out(k, 0.3), out(k, level), out(k + 1, level)])
  }
  // Its top, two sides to each piece.
  for (let k = 0; k < n; k += 2) m.quad(on(Math.min(k + 2, n), 0.62, 0.9), on(k + 1, 0.62, 0.9), on(k, 0.62, 0.9), [u, y + h * 1.05, d], p, m.random(), 1, [out(k + 2, level), out(k + 1, level), out(k, level), [0, level, Math.sqrt(1 - level * level)]])
}

export function plaza(m: Mason): void {
  m.weather = null
  m.flood = LOW_FLOOD
  BEDS.forEach((ring, i) => bed(m, ring, i))
  KIOSKS.forEach((one) => kiosk(m, one))
  pergola(m)
  people(m)
  for (const [x, z, nx, nz, y] of LANTERNS) { m.at([x, z], [x + nz, z - nx]); lantern(m, 0, y, 0.75) }
}

/** Walls of concrete that slope at the corners, a long bench of slats between them, and what grows inside. */
function bed(m: Mason, ring: readonly Point[], i: number): void {
  const high = 0.55, top = high + 0.12, round = sides(ring).map(([a]) => a), out = inset(round, 0.42), back = inset(round, -0.32)
  round.forEach((a, k) => {
    const next = (k + 1) % round.length, b = round[next]!, l = m.at(a, b), end = Math.min(1.1, l * 0.24), along = (q: Point): number => ((q[0] - a[0]) * (b[0] - a[0]) + (q[1] - a[1]) * (b[1] - a[1])) / l
    m.box(end, l - end, 0, 0.36, -0.3, 0.1, CONCRETE)
    m.box(end, l - end, 0.36, high, -0.3, -0.05, CONCRETE)
    // Mitred where two of them meet, and leaning less than they do for the snow: people sit on them.
    for (const [low, up, behind, u] of [[along(out[k]!), 0, along(back[k]!), end], [along(out[next]!), l, along(back[next]!), l - end]] as const) {
      const first = low < u, pair = (p: Local, q: Local, r: Local, t: Local, n?: Local): void => { const four = first ? [p, q, r, t] as const : [q, p, t, r] as const; m.quad(four[0], four[1], four[2], four[3], CONCRETE, 0.5, 1, n ? [n, n, n, n] : undefined) }
      pair([low, 0, 0.42], [u, 0, 0.42], [u, top, 0], [up, top, 0], SIT)
      pair([up, top, 0], [u, top, 0], [u, top, -0.32], [behind, top, -0.32])
      pair([u, 0, 0.42], [u, 0, -0.32], [u, top, -0.32], [u, top, 0], [first ? 1 : -1, 0, 0])
    }
    // Five slats with air between them.
    closer(m, 1, () => { for (let k = 0; k < 5; k += 1) m.box(end + 0.06, l - end - 0.06, 0.4, 0.45, -0.02 + k * 0.105, 0.065 + k * 0.105, WOOD) })
  })
  m.slab(ring, high - 0.08, SOIL, 0.8)
  const [cx, cz] = ring.reduce(([x, z], p) => [x + p[0] / ring.length, z + p[1] / ring.length], [0, 0]) as [number, number]
  m.at([cx, cz], [cx + 1, cz])
  const within = (t: number, k: number): Local => { const a = ring[k % ring.length]!, b = ring[(k + 1) % ring.length]!, s = t % 1, q = 0.52 + 0.26 * m.random(); return [((a[0] - cx) * (1 - s) + (b[0] - cx) * s) * q, high - 0.1, ((a[1] - cz) * (1 - s) + (b[1] - cz) * s) * q] }
  // Poinsettias in the two of the flower stalls, box and cyclamen in the others.
  const blooms = i < 2 ? [RED, RED, LEAVES[0]!, WHITE, RED, LEAVES[1]!] : [LEAVES[0]!, WHITE, LEAVES[1]!, PINK, LEAVES[2]!]
  closer(m, 1, () => { for (let k = 0; k < 30; k += 1) mound(m, within(k * 0.618, k), 0.4 + 0.22 * m.random(), 0.36 + 0.2 * m.random(), blooms[k % blooms.length]!, 6, true, 0.8) })
  closer(m, 2, () => { for (let k = 0; k < 40; k += 1) { const [u, y, d] = within(k * 0.382, k); mound(m, [u * 1.12, y, d * 1.12], 0.2 + 0.12 * m.random(), 0.28 + 0.16 * m.random(), blooms[(k * 5 + 1) % blooms.length]!, 5, true, 0.8) } })
}

/** Three boards with this and that on them, against the light of the back. */
function shelves(m: Mason, u0: number, u1: number, d: number, goods: readonly Paint[]): void {
  const deep = d < -0.3 ? 0.15 : 0.03
  closer(m, 1, () => {
    for (const y of [1.35, 1.75, 2.15]) {
      m.box(u0, u1, y - 0.03, y, d, d + deep, WOOD)
      for (let u = u0 + 0.05; u < u1 - 0.32;) { const w = 0.1 + 0.18 * m.random(), h = 0.14 + 0.14 * m.random(), p = goods[Math.floor(m.random() * goods.length)]!; m.panel(u, u + w, y, y + h, d + deep * 0.7, p, m.random(), 0.55); u += w + 0.02 + 0.12 * m.random() }
    }
  })
}

function kiosk(m: Mason, { x, z, look, wide, deep, sells }: (typeof KIOSKS)[number]): void {
  const c = Math.cos(look), s = Math.sin(look), h = wide / 2, f = new Frame([x - s * h, z + c * h], [x + s * h, z - c * h]), b = deep / 2, flowers = sells === 'flowers', goods = flowers ? [RED, LEAVES[1]!, WHITE, CLAY, LEAVES[0]!, YELLOW, PINK] : COVERS
  const cube = (u0: number, u1: number, d0: number, d1: number, y0: number, y1: number, p: Paint): void => { f.block(m, u0, u1, d0, d1, y0, y1, p); f.slope(m, [[u0, y1, d0], [u1, y1, d0], [u1, y1, d1], [u0, y1, d1]], p, 0.5, 0.8) }
  m.flood = { colour: [0.95, 0.68, 0.38], from: [0], reach: 4 }
  // Its foot, its back and its two ends, then the lit counter between the posts.
  cube(0, wide, -b, b, 0, 0.14, BLACK)
  const back = f.stand(m, 'back', 0, wide, -b, b)
  m.panel(0, back, 0.14, 2.6, 0, BOTTLE)
  closer(m, 1, () => { for (let k = 0; k <= 4; k += 1) m.box((k * back) / 4 - 0.05, (k * back) / 4 + 0.05, 0.14, 2.6, 0, 0.05, BLACK) })
  for (const side of ['left', 'right'] as const) { const l = f.stand(m, side, 0, wide, -b, b); m.panel(0, l, 0.14, 1, 0, BOTTLE); m.panel(0, l, 1, 2.3, -0.06, side === 'left' && !flowers ? BLACK : WARM); m.panel(0, l, 2.3, 2.6, 0, BOTTLE); if (side === 'right' || flowers) shelves(m, 0.12, l - 0.12, -0.06, goods); for (const u of [0.05, l / 2, l - 0.05]) m.box(u - 0.05, u + 0.05, 1, 2.3, -0.06, 0.03, BLACK) }
  const l = f.stand(m, 'front', 0, wide, -b, b)
  m.panel(0, l, 0.14, 0.95, 0, BOTTLE)
  m.panel(0, l, 0.95, 2.6, -0.55, WARM)
  // Shelves full of things against the light, and its lamps.
  shelves(m, 0.1, l - 0.1, -0.55, goods)
  closer(m, 1, () => { for (const t of [0.25, 0.75]) m.box(l * t - 0.3, l * t + 0.3, 2.48, 2.52, -0.35, -0.25, LAMP) })
  // The flat eaves of iron, the low roof and its ball.
  cube(-0.55, wide + 0.55, -b - 0.55, b + 0.75, 2.6, 2.82, BLACK)
  // Its underside: without it one would see the snow through the iron.
  { const under: Local = [0, -1, 0]; m.at(f.at(0, 0), f.at(wide, 0)); m.quad([-0.55, 2.59, -b - 0.55], [wide + 0.55, 2.59, -b - 0.55], [wide + 0.55, 2.59, b + 0.75], [-0.55, 2.59, b + 0.75], BOTTLE, 0.5, 0.8, [under, under, under, under]) }
  f.hipped(m, 0, wide, -b, b, 2.88, 3.75, paint(0x26433a, 'metal'), 0.3)
  m.at(f.at(wide / 2, 0), f.at(wide, 0))
  m.turned(0, 0, 3.7, [[0.12, 0], [0.05, 0.1], [0.12, 0.22], [0.05, 0.36], [0, 0.6]], BLACK, 6)
  // What it sells, in tiers before the counter and at its end.
  f.stand(m, 'front', 0, wide, -b, b)
  if (flowers) {
    const all = [RED, WHITE, PINK, YELLOW, RED, LEAVES[0]!, WHITE, RED]
    for (let row = 0; row < 3; row += 1) {
      const y = 0.72 - row * 0.28, d = 0.18 + row * 0.42
      m.box(0.1, l - 0.1, 0, y, d - 0.2, d + 0.2, BLACK)
      closer(m, 1, () => { for (let k = 0; k < 9; k += 1) mound(m, [0.35 + (k * (l - 0.7)) / 8, y, d], 0.23, 0.42, all[(k * 3 + row * 2) % all.length]!, 5) })
    }
    const side = f.stand(m, 'right', 0, wide, -b, b)
    m.box(0.2, side - 0.2, 0, 0.4, 0, 0.6, BLACK)
    closer(m, 1, () => { for (let k = 0; k < 10; k += 1) mound(m, [0.4 + (k % 5) * ((side - 0.8) / 4), 0.4, 0.16 + 0.3 * Math.floor(k / 5)], 0.24, 0.55, all[(k * 5) % all.length]!, 5) })
  } else {
    m.box(0.15, l - 0.15, 0, 0.5, 0, 0.6, BLACK)
    m.quad([0.15, 0.5, 0.6], [l - 0.15, 0.5, 0.6], [l - 0.15, 0.95, 0.05], [0.15, 0.95, 0.05], BLACK, 0.5, 1, [SIT, SIT, SIT, SIT])
    closer(m, 1, () => { for (let k = 0; k < 24; k += 1) { const u = 0.24 + (k % 12) * ((l - 0.5) / 12), t = k < 12 ? 0.05 : 0.52, y = 0.52 + t * 0.42, d = 0.6 - t * 0.55; m.quad([u, y, d], [u + 0.2, y, d], [u + 0.2, y + 0.18, d - 0.2], [u, y + 0.18, d - 0.2], COVERS[(k * 5) % 7]!, 0.5, 1, [SIT, SIT, SIT, SIT]) } })
    const end = f.stand(m, 'left', 0, wide, -b, b)
    closer(m, 1, () => { 
      // Magazines: a cover, the band of its title and a face or a landscape on it.
      for (let k = 0; k < 32; k += 1) { const u = 0.14 + (k % 8) * ((end - 0.24) / 8), y = 1.03 + Math.floor(k / 8) * 0.315; m.panel(u, u + 0.22, y, y + 0.285, 0.05, COVERS[(k * 3) % 7]!, 0.4); m.panel(u + 0.015, u + 0.205, y + 0.215, y + 0.265, 0.055, COVERS[(k * 5 + 3) % 7]!); m.panel(u + 0.05 + 0.03 * (k % 3), u + 0.15 + 0.02 * (k % 2), y + 0.03, y + 0.19, 0.055, COVERS[(k * 2 + 6) % 7]!, 0.8) }
    })
  }
  // A striped awning before it.
  f.stand(m, 'front', 0, wide, -b, b)
  const stripes = flowers ? [paint(0xe9e4d6, 'plaster'), paint(0x1f5a3c, 'plaster')] : [paint(0x1f3d33, 'plaster')], n = Math.round((l + 0.4) / 0.4)
  for (let k = 0; k < n; k += 1) {
    const u0 = -0.2 + (k * (l + 0.4)) / n, u1 = -0.2 + ((k + 1) * (l + 0.4)) / n, p = stripes[k % stripes.length]!
    m.quad([u0, 2.12, 1.75], [u1, 2.12, 1.75], [u1, 2.56, 0.7], [u0, 2.56, 0.7], p, 0.5, 1, [[0, 0.7, 0.71], [0, 0.7, 0.71], [0, 0.7, 0.71], [0, 0.7, 0.71]])
    m.panel(u0, u1, 1.92, 2.12, 1.75, p)
  }
  m.flood = LOW_FLOOD
}

/** A roof of iron ribs that rises and falls like a wave, over a fence full of pots, all along the west of the grove. */
function pergola(m: Mason): void {
  const { r, deep, from, to } = PERGOLA, n = 13, step = (to - from) / n, wave = (a: number): number => 3.15 + 0.42 * Math.sin((a - from) * 13.6)
  sweep(m, [GROVE.x, GROVE.z], 0, Math.PI * 2, 40, [[GROVE.r + 0.16, 0], [GROVE.r + 0.16, 0.2], [GROVE.r - 0.1, 0.2], [GROVE.r - 0.1, 0]], STONE)
  m.flood = { colour: [0.85, 0.6, 0.32], from: [0], reach: 5 }
  for (let k = 0; k < n; k += 1) {
    const a0 = from + k * step, a1 = a0 + step, l = m.at(onGrove(a1, r), onGrove(a0, r)), y0 = wave(a1), y1 = wave(a0), at = (u: number): number => y0 + ((y1 - y0) * u) / l
    // Two rows of posts, the inner one an arm shorter than the outer: seen from the middle the segment is that much narrower.
    closer(m, 1, () => { for (const d of [0, -deep]) m.box(-0.05, 0.05, 0, y0, d - 0.05, d + 0.05, STEEL) })
    for (const d of [0.05, -deep]) {
      m.quad([0, y0 - 0.02, d], [l, y1 - 0.02, d], [l, y1 + 0.16, d], [0, y0 + 0.16, d], STEEL)
      m.quad([l, y1 - 0.02, d - 0.05], [0, y0 - 0.02, d - 0.05], [0, y0 + 0.16, d - 0.05], [l, y1 + 0.16, d - 0.05], STEEL)
    }
    closer(m, 1, () => { for (let i = 0; i < 5; i += 1) { const u = ((i + 0.5) * l) / 5; m.box(u - 0.035, u + 0.035, at(u) + 0.12, at(u) + 0.26, -deep - 0.35, 0.4, STEEL) } })
    // The creeper has taken two thirds of it.
    if (k % 3 !== 1) {
      const lean: Local = [0, 0.55, 0.83], half = l / 2, mid = at(half) + 0.42 + 0.1 * m.random(), p = LEAVES[k % 3]!
      m.quad([-0.1, y0 + 0.24, 0.3], [half, mid - 0.1, 0.45], [half, mid + 0.08, -deep / 2], [-0.1, y0 + 0.32, -deep / 2], p, 0.3, 1, [lean, lean, lean, lean])
      m.quad([half, mid - 0.1, 0.45], [l + 0.1, y1 + 0.24, 0.3], [l + 0.1, y1 + 0.32, -deep / 2], [half, mid + 0.08, -deep / 2], p, 0.6, 1, [lean, lean, lean, lean])
      m.quad([-0.1, y0 - 0.25 - 0.3 * m.random(), 0.42], [l + 0.1, y1 - 0.25 - 0.3 * m.random(), 0.42], [l + 0.1, y1 + 0.24, 0.3], [-0.1, y0 + 0.24, 0.3], p, 0.4, 0.8)
    }
    // Three shelves of pots, red with poinsettias.
    m.box(0, l, 0, 0.18, -0.24, 0.14, STONE)
    for (let row = 0; row < 3; row += 1) {
      const y = 0.3 + row * 0.5
      m.box(0.05, l - 0.05, y - 0.05, y, -0.12, 0.2, IRON)
      m.panel(0.08, l - 0.08, y + 0.16, y + 0.42, 0.02, RED, 0.4)
      closer(m, 2, () => {
        for (let i = 0; i < 5; i += 1) {
          const u = ((i + 0.5) * l) / 5
          m.turned(u, 0.09, y, [[0.075, 0], [0.115, 0.19]], CLAY, 5)
          mound(m, [u, y + 0.17, 0.09], 0.19, 0.2, i === (k + row) % 7 ? WHITE : RED, 5, true)
        }
      })
    }
    m.panel(0, l, 0.18, 1.75, -0.13, LEAVES[2]!, 0.2)
    // From inside, only the leaves behind the fence.
    m.quad([l, 0.18, -0.16], [0, 0.18, -0.16], [0, 1.75, -0.16], [l, 1.75, -0.16], LEAVES[2]!, 0.2, 0.7)
  }
  m.flood = LOW_FLOOD
}

function people(m: Mason): void {
  m.flood = { colour: [0.8, 0.62, 0.4], from: [0], reach: 5 }
  sweep(m, [GROUP[0], GROUP[1]], 0, Math.PI * 2, 8, [[1.7, 0], [1.7, 0.22], [1.35, 0.22], [1.35, 0.6], [0, 0.6]], STONE, false)
  closer(m, 1, () => {
    // Five of them, back to back.
    for (let k = 0; k < 5; k += 1) { const a = (k / 5) * Math.PI * 2 + 0.4, c = Math.cos(a), s = Math.sin(a); m.at([GROUP[0] + c * 0.55, GROUP[1] + s * 0.55], [GROUP[0] + c * 0.55 + s, GROUP[1] + s * 0.55 - c]); statue(m, 0, 0.6, 0, 1.85 + 0.12 * (k % 3), BRONZE) }
  })
  // The forester looks at his tree.
  const [x, z] = BUST
  m.at([x, z], [x - 0.35, z - 0.94])
  m.box(-0.5, 0.5, 0, 0.2, -0.5, 0.5, STONE)
  m.turned(0, 0, 0.2, [[0.36, 0], [0.3, 0.12], [0.27, 1.3], [0.36, 1.42], [0.36, 1.5], [0, 1.5]], STONE, 8)
  m.turned(0, 0, 1.7, [[0.13, 0], [0.26, 0.12], [0.25, 0.24], [0.1, 0.34], [0.09, 0.4]], BRONZE, 10, 0, 0.72)
  boss(m, 0, 2.24, 0.12, 0.17, -0.02, 0.16, BRONZE, 9)
  m.turned(0, -0.03, 2.08, [[0.09, 0], [0.13, 0.12], [0.12, 0.25], [0, 0.34]], BRONZE, 9)
  m.flood = LOW_FLOOD
}
