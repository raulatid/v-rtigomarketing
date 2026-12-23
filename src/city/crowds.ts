/** Those on foot. Only the street needs them: they are fetched the first time somebody goes down to it. */
import * as THREE from 'three'
import { PEDESTRIAN_CLASS } from './format'
import { byDyke, DYKE, DYKE_LINE, DYKE_SOUTH, onDyke } from './grounds'
import { jointKey, jointsOf, startsOf } from './joints'
import type { Materials } from './materials'
import { Crowd } from './nearField'
import { walkers } from './markets'
import { along, isRoad, type Path, type Spot, type Terrain } from './paths'
import { dress, has, POSE, stand, strideAt, Troupe, walk, type Arms, type Kind, type Look, type Pose } from './people'
import { PEOPLE_FRAGMENT, PEOPLE_VERTEX, SHADOW_FRAGMENT, SHADOW_VERTEX, WEARS } from './peopleShader'
import { PLACES } from './places'
import { seeded } from './shape'

/** Somebody of a party: their place in it, and where they are by now. */
interface Person { look: Look; arms: Arms; left: number; back: number; turn: number; gaze: number; tilt: number; x: number; z: number; yaw: number; phase: number; pace: number; awayX: number; awayZ: number }
type Doing = 'walk' | 'window' | 'chat' | 'wait'
/** Those who go together, or stand together. */
interface Party { people: Person[]; doing: Doing; path: Path; s: number; way: 1 | -1; side: number; speed: number; x: number; z: number; yaw: number; wide: number; /** Only ever at the counter of a stall. */ buys: boolean }

const ALONE: readonly Kind[] = ['man', 'man', 'longCoat', 'longCoat', 'jacket', 'jacket', 'puffer', 'puffer', 'elder']
const COMPANY: readonly (readonly (readonly Kind[])[])[] = [
  [['man', 'longCoat'], ['man', 'longCoat'], ['man', 'jacket'], ['puffer', 'jacket'], ['puffer', 'jacket'], ['longCoat', 'jacket'], ['elder', 'man'], ['elder', 'longCoat'], ['puffer', 'puffer'], ['longCoat', 'child'], ['man', 'child']],
  [['man', 'child', 'longCoat'], ['jacket', 'child', 'puffer'], ['jacket', 'jacket', 'puffer'], ['longCoat', 'elder', 'man'], ['puffer', 'puffer', 'puffer'], ['longCoat', 'jacket', 'longCoat']],
  [['man', 'longCoat', 'child', 'child'], ['puffer', 'jacket', 'puffer', 'jacket'], ['man', 'longCoat', 'man', 'jacket'], ['elder', 'elder', 'longCoat', 'child']],
]

const SQUARES: readonly string[] = ['La Catedral', 'Ayuntamiento', 'Santo Domingo', 'Teatro Romea', 'Plaza de las Flores']
/** The map has no line across a square, and people do cross them: from one side to another, over the paving. */
function squareLines(terrain: Terrain): Path[] {
  return PLACES.filter(({ name }) => SQUARES.includes(name)).flatMap(({ x, z }) => {
    const ends = Array.from({ length: 7 }, (_, i) => {
      const a = (i / 7) * Math.PI * 2 + 0.3
      let d = 0
      while (d < 46 && terrain.kind(x + Math.cos(a) * (d + 2), z + Math.sin(a) * (d + 2)) === 0) d += 0.5
      return { x: x + Math.cos(a) * d, z: z + Math.sin(a) * d, d }
    }).filter((end) => end.d > 7)
    return ends.flatMap((from, i) => [2, 3].flatMap((skip): Path[] => {
      const to = ends[(i + skip) % ends.length]!, length = Math.hypot(to.x - from.x, to.z - from.z)
      if (length < 12) return []
      for (let s = 1; s < length; s += 1) if (terrain.kind(from.x + ((to.x - from.x) * s) / length, from.z + ((to.z - from.z) * s) / length) !== 0) return []
      return [{ name: '', festive: false, width: 6, kind: PEDESTRIAN_CLASS, way: 0, lanes: 1, points: Float32Array.of(from.x, from.z, to.x, to.z), at: Float32Array.of(0, length), length }]
    }))
  })
}

