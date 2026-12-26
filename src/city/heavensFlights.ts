/** Who crosses the sky: Father Christmas, and now and then an airliner. */
import * as THREE from 'three'
import type { ExtraHost } from './extra'
import { FLYER_FRAGMENT, FLYER_VERTEX, GLOW_FRAGMENT, GLOW_VERTEX, LIFE } from './heavensShader'
import { ADDED } from './heavensSky'
import { LANTERNS, LEAD_BEAT, LEADER, LENGTH, NOSE, PAIRS, rimAt, sculptPlane, sculptTeam, SPAN } from './heavensTeam'
import { handOver, seeded } from './shape'

type Rgb = readonly [number, number, number]
interface Lamp { unit: number; at: [number, number, number]; light: Rgb; size: number }
const { MathUtils: M } = THREE

/** The picture as it is now: which way each point of it looks (-1 to 1 both ways). */
export class Sight {
  constructor(private readonly inverse: THREE.Matrix4) {}
  through(x: number, y: number, eye: THREE.Vector3, into: THREE.Vector3): THREE.Vector3 {
    return into.set(x, y, 1).applyMatrix4(this.inverse).sub(eye).normalize()
  }
}

/** Lamps that go with a flyer, and behind them the sparks it lets go. */
class Glows {
  readonly points: THREE.Points
  readonly now = { value: 0 }
  private readonly spot: THREE.BufferAttribute
  private next: number
  private readonly at = new THREE.Vector3()
  constructor(host: ExtraHost, shown: THREE.IUniform<number>, private readonly lamps: readonly Lamp[], private readonly sparks: number, defines: Record<string, string>) {
    const n = lamps.length + sparks, random = seeded(31), light = new Float32Array(n * 4), drift = new Float32Array(n * 3)
    this.next = 0
    for (let i = 0; i < n; i += 1) {
      const lamp = lamps[i]
      if (lamp) { light.set([...lamp.light, lamp.size], i * 4); continue }
      // One in five is only the breath of the others: wide, and hardly there.
      const warm = random(), mist = i % 5 === 0, bright = mist ? 0.21 : 0.5 + random() ** 2 * 1.6
      light.set([bright, bright * (0.5 + 0.3 * warm), bright * (0.1 + 0.4 * warm * warm), mist ? 5 : 0.24 + 0.46 * random() ** 3], i * 4)
      drift.set([(random() - 0.5) * 2.6, (random() - 0.35) * 1.9, (random() - 0.5) * 2.6], i * 3)
    }
    const geometry = new THREE.BufferGeometry()
    this.spot = new THREE.BufferAttribute(new Float32Array(n * 4).fill(-1e6), 4).setUsage(THREE.DynamicDrawUsage)
    // Only for the count: what places them is `aSpot`.
    geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3))
    geometry.setAttribute('aSpot', this.spot)
    geometry.setAttribute('aGlow', new THREE.BufferAttribute(light, 4))
    geometry.setAttribute('aDrift', new THREE.BufferAttribute(drift, 3))
    const material = new THREE.ShaderMaterial({ ...ADDED, transparent: true, defines, vertexShader: GLOW_VERTEX, fragmentShader: GLOW_FRAGMENT, uniforms: { ...host.shared, uNow: this.now, uShown: shown } })
    this.points = new THREE.Points(geometry, material)
    this.points.renderOrder = 9
    this.points.matrixAutoUpdate = false
  }
  /** Lamp `i` where its unit is now, or out. */
  place(i: number, units: readonly THREE.Matrix4[], lit = true): void {
    const { unit, at } = this.lamps[i]!, p = this.at.set(...at).applyMatrix4(units[unit]!)
    this.spot.setXYZW(i, p.x, p.y, p.z, lit ? this.now.value : -1e6)
  }
  let(p: THREE.Vector3): void {
    this.spot.setXYZW(this.lamps.length + this.next, p.x, p.y, p.z, this.now.value)
    this.next = (this.next + 1) % this.sparks
  }
  /** Nothing of the last time is left hanging in the air. */
  clear(): void { (this.spot.array as Float32Array).fill(-1e6) }
  send(): void { this.spot.needsUpdate = true }
}

