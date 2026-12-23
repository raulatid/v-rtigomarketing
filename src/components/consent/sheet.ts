/**
 * The wrapper as geometry. Paper bends and does not stretch, so its section is a curve walked by its angle: flat on
 * the table up to where it touches the roll, wound round the sweet after that. Rolling it is moving that point, and
 * the lumpy way an oblong roll goes over its corners comes with it. CSS pixels, x right, y down, z to the viewer.
 */
export interface Size {
  /** The open sheet, and where its middle left is on the stage. */
  w: number; h: number; x: number; y: number
  /** The sweet: where it lies along the sheet, its radius and its height. */
  at: number; r: number; tall: number
}

export interface Pose {
  /** 1 rolled up, 0 open. */
  wound: number
  /** How much the short end over the sweet still curls, and the angle the long end lifts to. */
  flap: number; curl: number
  /** How tight the two necks are, and how many radians each end is turned. */
  neck: number; twist: number
  /** Where the whole thing is from its place, how it is turned on the table and tipped along its length, and its size. */
  x: number; y: number; z: number; yaw: number; tip: number; size: number
  /** The sheet pulled away from under the sweet, 0 to 1, and how much of its own relief it has. */
  pull: number; relief: number
}

export const REST: Pose = { wound: 0, flap: 0.3, curl: 0.42, neck: 0, twist: 0, x: 0, y: 0, z: 0, yaw: 0, tip: 0, size: 1, pull: 0, relief: 1 }

/** How far the eye is from the table, and the numbers kept for each point of the mesh. */
export const EYE = 1500, STRIDE = 12
/** Three lights, as the sheet sees them: the lit tower on the right, the sky on the left, and straight up. */
export const LIGHTS = [[0.62, -0.40, 0.675], [-0.56, -0.5, 0.66], [0, 0, 1]] as const

const LAP = 1.1
const clamp = (v: number, a = 0, b = 1): number => (v < a ? a : v > b ? b : v)
export const smooth = (a: number, b: number, v: number): number => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t) }
/** Repeatable chance. */
export function dice(seed: number): () => number {
  return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}

export interface Body { x: number; z: number; cos: number; sin: number }

export interface Sheet {
  cols: number; rows: number
  /** x, y on the stage, height, then the three lights along the normal, the sheet and across it. */
  points: Float32Array
  /** Where the sweet's foot is, and which way its up is. */
  sweet: Body
  /** How far along the sheet is what ends up on top once it is rolled. */
  crown: number
  /** Where the middle of the roll comes to rest, from the left edge of the open sheet. */
  middle: number
  rolling: boolean
  bend(pose: Pose): void
  /** Any point of the roll as a solid, through the same move and the same eye. */
  place(x: number, y: number, z: number, out: Float32Array, at: number): void
}