/** The Malecón stands as a wall for whoever rides; on top of it people walk, on what the stalls leave free. */
const upThere = (x: number, z: number): boolean => { if (x > -462 || !onDyke(x, z)) return false; const { aside } = byDyke(x, z); return aside > -1.35 && aside < DYKE_SOUTH - 0.5 }
function promenade(): Path {
  const points: number[] = [], at: number[] = []
  let length = 0
  DYKE_LINE.forEach(([x, z], i) => {
    const [ax, az] = DYKE_LINE[Math.max(0, i - 1)]!, [bx, bz] = DYKE_LINE[Math.min(DYKE_LINE.length - 1, i + 1)]!, l = Math.hypot(bx - ax, bz - az), px = x - ((bz - az) / l) * 1.3, pz = z + ((bx - ax) / l) * 1.3
    if (i) length += Math.hypot(px - points[points.length - 2]!, pz - points[points.length - 1]!)
    points.push(px, pz)
    at.push(length)
  })
  return { name: '', festive: true, width: 5, kind: PEDESTRIAN_CLASS, way: 0, lanes: 1, points: Float32Array.from(points), at: Float32Array.from(at), length }
}

/** Those on foot: alone, in twos and threes, or stopped before a window. They come from out of sight, and go round walls, one another and the scooter. */
export function buildPeople(streets: Path[], terrain: Terrain, materials: Materials, small: boolean) {
  const material = new THREE.ShaderMaterial({ uniforms: { ...materials.prop.uniforms }, vertexShader: PEOPLE_VERTEX, fragmentShader: PEOPLE_FRAGMENT, side: THREE.DoubleSide })
  const random = seeded(2412)
  const pick = <T>(list: readonly T[]): T => list[Math.floor(random() * list.length)]!
  const MANY = small ? 84 : 200, REACH = 105, AHEAD = 1.7
  const paths = [...streets, ...squareLines(terrain), promenade()], starts = startsOf(paths, 9), joints = jointsOf(paths)
  const spot: Spot = { x: 0, z: 0, dx: 1, dz: 0 }, pose: Pose = new Float32Array(POSE)

  const parties: Party[] = []
  const BUYERS = small ? 24 : 64
  for (let count = 0; count < MANY + BUYERS;) {
    const buys = count >= MANY, r = random(), size = r < 0.36 ? 1 : r < 0.8 ? 2 : r < 0.93 || buys ? 3 : 4, stopped = random() < 0.26
    const kinds = size === 1 ? [pick(ALONE)] : pick(COMPANY[size - 2]!)
    const doing: Doing = buys ? 'window' : !stopped ? 'walk' : size === 1 ? (random() < 0.5 ? 'window' : 'wait') : random() < 0.4 ? 'window' : 'chat'
    const ring = 0.36 + size * 0.07
    const people = kinds.map((kind, i): Person => {
      const look = dress(kind, random), a = (i / size) * Math.PI * 2, r = random()
      // Four go two by two; fewer, side by side.
      const row = size === 4 ? Math.floor(i / 2) : 0, wide = size === 4 ? 2 : size
      const arms: Arms = doing === 'wait' ? (r < 0.7 ? 'phone' : 'pockets') : doing === 'chat' ? (r < 0.62 ? 'talk' : 'pockets') : r < (kind === 'child' ? 0 : doing === 'window' ? 0.5 : 0.3) ? 'pockets' : size === 1 && r > 0.88 ? 'phone' : 'swing'
      if (arms === 'phone') look.wears += 2 ** WEARS.phone
      // A hand in a pocket is not there to be drawn, unless it carries something.
      if (arms === 'pockets') look.wears += (kind === 'elder' && has(look.wears, 'bag') ? 0 : 2 ** WEARS.pocketL) + (has(look.wears, 'shopping') ? 0 : 2 ** WEARS.pocketR)
      return {
        look, arms, x: Infinity, z: Infinity, yaw: 0, phase: random(), pace: 0, awayX: 0, awayZ: 0,
        left: doing === 'chat' ? Math.sin(a) * ring : ((i % 2 + (size === 4 ? 0 : i - (i % 2))) - (wide - 1) / 2) * 0.62 + (random() - 0.5) * 0.08,
        back: doing === 'chat' ? -Math.cos(a) * ring : row * 0.95 + random() * (size > 1 ? 0.22 : 0),
        turn: doing === 'chat' ? a + Math.PI : (random() - 0.5) * (doing === 'walk' ? 0 : 0.5),
        // The tall look down at the short.
        gaze: size > 1 && doing === 'walk' ? (i === 0 ? 0.35 : -0.3) * (random() < 0.6 ? 1 : 0) : 0,
        tilt: doing === 'window' ? 0.12 : 0,
      }
    })
    const slow = kinds.includes('elder') ? 0.78 : kinds.includes('child') ? 0.86 : 1
    parties.push({ people, doing, path: paths[0]!, s: 0, way: 1, side: 0, speed: (size > 1 ? 0.95 + random() * 0.25 : 1.05 + random() * 0.4) * slow, x: Infinity, z: Infinity, yaw: 0, wide: doing === 'chat' ? ring + 0.25 : (Math.min(2, size) + (size === 3 ? 1 : 0)) * 0.31, buys })
    count += size
  }

  const troupe = new Troupe(parties.flatMap((party) => party.people.map((person) => person.look)), material)
  const flat = new THREE.PlaneGeometry(3.2, 3.2).rotateX(-Math.PI / 2)
  const shadows = new Crowd(flat, new THREE.ShaderMaterial({
    uniforms: material.uniforms, vertexShader: SHADOW_VERTEX, fragmentShader: SHADOW_FRAGMENT, transparent: true, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8, blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor,
  }), 90)
  troupe.group.add(shadows.mesh)

  const candidates: number[] = []
  const free = (path: Path, x: number, z: number): boolean => { const kind = terrain.kind(x, z); return kind === 0 || (kind === 3 && !isRoad(path)) || (kind === 1 && upThere(x, z)) }
  /** From the line at `spot` to a wall, or as far as people stray from it: a square is walked all over. */
  const roomBeside = (hand: number): number => upThere(spot.x, spot.z) ? 1.9 : Math.max(0, terrain.reach(spot.x, spot.z, -spot.dz * hand, spot.dx * hand, 11) - 1)
  /** Puts a party down somewhere between two distances; false when there was no room where it looked. */
  const place = (party: Party, eye: THREE.Vector3, from: number): boolean => {
    if (party.buys) {
      const { counters } = terrain, near: number[] = []
      for (let i = 0; i < counters.length; i += 3) { const d = Math.hypot(counters[i]! - eye.x, counters[i + 1]! - eye.z); if (d >= from && d < REACH) near.push(i) }
      for (let tries = 0; tries < 4 && near.length; tries += 1) {
        const i = pick(near), yaw = counters[i + 2]!, slip = (random() - 0.5) * 1.6, x = counters[i]! + Math.cos(yaw) * slip, z = counters[i + 1]! - Math.sin(yaw) * slip
        if ((terrain.kind(x, z) === 0 || upThere(x, z)) && !parties.some((other) => other !== party && Math.hypot(other.x - x, other.z - z) < other.wide + party.wide + 0.2)) {
          Object.assign(party, { x, z, yaw })
          for (const person of party.people) Object.assign(person, { x: Infinity, awayX: 0, awayZ: 0 })
          return true
        }
      }
      return false
    }
    candidates.length = 0
    starts.around(eye.x, eye.z, from, REACH, (o) => candidates.push(o))
    for (let tries = 0; tries < 12 && candidates.length; tries += 1) {
      const o = pick(candidates), path = paths[starts.data[o + 2]!]!
      // The streets with lights over them are the ones people go to; few walk where cars do.
      if (random() < (path.festive ? 0 : isRoad(path) ? 0.86 : 0.72)) continue
      along(path, starts.data[o + 3]!, spot)
      const px = -spot.dz, pz = spot.dx, hand = random() < 0.5 ? -1 : 1
      let side = isRoad(path) ? hand * (path.width / 2 + 1.1 + random() * 1.1) : hand * roomBeside(hand) * random()
      let yaw = Math.atan2(spot.dx, spot.dz)
      if (party.doing === 'window' || party.doing === 'wait') {
        const wall = terrain.reach(spot.x, spot.z, px * hand, pz * hand, 14)
        if (wall >= 14 || wall < 1.5) continue
        let to = wall
        while (to > wall - 0.6 && terrain.kind(spot.x + px * hand * to, spot.z + pz * hand * to) === 1) to -= 0.1
        side = hand * (to - (party.doing === 'window' ? 0.75 + random() * 0.4 : 0.35))
        yaw = Math.atan2(px * hand, pz * hand) + (party.doing === 'wait' ? Math.PI : 0)
      }
      const x = spot.x + px * side, z = spot.z + pz * side
      if (!upThere(x, z) && (terrain.kind(x, z) !== 0 || (party.doing === 'chat' && !terrain.fits(x, z, party.wide + 0.3)))) continue
      if (parties.some((other) => other !== party && Math.hypot(other.x - x, other.z - z) < other.wide + party.wide + 0.5)) continue
      Object.assign(party, { path, s: starts.data[o + 3]!, way: hand, side, x, z, yaw: party.doing === 'walk' && hand < 0 ? yaw + Math.PI : yaw })
      for (const person of party.people) Object.assign(person, { x: Infinity, awayX: 0, awayZ: 0 })
      return true
    }
    return false
  }

  /** Round the corner, or back. */
  const turnOff = (party: Party): void => {
    const { path } = party, end = party.way > 0 ? path.at.length - 1 : 0
    const ways = (joints.get(jointKey(path.points[end * 2]!, path.points[end * 2 + 1]!)) ?? []).filter((joint) => joint.path !== path && joint.path.length > 6)
    const lit = ways.filter((joint) => joint.path.festive), quiet = ways.filter((joint) => !isRoad(joint.path))
    const next = lit.length && random() < 0.8 ? pick(lit) : quiet.length ? pick(quiet) : ways.length ? pick(ways) : null
    if (!next) {
      party.way = party.way === 1 ? -1 : 1
      return
    }
    party.path = next.path
    party.s = next.s
    party.way = next.s < 1 ? 1 : next.s > next.path.length - 1 ? -1 : random() < 0.5 ? 1 : -1
    along(next.path, next.s, spot)
    const off = (party.x - spot.x) * -spot.dz + (party.z - spot.z) * spot.dx, hand = off < 0 ? -1 : 1
    party.side = isRoad(next.path) ? hand * (next.path.width / 2 + 1.1 + random()) : hand * Math.min(Math.abs(off), roomBeside(hand))
  }

  /** One step of the one who leads: towards a point a little ahead, on the side they keep to. Far off, nobody minds if they brush past. */
  const lead = (party: Party, step: number, seen: boolean): boolean => {
    if (party.s + party.way * AHEAD < 0 || party.s + party.way * AHEAD > party.path.length) turnOff(party)
    const { path } = party
    along(path, Math.min(path.length, Math.max(0, party.s + party.way * AHEAD)), spot)
    const px = -spot.dz, pz = spot.dx, hand = Math.sign(party.side) || 1
    const sides = isRoad(path) ? [party.side, party.side - hand * 0.6, party.side + hand * 0.7] : [party.side, party.side * 0.5, 0]
    const side = sides.find((o) => free(path, spot.x + px * o, spot.z + pz * o))
    if (side === undefined) return false
    let tx = spot.x + px * side, tz = spot.z + pz * side
    const hx = Math.sin(party.yaw), hz = Math.cos(party.yaw)
    // Whoever comes the other way, or stands there, is passed on the freer side.
    let shift = 0
    if (seen) for (const other of parties) {
      const dx = other.x - party.x, dz = other.z - party.z
      if (other === party || Math.abs(dx) > 4 || Math.abs(dz) > 4) continue
      const ahead = dx * hx + dz * hz, left = dx * hz - dz * hx, need = party.wide + other.wide + 0.3
      if (ahead > 0 && ahead < 3.6 && Math.abs(left) < need) shift += (left > 0 ? -1 : 1) * (need - Math.abs(left)) * Math.min(1, (3.8 - ahead) / 2)
    }
    shift = Math.max(-1.4, Math.min(1.4, shift))
    if (free(path, tx + hz * shift, tz - hx * shift)) { tx += hz * shift; tz -= hx * shift }
    let turn = Math.atan2(tx - party.x, tz - party.z) - party.yaw
    turn = Math.atan2(Math.sin(turn), Math.cos(turn))
    party.yaw += Math.max(-2.4 * step, Math.min(2.4 * step, turn * Math.min(1, step * 4)))
    const pace = party.speed * (Math.abs(turn) > 1 ? 0.4 : 1) * step, x = party.x + Math.sin(party.yaw) * pace, z = party.z + Math.cos(party.yaw) * pace
    if (terrain.kind(x, z) !== 1 || terrain.kind(party.x, party.z) === 1) { party.x = x; party.z = z } else if (terrain.kind(x, party.z) !== 1) party.x = x; else if (terrain.kind(party.x, z) !== 1) party.z = z
    party.s += party.way * pace * Math.min(2, Math.max(0, 1 + (AHEAD - Math.hypot(tx - party.x, tz - party.z)) * 0.9))
    return true
  }

  let time = 0, lastX = Infinity, lastZ = Infinity
  const update = (eye: THREE.Vector3, rider: THREE.Vector3 | null, step: number): void => {
    troupe.start()
    shadows.start()
    walkers.out = true
    if (eye.y < 45) {
      time += step
      // Whoever has just got here, or is still coming down, finds the street full already.
      const landing = eye.y > 8 || Math.abs(eye.x - lastX) + Math.abs(eye.z - lastZ) > 30
      lastX = eye.x
      lastZ = eye.z
      let moves = landing ? Infinity : 5
      for (const party of parties) {
        const far = Math.hypot(party.x - eye.x, party.z - eye.z)
        const lost = far > REACH + 15 || (party.doing === 'walk' && !lead(party, step, far < 60) && far > 40)
        if (lost && (moves-- <= 0 || !place(party, eye, landing ? 3 : 55))) { party.x = Infinity; continue }
        const hx = Math.sin(party.yaw), hz = Math.cos(party.yaw)
        for (const person of party.people) {
          let tx = party.x + hz * person.left - hx * person.back, tz = party.z - hx * person.left - hz * person.back
          // Where two do not fit, one falls behind.
          if (party.doing === 'walk' && !free(party.path, tx, tz)) { tx = party.x + hz * person.left * 0.2 - hx * (person.back + 0.7); tz = party.z - hx * person.left * 0.2 - hz * (person.back + 0.7) }
          let awayX = 0, awayZ = 0
          if (rider && person.x !== Infinity) {
            const rx = person.x - rider.x, rz = person.z - rider.z, near = Math.hypot(rx, rz) || 1
            if (near < 4) { awayX = (rx / near) * (4 - near) * 0.5; awayZ = (rz / near) * (4 - near) * 0.5 }
            if (terrain.kind(tx + awayX, tz + awayZ) === 1) awayX = awayZ = 0
          }
          const soon = Math.min(1, step * 5)
          person.awayX += (awayX - person.awayX) * soon
          person.awayZ += (awayZ - person.awayZ) * soon
          tx += person.awayX
          tz += person.awayZ
          const fresh = person.x === Infinity, x = fresh ? tx : person.x + (tx - person.x) * soon, z = fresh ? tz : person.z + (tz - person.z) * soon
          const gone = fresh ? 0 : Math.hypot(x - person.x, z - person.z), { look } = person
          person.x = x
          person.z = z
          person.yaw = party.yaw + person.turn
          if (party.doing === 'walk') {
            person.pace = fresh ? party.speed : person.pace + (gone / step - person.pace) * Math.min(1, step * 4)
            const stride = strideAt(person.pace / look.height)
            // Steps are counted by the ground covered, so that feet do not slide.
            person.phase += gone / Math.max(0.3, stride * look.height)
            walk(pose, look, person.phase, stride, person.arms, time)
            pose[16]! += person.gaze * (0.5 + 0.5 * Math.sin(time * 0.35 + look.chance * 9))
          } else stand(pose, look, person.arms, time, person.gaze, person.tilt)
          const away = Math.hypot(x - eye.x, z - eye.z)
          const floor = x < -437 && onDyke(x, z) ? DYKE : 0 // up on the Malecón
          troupe.add(look, pose, x, floor, z, person.yaw, Math.hypot(away, eye.y - 1.5))
          if (away < 75) shadows.add(x, floor + 0.012, z, 0)
        }
      }
    }
    troupe.finish()
    shadows.finish()
  }
  return { group: troupe.group, update, parties }
}
export type Pedestrians = ReturnType<typeof buildPeople>