/** The solid and its lamps, seen only while they are up and in the picture. */
function flyer(host: ExtraHost, moon: THREE.Vector3, geometry: THREE.BufferGeometry, count: number, lamps: ConstructorParameters<typeof Glows>[2], sparks: number, defines: Record<string, string> = {}) {
  const units = Array.from({ length: count }, () => new THREE.Matrix4()), shown = { value: 0 }, stride = { value: 0 }, wave = { value: 0 }, hearth = { value: new THREE.Vector4() }
  const material = new THREE.ShaderMaterial({
    side: THREE.DoubleSide, transparent: true, vertexShader: FLYER_VERTEX, fragmentShader: FLYER_FRAGMENT, defines: { UNITS: String(count), ...defines },
    uniforms: { ...host.shared, uUnits: { value: units }, uShown: shown, uStride: stride, uWave: wave, uHearth: hearth, uMoon: { value: moon } },
  })
  const mesh = new THREE.Mesh(handOver(geometry), material), glows = new Glows(host, shown, lamps, sparks, defines)
  // Where it is only the units know: the camera asks this ball whether to draw it.
  const bounds = new THREE.Sphere(new THREE.Vector3(), 1)
  mesh.geometry.boundingSphere = glows.points.geometry.boundingSphere = bounds
  mesh.matrixAutoUpdate = false
  mesh.renderOrder = 8
  const show = (on: boolean): void => { mesh.visible = glows.points.visible = on }
  show(false)
  return { mesh, glows, units, shown, stride, wave, hearth, bounds, show }
}

const UP = new THREE.Vector3(0, 1, 0), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), AT = new THREE.Vector3(), TWICE = new THREE.Vector3()
/** Facing `Z`, leaning `bank` into the turn. */
function stand(unit: THREE.Matrix4, at: THREE.Vector3, bank: number, scale: number): void {
  X.crossVectors(UP, Z).normalize()
  Y.crossVectors(Z, X)
  const c = Math.cos(bank), s = Math.sin(bank), { x, y, z } = X
  X.multiplyScalar(c).addScaledVector(Y, -s)
  Y.multiplyScalar(c).add(TWICE.set(x, y, z).multiplyScalar(s))
  unit.makeBasis(X.multiplyScalar(scale), Y.multiplyScalar(scale), AT.copy(Z).multiplyScalar(scale)).setPosition(at)
}

/** Over the highest thing in Murcia, the tower. */
const FLOOR = 108
/** Larger than life, like Monteagudo: from the air, two metres are four pixels. */
const SIZE = 1.55
/** Pixels from the sleigh to the leader below which they are the plain ones: a leg is less than one across. */
const SMALL = 150
/** Where on the way the moon is. */
const BEFORE_MOON = 0.2