export function newSheet(size: Size, step = 4.2): Sheet {
  const { w, h, at, r, tall } = size
  const cols = Math.ceil(w / step), rows = Math.ceil(h / (step * 1.15)) | 1, ds = w / cols, dt = h / (rows - 1), half = h / 2
  const points = new Float32Array((cols + 1) * rows * STRIDE), space = new Float32Array((cols + 1) * rows * 3)

  // How much the paper has turned at each point when it is wound: nothing on the faces, a quarter at each corner.
  const face = r * 0.66, corner = r * 0.54, side = Math.max(2, tall - r * 0.5)
  const turn = new Float64Array(cols + 1), reach = new Float64Array(cols + 1)
  const wind = (length: number): number => {
    let left = length, angle = 0
    for (let lap = 0; ; lap++) {
      const c = corner + lap * LAP * 1.6
      for (const [run, bend] of [[lap ? face * 2 : face, 0.06], [c, Math.PI / 2 - 0.05], [side, 0.04], [c, Math.PI / 2 - 0.05], [face * 2, 0.06], [c, Math.PI / 2 - 0.05], [side, 0.04], [c, Math.PI / 2 - 0.05]] as const) {
        if (left <= run) return angle + (left / run) * bend
        left -= run
        angle += bend
      }
    }
  }
  // A little tighter or looser, so that rolled up it rests on a face and not on a corner.
  const long = w - at, laps = [0]
  for (let n = 0; n < 9; n++) laps.push(laps[n] + 2 * face + 2 * (corner + (n >> 1) * LAP * 1.6) + side)
  const snug = laps.reduce((a, b) => (Math.abs(b - long) < Math.abs(a - long) ? b : a)) / long
  for (let i = 0; i <= cols; i++) {
    const s = i * ds - at
    turn[i] = s < 0 ? -wind(-s * 1.03) : wind(s * snug)
    reach[i] = turn[i] + s * 0.004
  }
  const full = reach[cols], start = 0

  // What the sheet keeps of having been a wrapper once it is open: ends that stand up in pleats, edges that never lie flat.
  const relief = new Float32Array((cols + 1) * rows), chance = dice(11)
  const waves = Array.from({ length: 9 }, () => ({ a: 0.35 + chance() * 0.8, x: (chance() - 0.5) * 0.05, y: (chance() - 0.5) * 0.07, p: chance() * 6.3 }))
  const pleats = Array.from({ length: 7 }, (_, k) => ({ f: (0.13 + k * 0.037) * (0.9 + chance() * 0.2), p: chance() * 6.3, a: 1 / (1 + k * 0.4) }))
  const pleat = new Float32Array(cols + 1), fold = new Float32Array(cols + 1)
  for (let i = 0; i <= cols; i++) {
    const s = i * ds
    for (const p of pleats) pleat[i] += Math.sin(s * p.f + p.p) * p.a * 0.42
    fold[i] = Math.sin(s * 0.36 + Math.sin(s * 0.05) * 2) * 0.6 + Math.sin(s * 0.83 + 1) * 0.4
    for (let j = 0; j < rows; j++) {
      const t = j * dt - half, end = clamp((Math.abs(t) - r * 0.72) / (half - r * 0.72)), away = Math.max(Math.abs(s - at) / (r * 1.25), Math.abs(t) / (r * 1.25))
      let z = 0
      for (const v of waves) z += Math.sin(s * v.x + t * v.y + v.p) * v.a
      z = (z + 1.6) * (0.35 + 0.65 * smooth(0, 60, Math.min(s, w - s, half - Math.abs(t)) < 60 ? 60 - Math.min(s, w - s, half - Math.abs(t)) : 0))
      z += end * end * (3.4 + pleat[i] * 3.1) + smooth(0.55, 1, end) * 2.5
      relief[i * rows + j] = Math.max(0.5, 1.2 + z * 1.35) * smooth(0.8, 1.35, away)
    }
  }

  const px = new Float64Array(cols + 1), pz = new Float64Array(cols + 1), free = new Float64Array(cols + 1), body: Body = { x: 0, z: 0, cos: 1, sin: 0 }
  const axis = { x: 0, z: 0 }
  let cosYaw = 1, sinYaw = 0, cosTip = 1, sinTip = 0, pose = REST, hub = 0

  /** Sheet to stage. Turned about the roll's own middle, so it lands and spins on its weight. */
  const place = (x: number, y: number, z: number, out: Float32Array, o: number): void => {
    let dx = (x - axis.x) * pose.size, dy = y * pose.size, dz = (z - hub) * pose.size
    const y1 = dy * cosTip - dz * sinTip
    dz = dy * sinTip + dz * cosTip
    dy = y1
    out[o] = size.x + axis.x + pose.x + dx * cosYaw - dy * sinYaw
    out[o + 1] = size.y + pose.y + dx * sinYaw + dy * cosYaw
    out[o + 2] = hub * pose.size + pose.z + dz
    dx = 0
  }

  const bend = (next: Pose): void => {
    pose = next
    const aim = start + (full - start) * pose.wound
    let k = cols
    while (k > 0 && reach[k] > aim) k--
    const part = k < cols ? clamp((aim - reach[k]) / Math.max(1e-6, reach[k + 1] - reach[k])) : 0
    const touch = (k + part) * ds, angle = turn[k] + (k < cols ? part * (turn[k + 1] - turn[k]) : 0)
    // Flat, and lifting a little at the loose end.
    let x = touch, z = 0, lean = 0
    for (let i = k + 1; i <= cols; i++) {
      const s = i * ds, run = i === k + 1 ? s - touch : ds
      lean = pose.curl * smooth(w - 96, w + 10, s) * smooth(0, 70, s - touch)
      x += Math.cos(lean) * run
      z += Math.sin(lean) * run
      px[i] = x; pz[i] = z
      free[i] = smooth(6, 46, s - touch)
    }
    x = touch; z = 0
    let before = 0
    const base = Math.max(0, Math.round((at - face) / ds))
    for (let i = k; i >= 0; i--) {
      const run = i === k ? touch - i * ds : ds
      let now = turn[i] - angle
      if (i < base) now = (turn[base] - angle) + (turn[i] - turn[base]) * (pose.flap + (1 - pose.flap) * smooth(0, 0.35, pose.wound))
      const mid = (now + before) / 2
      x -= Math.cos(mid) * run
      z -= Math.sin(mid) * run
      px[i] = x; pz[i] = z
      free[i] = i < base ? 1 - smooth(0, 0.3, pose.wound) : pose.wound < 0.02 ? 1 : 0
      before = now
    }
    // The roll's middle: the mean of its last lap.
    let mx = 0, mz = 0, n = 0
    const lap = Math.min(k, Math.round((face * 4 + corner * 4 + side * 2) / ds))
    for (let i = k - lap; i <= k; i++) { mx += px[i]; mz += pz[i]; n++ }
    axis.x = mx / n; axis.z = mz / n
    hub = axis.z
    cosYaw = Math.cos(pose.yaw); sinYaw = Math.sin(pose.yaw); cosTip = Math.cos(pose.tip); sinTip = Math.sin(pose.tip)

    // Where the sweet sits in it.
    const seat = at / ds, i0 = Math.floor(seat), f = seat - i0
    body.x = px[i0] + (px[i0 + 1] - px[i0]) * f
    body.z = pz[i0] + (pz[i0 + 1] - pz[i0]) * f
    const a = i0 <= k ? turn[i0] - angle : 0
    body.cos = Math.cos(a); body.sin = Math.sin(a)

    const belly = r + 3, rest = half - belly, hold = pose.neck, gone = pose.pull
    let along = 0
    // From the sweet out to each end, a row at a time.
    const center = (rows - 1) / 2
    let radius = 1
    for (let j = 0; j <= center; j++) {
      const t = j * dt, past = (t - belly) / rest, q = clamp(past)
      // The sweet is round and the paper is drawn tight over it, so the roll narrows long before the neck.
      const hug = 1 - 0.38 * Math.min(1, t / belly) ** 2.7, neck = hug + (0.12 - hug) * smooth(-0.14, 0.32, past) + 0.52 * smooth(0.34, 1, q) ** 0.8
      const now = 1 + (neck - 1) * hold
      // The paper spent going in towards the neck is not there along it.
      if (j) { const drop = ((now - radius) * r * 0.75) / dt; along += dt * Math.sqrt(Math.max(0.12, 1 - drop * drop)) }
      radius = now
      const y = along, angleHere = pose.twist * smooth(0.12, 0.5, q), c = Math.cos(angleHere), si = Math.sin(angleHere), ruffle = hold * smooth(0.02, 0.4, q) * (0.16 + 0.34 * q), flat = 1 - 0.42 * hold * smooth(0.4, 1, q), waist = smooth(-0.5, 0.35, past) * (1 - 0.7 * smooth(0.35, 1, past))
      for (const way of j ? [-1, 1] : [1]) {
        const row = center + way * j, turnWay = way * si
        for (let i = 0; i <= cols; i++) {
          let X = px[i], Y = way * y, Z = pz[i]
          if (hold > 0.001) {
            const m = now * (1 + ruffle * fold[i]) , dx = (X - axis.x) * m, dz = (Z - axis.z) * m
            X = axis.x + dx * c - dz * turnWay
            Z = axis.z + (dx * turnWay + dz * c) * flat
          }
          const wv = free[i] * pose.relief
          if (wv > 0) {
            // Where it was gathered it has stayed a little narrower, and its ends a little shorter.
            const t0 = i * ds
            X += (7 * waist * (smooth(70, 0, t0) - smooth(w - 34, w, t0)) + Math.sin(t * 0.07 + way) * 1.3 * smooth(w - 20, w, t0)) * wv
            Y -= way * q * q * (1.6 + pleat[i] * 1.5) * wv
            Z += relief[i * rows + row] * wv
          }
          if (gone > 0) {
            // Pulled out by its left edge: it goes flat and fast, with a wave running back along it.
            const s = i * ds / w
            X -= gone * gone * (w + 260)
            Y += gone * gone * 90
            Z += Math.sin(clamp(gone * 2.4 - s * 0.9) * Math.PI) * 34 * (0.4 + s) + Math.sin(s * 19 - gone * 26 + Y * 0.012) * 5 * smooth(0, 0.2, gone)
          }
          if (Z < 0.3) Z = 0.3
          place(X, Y, Z, space, (i * rows + row) * 3)
        }
      }
    }
    // What each light finds at each point, and where the eye sees it.
    for (let i = 0; i <= cols; i++) {
      const l = i ? i - 1 : 0, g = i < cols ? i + 1 : cols
      for (let j = 0; j < rows; j++) {
        const u = j ? j - 1 : 0, d = j < rows - 1 ? j + 1 : rows - 1
        const A = (l * rows + j) * 3, B = (g * rows + j) * 3, C = (i * rows + u) * 3, D = (i * rows + d) * 3
        let ax = space[B] - space[A], ay = space[B + 1] - space[A + 1], az = space[B + 2] - space[A + 2]
        let bx = space[D] - space[C], by = space[D + 1] - space[C + 1], bz = space[D + 2] - space[C + 2]
        const la = 1 / (Math.hypot(ax, ay, az) || 1), lb = 1 / (Math.hypot(bx, by, bz) || 1)
        ax *= la; ay *= la; az *= la; bx *= lb; by *= lb; bz *= lb
        let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx
        const ln = 1 / (Math.hypot(nx, ny, nz) || 1)
        nx *= ln; ny *= ln; nz *= ln
        const o = (i * rows + j) * 3, O = (i * rows + j) * STRIDE, Z = space[o + 2], near = EYE / (EYE - Z)
        points[O] = size.x + w / 2 + (space[o] - size.x - w / 2) * near
        points[O + 1] = size.y + (space[o + 1] - size.y) * near
        points[O + 2] = Z
        for (let q = 0; q < 3; q++) {
          const [x, y, z] = LIGHTS[q], at = O + 3 + q * 3
          points[at] = nx * x + ny * y + nz * z
          points[at + 1] = ax * x + ay * y + az * z
          points[at + 2] = bx * x + by * y + bz * z
        }
      }
    }
  }

  bend({ ...REST, wound: 1 })
  let crown = cols
  for (let i = cols; i > cols / 2; i--) if (pz[i] > hub * 1.6 && (crown === cols || Math.abs(px[i] - axis.x) < Math.abs(px[crown] - axis.x))) crown = i
  const sheet: Sheet = { cols, rows, points, sweet: body, crown: crown * ds, middle: axis.x, rolling: false, place, bend: (pose) => { bend(pose); sheet.rolling = pose.wound > 0 } }
  return sheet
}