export function buildSleigh(host: ExtraHost, moon: THREE.Vector3, sight: Sight) {
  const lamps: Lamp[] = LANTERNS.map((at) => ({ unit: 0, at: [...at], light: [1.7, 1, 0.42], size: 3 }))
  lamps.push({ unit: LEADER, at: [...NOSE], light: [2.4, 0.1, 0.05], size: 1.9 })
  for (let i = 0; i < 11; i += 1) for (const s of [-1, 1]) lamps.push({ unit: 0, at: rimAt(i / 10, s), light: i % 3 === 1 ? [1.5, 1.3, 1.05] : [1.5, 0.86, 0.32], size: 0.62 })
  PAIRS.forEach((_, i) => { for (const s of [-1, 1]) lamps.push({ unit: i + 1, at: [s * (i === LEADER - 1 ? 0.14 : 0.62), 1.1, 0.66], light: [1.3, 0.8, 0.32], size: 0.6 }) })
  const { geometry, whole } = sculptTeam()
  const { mesh, glows, units, shown, stride, wave, hearth, bounds, show } = flyer(host, moon, geometry, PAIRS.length + 1, lamps, 400)
  const way = [0, 1, 2, 3].map(() => new THREE.Vector3()), here = new THREE.Vector3(), bend = new THREE.Vector3(), before = new THREE.Vector3(), rest = new THREE.Vector3()
  const random = seeded(2412)
  let share = 2, owed = 0, byMoon = false, pass = 0, embers = 0
  const sum = (into: THREE.Vector3, ...k: number[]): THREE.Vector3 => {
    into.set(0, 0, 0)
    way.forEach((point, i) => into.addScaledVector(point, k[i]!))
    return into
  }
  // Where he is at `t` of the way, where he is going, and which way that is changing.
  const curve = (t: number, into: THREE.Vector3): THREE.Vector3 => { const s = 1 - t; return sum(into, s * s * s, 3 * s * s * t, 3 * s * t * t, t * t * t) }
  const heading = (t: number, into: THREE.Vector3): THREE.Vector3 => { const s = 1 - t; return sum(into, -3 * s * s, 3 * s * s - 6 * s * t, 6 * s * t - 3 * t * t, 3 * t * t) }
  const turning = (t: number, into: THREE.Vector3): THREE.Vector3 => sum(into, 6 - 6 * t, 18 * t - 12, 6 - 18 * t, 6 * t)
  const ahead = new THREE.Vector3(), aside = new THREE.Vector3(), above = new THREE.Vector3()
  /** `lens`: half the picture's height, a metre away. */
  let near = 1, pace = 1, lens = 1, plain = false
  /** A point of the picture as it is when he sets out, `deep` metres into it. Across, a desk's half width is 1, and a phone's not much less. */
  const place = (x: number, y: number, deep: number, eye: THREE.Vector3, into: THREE.Vector3): THREE.Vector3 => {
    into.copy(eye).addScaledVector(ahead, deep).addScaledVector(aside, x * deep).addScaledVector(above, y * deep)
    // Never among the towers.
    into.y = Math.max(FLOOR, into.y)
    return into
  }
  return {
    objects: [mesh, glows.points],
    get up(): boolean { return share < 1 || embers > 0 },
    /** Sets out: past the moon if it is in the picture, and otherwise by one of the other ways. */
    launch(eye: THREE.Vector3): void {
      sight.through(0, 0, eye, ahead)
      sight.through(1, 0, eye, aside).divideScalar(aside.dot(ahead)).sub(ahead)
      sight.through(0, 1, eye, above).divideScalar(above.dot(ahead)).sub(ahead)
      const wide = aside.length()
      lens = above.length()
      aside.multiplyScalar(M.clamp(wide, 0.36, 0.76) / wide)
      // A phone is crossed in no time: slower there.
      pace = M.clamp(wide * 1.5, 0.66, 1)
      // Whoever looks from among the roofs has him pass as much farther as it takes to be over them and still in sight.
      const rise = ahead.y + above.y * 0.7, depth = moon.dot(ahead)
      near = rise > 0.03 ? M.clamp((FLOOR - eye.y) / (rise * 110), 1, 6) : 1
      const x = moon.dot(aside) / aside.lengthSq() / depth, y = moon.dot(above) / above.lengthSq() / depth
      const [a, b, c, d] = way as [THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3]
      byMoon = depth > 0.3 && Math.abs(x * aside.length()) < 0.9 * wide && Math.abs(y) < 0.95 && pass % 3 === 0
      const side = byMoon ? (x < -0.3 ? -1 : 1) : pass % 2 ? -1 : 1
      if (byMoon) {
        // Across the moon one way, round over the plain, and back the other way in front of the city.
        const t = BEFORE_MOON, s = 1 - t
        place(x + side * 0.27, y - 0.05, 740, eye, a)
        place(-side * 5.2, 0.02, 58 * near, eye, c)
        place(side * 1.7, 0.36, 108 * near, eye, d)
        // The second point is whichever takes him right across the disc.
        b.copy(eye).addScaledVector(moon, 640).addScaledVector(a, -s * s * s).addScaledVector(c, -3 * s * t * t).addScaledVector(d, -t * t * t).divideScalar(3 * s * s * t)
      } else if (pass % 3 === 1) {
        // Low over the roofs, from one end to the other.
        place(side * 1.6, 0.6, 440, eye, a)
        place(side * 0.9, 0.42, 200 * near, eye, b)
        place(-side * 0.1, 0.3, 80 * near, eye, c)
        place(-side * 2.1, 0.6, 130 * near, eye, d)
      } else {
        // Over the shoulder of whoever looks, and away to the sierras.
        place(side * 1.9, 0.95, 70 * near, eye, a)
        place(side * 0.3, 0.38, 120 * near, eye, b)
        place(-side * 0.4, 0.5, 420, eye, c)
        place(-side * 0.35, 0.74, 1300, eye, d)
      }
      pass += 1
      share = 0
      before.copy(eye)
      glows.clear()
      show(true)
    },
    update(elapsed: number, eye: THREE.Vector3): void {
      if (share >= 1) {
        // Gone; what he let fall still burns a moment.
        glows.now.value += elapsed
        embers -= elapsed
        glows.points.visible = embers > 0
        return
      }
      // Until he has crossed the moon he goes with the eye, as she does: a camera that moves does not part them.
      if (byMoon && share < 0.5 && before.distanceToSquared(eye) < 400) {
        rest.copy(eye).sub(before).multiplyScalar(1 - M.smoothstep(share, BEFORE_MOON + 0.05, 0.5))
        for (const point of way) point.add(rest)
      }
      before.copy(eye)
      const long = Math.max(1, heading(share, Z).length()), far = curve(share, here).distanceTo(eye)
      const cruise = (15 + 0.2 * Math.min(far, 480)) * pace, speed = byMoon ? M.lerp(38, cruise, M.smoothstep(share, BEFORE_MOON + 0.02, 0.45)) : cruise
      const size = SIZE * (1 + 0.3 * M.smoothstep(far, 220, 620)), across = (LENGTH * size * host.shared.uHeight.value) / (2 * lens * far)
      // Not at the same place going as coming, or it would change its mind on the way.
      plain = across < (plain ? SMALL * 1.1 : SMALL)
      mesh.geometry.setDrawRange(plain ? whole : 0, plain ? Infinity : whole)
      share += (elapsed * speed) / long
      glows.now.value += elapsed
      stride.value = (stride.value + elapsed * 1.75) % 64
      wave.value = 0.1 + 0.42 * Math.sin(glows.now.value * 6.4)
      shown.value = M.smoothstep(share, 0, 0.07) * (byMoon ? 1 : 1 - M.smoothstep(share, 0.95, 1))
      for (let i = 0; i < units.length; i += 1) {
        const gone = i === 0 ? 0 : PAIRS[i - 1]!, t = share + (gone * size) / long
        const l = heading(t, Z).length()
        X.crossVectors(UP, Z).normalize()
        const bank = M.clamp((turning(t, bend).dot(X) / (l * l)) * speed * speed * 0.055, -0.55, 0.55)
        Z.divideScalar(l)
        curve(t, here)
        here.y += Math.sin(stride.value * 6.2832 * (i ? 1 : 0.5) - i * 1.1) * (i ? 0.1 : 0.16)
        stand(units[i]!, here, bank, size)
      }
      const beat = (stride.value + LEAD_BEAT) * 6.2832, nose = lamps[LANTERNS.length]!.at
      nose[1] = NOSE[1] + 0.07 * Math.sin(beat - 0.6) + 0.085 * Math.sin(beat + 0.9) * NOSE[2]
      for (let i = 0; i < lamps.length; i += 1) glows.place(i, units)
      hearth.value.set(0, 1.9, 1.5, 0).applyMatrix4(units[0]!)
      hearth.value.w = 3.4 * size
      // Off the runners, and off the hooves.
      for (owed += elapsed * 148; owed >= 1; owed -= 1) {
        const unit = random() < 0.62 ? 0 : 1 + Math.floor(random() * PAIRS.length)
        here.set((random() - 0.5) * 1.1, 0.1 + random() * 0.3, unit ? random() * 0.8 - 0.5 : -1.6 + random()).applyMatrix4(units[unit]!)
        glows.let(here)
      }
      bounds.center.set(0, 1, LENGTH * 0.4).applyMatrix4(units[0]!)
      bounds.radius = LENGTH * size + speed * LIFE
      if (share >= 1) {
        mesh.visible = false
        embers = LIFE
        for (let i = 0; i < lamps.length; i += 1) glows.place(i, units, false)
      }
      glows.send()
    },
  }
}

/** Metres to where it is drawn, and how much smaller than it is: a kilometre up and four away, seen a little larger than it would be. */
const AWAY = 1300, SHRUNK = 0.95

export function buildAirliner(host: ExtraHost, moon: THREE.Vector3, sight: Sight) {
  const { x, y, z } = SPAN
  // Red to port, green to starboard, white behind; a flash at each tip, a red one on the back and another under the belly; and the lamps it lands with, for whoever it comes towards.
  const lamps: Lamp[] = [
    { unit: 0, at: [x, y, z], light: [2, 0.1, 0.06], size: 5.5 }, { unit: 0, at: [-x, y, z], light: [0.08, 1.7, 0.4], size: 5.5 }, { unit: 0, at: [0, 1.4, -18.8], light: [1.1, 1.1, 1.15], size: 4.5 },
    { unit: 0, at: [x, y, z - 0.6], light: [2.4, 2.5, 2.8], size: 15 }, { unit: 0, at: [-x, y, z - 0.6], light: [2.4, 2.5, 2.8], size: 15 },
    { unit: 0, at: [0, 2.4, 1], light: [2.2, 0.12, 0.06], size: 10 }, { unit: 0, at: [0, -2.4, 1], light: [2.2, 0.12, 0.06], size: 10 },
    { unit: 0, at: [2.4, -1, 5], light: [1.8, 1.65, 1.35], size: 9 }, { unit: 0, at: [-2.4, -1, 5], light: [1.8, 1.65, 1.35], size: 9 },
  ]
  const { mesh, glows, units, shown, bounds, show } = flyer(host, moon, sculptPlane(), 1, lamps, 0, { CLOUDED: '' })
  const from = new THREE.Vector3(), to = new THREE.Vector3(), here = new THREE.Vector3()
  let share = 2, long = 1
  return {
    objects: [mesh, glows.points],
    get up(): boolean { return share < 1 },
    launch(eye: THREE.Vector3): void {
      const edge = sight.through(1, 0, eye, X), level = Math.hypot(edge.x, edge.z), middle = sight.through(0, 0, eye, Y), flat = Math.hypot(middle.x, middle.z) || 1
      const half = Math.min(1.1, Math.acos(M.clamp((edge.x * middle.x + edge.z * middle.z) / (level * flat || 1), -1, 1)) + 0.09)
      // Under the header and over the sierras, whatever the screen: a phone has more sky than a desk.
      const roof = Math.asin(sight.through(0, 0.8, eye, Z).y), height = AWAY * Math.tan(roof < 0.05 ? 0.09 : M.lerp(Math.max(0.035, roof * 0.55), Math.min(0.5, roof), Math.random()))
      const side = Math.random() < 0.5 ? -1 : 1, reach = AWAY * Math.tan(half), slant = (Math.random() - 0.5) * 0.24, climb = (Math.random() - 0.5) * 0.02
      here.set(middle.x / flat, 0, middle.z / flat)
      to.crossVectors(here, UP).multiplyScalar(side * reach)
      from.copy(here).multiplyScalar(AWAY).addScaledVector(to, -1).addScaledVector(here, -slant * reach)
      to.addScaledVector(here, AWAY + slant * reach)
      from.y = height - climb * reach
      to.y = height + climb * reach
      long = from.distanceTo(to)
      share = 0
      show(true)
    },
    update(elapsed: number, eye: THREE.Vector3): void {
      if (share >= 1) return
      share += (elapsed * 47) / long
      glows.now.value += elapsed
      const t = glows.now.value
      // Too far for the eye's own journeys to count: it goes with it.
      here.lerpVectors(from, to, share).add(eye)
      Z.subVectors(to, from).normalize()
      const facing = Z.dot(AT.copy(here).sub(eye)) / -AWAY
      stand(units[0]!, here, 0, SHRUNK)
      shown.value = M.smoothstep(share, 0, 0.03) * (1 - M.smoothstep(share, 0.97, 1))
      for (let i = 0; i < lamps.length; i += 1) glows.place(i, units, i < 3 || (i < 5 ? t % 1.24 < 0.07 : i < 7 ? (t + 0.5) % 1.12 < 0.13 : facing > 0.3))
      glows.send()
      bounds.center.copy(here)
      bounds.radius = 30
      if (share >= 1) show(false)
    },
  }
}
