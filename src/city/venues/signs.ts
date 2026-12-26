/**
 * The words over the buildings that open, standing in the air where their searchlights meet: neon, tubes of glass with
 * their light inside and its glow round them. They keep their size on the screen, so that they read from anywhere and
 * never cover the town.
 */
import * as THREE from 'three'
import type { Shared } from '../materials'
import { atOnce, type Turns } from '../turns'
import { AIR, bent, blow, glow, GLOW_MOST, type Glass } from './neon'
import { LETTERS, type Spot, WORDS } from './signLetters'
import { GATES, type PlaceId, type VenueId } from './venue'

export const SIGNS = Object.keys(GATES) as VenueId[]
/** Words to a mesh: as many as the shader keeps, so that however many there are it is always the same one. */
export const TOGETHER = 3
/** A word over the city: the thing it names, how high that is, and the colour of its gas. */
export interface Sign { id: PlaceId; spot: { x: number; z: number; height: number }; tint: readonly [number, number, number] }
/** In capitals' heights: half the thickness of the glass. And the pixels it never goes under, or on a phone the letters would break up. */
const GLASS = 0.031, THINNEST = 0.8
/** How high a word is with its accent. */
const TALL = 1.4
/** Of the picture's height, how much a capital takes: on a desk and on an upright phone. */
const SHARE = { wide: 0.032, tall: 0.0235 }
/** Of an upright picture's width, what the longest word may take. */
const ACROSS = 0.64
/** Metres: from the next street they do grow, and from the far end of the plain they do shrink. */
const SMALLEST = 4.5, LARGEST = 60
/** A finger needs this many pixels up and down. */
const FINGER = 48
/** In halves of the picture's width: how close to its edge a word may stand. */
const MARGIN = 0.05
/** In halves of its height: how far out of the picture a building still has its word. Where there is no room for the menu, all the way round the flight. */
const REACH = { desk: 0.75, phone: 1.7 }
/** Pixels at the top that belong to the header. */
export const HEADER = 84
/**
 * With the city as a map there are eight, all of a size however far: pixels of a capital, by the height of the picture and never over
 * what the longest takes of its width; from the middle of one to the middle of the next over it; and to the edge of the picture.
 */
const NAMES = { share: 0.024, least: 13, across: 0.0384, apart: 38, edge: 18 } as const
export const nameSize = (width: number, height: number): number => Math.min(Math.max(NAMES.least, height * NAMES.share), width * NAMES.across)
/** Metres from the eye at which they all stand: as far as the things themselves, the air would put the furthest out. */
const NAMED = 200
/** What they all burn with, whatever the gas of each is from the air: gold, and how much of the white of a neon there is in its middle, of the 1 that the others have. */
export const GOLD = [1, 0.5, 0.045, 0.2] as const
/** How much a name grows under the hand. */
const GROWS = 0.12
/** The thread from a name to its place: half of the width of its light, in heights of a capital, and how much of the glass of the letters it has. */
const THREAD = { light: 0.42, glass: 0.7, points: 8 } as const
/** Of the way to its building, where a word stands: seen the same, and with no roof before it. */
const NEARER = 0.2
/** Halves of a word that its searchlights go along with it when the edge pushes it aside: further, they would lie down under the letters. */
const FOLLOW = 0.35
/** Seconds until the searchlights are up, and then for a word to be written. */
const RAISED = 0.35, WRITTEN = 1.1

const VERTEX = /* glsl */ `
attribute vec3 aLetter; // which word, its place in it (0 to 1), whether it is the arrow
attribute vec2 aGlow; // where it is in the picture of the glow; under 0, it is glass
uniform vec4 uAt[3]; // foot of the word's middle, height of a capital
uniform vec3 uAcross[3], uUp[3];
uniform vec4 uTint[3]; // the colour of its gas, and how white its middle burns
uniform vec3 uHot, uWritten;
uniform float uTime, uFogDensity, uGlass;
varying vec3 vSkin;
varying vec4 vTint;
varying vec2 vGlow, vPlace;
varying float vHot, vWritten, vClear;
void main() {
  int k = int(aLetter.x + 0.5);
  vec4 at = uAt[k];
  vec3 across = uAcross[k], up = uUp[k], ahead = cross(across, up);
  vHot = k == 0 ? uHot.x : k == 1 ? uHot.y : uHot.z;
  vWritten = k == 0 ? uWritten.x : k == 1 ? uWritten.y : uWritten.z;
  vec3 p = position + normal * uGlass;
  vec3 world = at.xyz + (across * p.x + up * p.y + ahead * p.z) * at.w;
  vSkin = vec3(normal.xy, dot(across * normal.x + up * normal.y + ahead * normal.z, normalize(cameraPosition - world)));
  vTint = uTint[k];
  vGlow = aGlow;
  // The arrow asks to be followed: every now and then it burns brighter.
  vPlace = vec2(aLetter.y, aLetter.z * pow(max(0.0, sin(uTime * 2.2)), 6.0));
  vClear = exp(-distance(cameraPosition, world) * uFogDensity * ${(0.1 / NEARER).toFixed(2)});
  gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.0);
}
`
const FRAGMENT = /* glsl */ `
uniform sampler2D uGlow;
uniform float uShow;
varying vec3 vSkin;
varying vec4 vTint;
varying vec2 vGlow, vPlace;
varying float vHot, vWritten, vClear;
void main() {
  // One letter after another, each catching as neon does: it blinks, goes out, and stays.
  float t = clamp(vWritten * 1.6 - min(vPlace.x, 1.0) * 0.6, 0.0, 1.0);
  float lit = max(step(0.12, t) * step(t, 0.2) * 0.6, max(step(0.3, t) * step(t, 0.36) * 0.35, smoothstep(0.46, 0.62, t)));
  // The air about them has no such edges: it would show as a square round each letter.
  if (vGlow.x > -0.5) lit = max(max(0.0, 1.0 - abs(t - 0.16) / 0.13) * 0.4, max(max(0.0, 1.0 - abs(t - 0.33) / 0.12) * 0.22, smoothstep(0.4, 0.72, t)));
  lit *= uShow * vClear;
  if (lit < 0.004) discard;
  float strong = 1.0 + 0.3 * vHot + 0.45 * vPlace.y;
  if (vGlow.x < -0.5) {
    // The gas burns in the middle of the glass and its colour stays in the walls.
    float core = smoothstep(0.25, 1.0, vSkin.z);
    vec3 color = mix(vTint.rgb * 1.05 + 0.05, vec3(1.0), min(1.0, 0.2 + 0.52 * core * strong) * vTint.a);
    gl_FragColor = vec4(color, 1.0);
    #include <colorspace_fragment>
  } else {
    vec2 spread = texture2D(uGlow, vGlow).rg * ${GLOW_MOST.toFixed(1)};
    // It lights the air, and what is behind loses by comparison: that is what makes it read over a lit street.
    gl_FragColor = vec4(pow(vTint.rgb, vec3(0.4545)) * (spread.r * 0.34 + spread.g * 0.26) * strong, min(0.5, spread.g * 0.34 + spread.r * 0.1));
  }
  gl_FragColor *= lit;
}
`

interface Written { lines: Spot[][]; places: { glyph: string; x: number }[]; wide: number }
/** Where each letter of a word goes, and the lines of all of it, from its left edge. The arrow is one more letter. */
export function spell(word: string): Written {
  const places: Written['places'] = [], lines: Spot[][] = []
  let x = 0
  ;[...word, '→'].forEach((glyph, i) => {
    const { wide, air, lines: drawn } = LETTERS[glyph]!
    if (i) x += air[0]
    if (drawn.length) places.push({ glyph, x })
    for (const line of drawn) lines.push(bent(line).map(([u, y]): Spot => [u + x, y]))
    x += wide + air[1]
  })
  return { lines, places, wide: x }
}

function* write(ids: readonly PlaceId[], tied: boolean): Turns<{ geometry: THREE.BufferGeometry; widths: number[]; texture: THREE.DataTexture }> {
  const words = ids.map((id) => spell(WORDS[id])), glass: Glass = { middle: [], skin: [], index: [] }, letter: number[] = [], shine: number[] = []
  // A thread has its own row in the picture of the glow: a straight tube that comes from outside it, and ends.
  const light = glow(tied ? [...words, { lines: [[[0.1 - AIR, TALL / 2], [0.5, TALL / 2]]], wide: 1 }] : words, TALL), rows = words.length + Number(tied)
  yield
  if (tied) words.forEach((_, k) => {
    // Its points are put in their place in each picture (`tie`): first the light, side and side, and over it the tube.
    for (const lit of [true, false]) for (const end of [0, 1]) for (const side of [-1, 1]) {
      glass.middle.push(0, 0, 0)
      glass.skin.push(lit ? 0 : side * THREAD.glass, 0, 0)
      shine.push(...(lit ? [(AIR + (end ? -0.6 : 0.62)) / light.wide, (words.length + 0.5 + side * 0.5) / rows] : [-1, -1]))
      letter.push(k, end * 0.25, 0)
    }
    for (const a of [k * THREAD.points, k * THREAD.points + 4]) glass.index.push(a, a + 1, a + 3, a, a + 3, a + 2)
  })
  for (const [k, { places, wide }] of words.entries()) {
    // The glow first, a little behind the glass: in strips, for each to be lit with its letter.
    const foot = glass.middle.length / 3, strips = 12, w = wide + AIR * 2
    for (let i = 0; i <= strips; i += 1) for (const top of [0, 1]) {
      const x = (w * i) / strips
      glass.middle.push(x - AIR - wide / 2, light.tall * top - AIR, -0.12)
      glass.skin.push(0, 0, 0)
      shine.push(x / light.wide, (k + top) / rows)
      letter.push(k, Math.min(1, Math.max(0, (x - AIR) / wide)), 0)
    }
    for (let i = 0; i < strips; i += 1) { const a = foot + i * 2; glass.index.push(a, a + 2, a + 3, a, a + 3, a + 1) }
    for (const { glyph, x } of places) for (const line of LETTERS[glyph]!.lines) {
      blow(glass, bent(line), x - wide / 2)
      while (letter.length < glass.middle.length) { letter.push(k, x / wide, glyph === '→' ? 1 : 0); shine.push(-1, -1) }
    }
    yield
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(glass.middle, 3))
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(glass.skin, 3))
  geometry.setAttribute('aLetter', new THREE.Float32BufferAttribute(letter, 3))
  geometry.setAttribute('aGlow', new THREE.Float32BufferAttribute(shine, 2))
  geometry.setIndex(glass.index)
  return { geometry, widths: words.map(({ wide }) => wide), texture: light.texture }
}

interface Box { x: number; y: number; w: number; h: number }
/** Where one word is this frame: in the town, and on the picture (-1 to 1 both ways). */
interface Placed extends Sign { at: THREE.Vector4; /** The colour it has now. */ gas: THREE.Vector4; lit: THREE.Vector4; across: THREE.Vector3; up: THREE.Vector3; wide: number; box: Box | null; lift: number; kept: number; far: number; /** Seconds since it began to be written, those of the map; and which of its mesh it is. */ clock: number; slot: number; page: Page }
interface Page { mesh: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>; words: Placed[]; written: THREE.Vector3; hot: THREE.Vector3 }

/** How far up a word has to go to clear the ones in front of it, in the picture's own measure; or down, if up there it would run into the header. `apart`: from middle to middle, at least. */
export function clearance(own: Box, front: readonly Box[], ceiling = Infinity, apart = 0): number {
  const going = (way: 1 | -1): number => {
    let off = 0
    // Over one it may run into another that it had already passed.
    for (let moved = true, left = front.length; moved && left; left -= 1) {
      moved = false
      for (const one of front) {
        const clear = Math.max(one.h + own.h * 2.2, apart)
        if (Math.abs(one.x - own.x) > one.w + own.w + 0.03 || Math.abs(one.y - (own.y + off)) > clear - 1e-6) continue
        off = one.y + way * clear - own.y
        moved = true
      }
    }
    return off
  }
  const up = going(1)
  return up && own.y + up + own.h > ceiling ? going(-1) : up
}

/** Where the middle of a word goes so that all of it is in the picture: a building at the side keeps it at the edge, as a signpost, and one that is too tall under the header. */
export function whole({ x, y, w, h }: Box, margin: number, ceiling: number): [number, number] {
  const edge = Math.max(0, 1 - w - margin)
  return [Math.max(-edge, Math.min(edge, x)), Math.min(y, ceiling - h)]
}

/** The place of the town that is seen at a point of the picture, this far from the eye. */
const through = (to: THREE.Vector3, camera: THREE.Camera, x: number, y: number, away: number): THREE.Vector3 => to.set(x, y, 0.5).unproject(camera).sub(camera.position).setLength(away).add(camera.position)

const plane = new THREE.Vector3(), foot = new THREE.Vector3(), sight = new THREE.Vector3()
/** From the foot of a name to the place it names, in the measure of its letters: where the line of sight to the place goes through the plane they stand on. */
function tie({ at, across, up, wide, slot, spot, page }: Placed, eye: THREE.Vector3): void {
  plane.crossVectors(across, up)
  foot.set(at.x, at.y, at.z).sub(eye)
  sight.set(spot.x, spot.height, spot.z).sub(eye)
  sight.multiplyScalar(foot.dot(plane) / sight.dot(plane)).sub(foot)
  const x = sight.dot(across) / at.w, y = sight.dot(up) / at.w, half = Math.max(0, wide / 2 - 0.4), top = [Math.max(-half, Math.min(half, x)), y < 0 ? -0.32 : TALL] as const
  const long = Math.hypot(top[0] - x, top[1] - y) || 1, side = [((top[1] - y) / long) * THREAD.light, ((x - top[0]) / long) * THREAD.light] as const
  const position = page.mesh.geometry.getAttribute('position') as THREE.BufferAttribute
  for (let i = 0; i < THREAD.points; i += 1) {
    const [px, py] = i % 4 < 2 ? [x, y] : top, out = i < 4 ? (i % 2) * 2 - 1 : 0
    position.setXYZ(slot * THREAD.points + i, px + side[0] * out, py + side[1] * out, -0.12)
  }
  position.addUpdateRange(slot * THREAD.points * 3, THREAD.points * 3)
  position.needsUpdate = true
}

export function buildSigns(shared: Shared, hot: THREE.Vector3, show: { value: number }, still: boolean) {
  const thick = { value: GLASS }
  /** `tied`: with a thread to its place, for want of searchlights. */
  const page = function* (signs: readonly Sign[], lamp: THREE.Vector3, tied: boolean): Turns<Page & { widths: number[] }> {
    const { geometry, widths, texture } = yield* write(signs.map(({ id }) => id), tied), written = new THREE.Vector3()
    const material = new THREE.ShaderMaterial({
      vertexShader: VERTEX, fragmentShader: FRAGMENT, transparent: true, depthWrite: false,
      // Its light is added to what is behind, and its glass is not seen through: one drawing for both.
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    })
    const mesh = new THREE.Mesh(geometry, material), own: Page = { mesh, words: [], written, hot: lamp }
    own.words = signs.map((sign, slot) => ({ ...sign, at: new THREE.Vector4(), gas: new THREE.Vector4(...sign.tint, 1), lit: new THREE.Vector4(), across: new THREE.Vector3(1, 0, 0), up: new THREE.Vector3(0, 1, 0), wide: widths[slot]!, box: null, lift: 0, kept: 0, far: 0, clock: 0, slot, page: own }))
    const of = <T>(take: (word: Placed) => T): { value: T[] } => ({ value: Array.from({ length: TOGETHER }, (_, i) => take(own.words[i] ?? own.words[0]!)) })
    material.uniforms = {
      uAt: of(({ at }) => at), uAcross: of(({ across }) => across), uUp: of(({ up }) => up), uTint: of(({ gas }) => gas),
      uTime: shared.uTime, uFogDensity: shared.uFogDensity, uHot: { value: lamp }, uShow: show, uGlow: { value: texture }, uGlass: thick, uWritten: { value: written },
    }
    if (tied) (geometry.getAttribute('position') as THREE.BufferAttribute).setUsage(THREE.DynamicDrawUsage)
    mesh.name = 'signs'
    mesh.frustumCulled = false
    mesh.renderOrder = 11
    return Object.assign(own, { widths })
  }
  const first = atOnce(page(SIGNS.map((id) => ({ id, spot: GATES[id].spot, tint: GATES[id].sign })), hot, false)), { mesh, widths, words } = first
  const gold = new THREE.Vector4(...GOLD), names: Page[] = [], order = [...words], widest = Math.max(...widths)
  const spot = new THREE.Vector3(), forward = new THREE.Vector3(), high = new THREE.Vector3(), flat = new THREE.Vector3(), end = new THREE.Vector3()
  let clock = 0
  return {
    mesh, widths, order: order as readonly Readonly<Placed>[],
    /** For the searchlights: where each word would be if the picture had no edges. */
    uniforms: { uAt: { value: words.map(({ lit }) => lit) }, uAcross: { value: words.map(({ across }) => across) } },
    /** Some more, no more than `TOGETHER`, that are only seen with the city as a map. */
    *more(signs: readonly Sign[]): Turns<THREE.Object3D> {
      const one = yield* page(signs, new THREE.Vector3(), true)
      one.mesh.visible = false
      names.push(one)
      order.push(...one.words)
      return one.mesh
    },
    /** Once a frame, with the camera already where it is going to be. `chart`: how much of a map the city is; `named`, whether it has all its names; `pointed`, the one under the hand. */
    update(elapsed: number, on: boolean, camera: THREE.PerspectiveCamera, chart = 0, named = false, pointed: PlaceId | null = null): void {
      mesh.visible = show.value > 0.01
      clock = mesh.visible ? Math.min(4, clock + (on ? elapsed : 0)) : 0
      if (!mesh.visible) { for (const one of names) one.mesh.visible = false; return }
      camera.updateMatrixWorld()
      const tall = camera.aspect < 1, picture = 2 * Math.tan((camera.fov * Math.PI) / 360), mix = THREE.MathUtils.lerp
      const reach = (innerWidth < 768 || tall ? REACH.phone : REACH.desk) / camera.aspect, ceiling = 1 - (2 * HEADER) / innerHeight, share = mix(tall ? Math.min(SHARE.tall, (ACROSS * camera.aspect) / widest) : SHARE.wide, nameSize(innerWidth, innerHeight) / innerHeight, chart)
      thick.value = Math.max(GLASS, THINNEST / (share * innerHeight))
      for (const one of order) one.far = spot.set(one.spot.x, one.spot.height, one.spot.z).distanceTo(camera.position)
      order.sort((a, b) => a.far - b.far)
      const front: Box[] = []
      for (const one of order) {
        const { spot: { x, z, height }, far: away, page } = one, own = page !== first
        // Of the map, and there is none.
        if (own && !named && !one.kept) { one.box = null; one.clock = 0; continue }
        one.gas.set(...one.tint, 1).lerp(gold, own ? 1 : chart)
        const metres = away * picture, size = Math.min(mix(LARGEST, 400, chart), Math.max(SMALLEST, metres * share)) * (1 + GROWS * chart * page.hot.getComponent(one.slot)), h = size / metres
        flat.set(x, height + 6 + size * 2.3, z)
        // Not by its depth: the Christ is past the end of what the camera draws.
        const ahead = end.copy(flat).sub(camera.position).dot(camera.getWorldDirection(high)) > 0
        flat.project(camera)
        const box = { x: flat.x, y: flat.y + h, w: (h * one.wide) / camera.aspect, h }, seen = (named || !own) && ahead && Math.abs(box.x) - 1 < reach && Math.abs(box.y) < 1.3
        // Twice, since towards the sides of the picture everything is drawn wider.
        for (let turn = 0; turn < 2; turn += 1) {
          ;[box.x, box.y] = whole({ ...box, x: flat.x, y: flat.y + h }, mix(MARGIN * Math.min(1, 1 / camera.aspect), (2 * NAMES.edge) / innerWidth, chart), ceiling)
          through(spot, camera, box.x, box.y - h, away)
          // Turned to whoever looks, but still standing: from above, the snow on them shows.
          forward.subVectors(camera.position, spot).normalize()
          one.across.set(forward.z, 0, -forward.x).normalize()
          box.w = Math.max(...[-1, 1].map((side) => Math.abs(end.copy(spot).addScaledVector(one.across, (side * size * one.wide) / 2).project(camera).x - box.x)))
        }
        high.crossVectors(forward, one.across)
        one.up.set(0, 1, 0).lerp(high, 0.72).normalize()
        // Two words never share a place: the one behind goes up until it clears the one in front.
        const wanted = seen ? Math.max(-0.5, Math.min(0.5, clearance(box, front, ceiling, (chart * 2 * NAMES.apart) / innerHeight))) : 0
        one.lift += (wanted - one.lift) * (own && !one.kept ? 1 : Math.min(1, elapsed * 3))
        box.y += one.lift
        const near = mix(away * NEARER, NAMED, chart)
        through(spot, camera, box.x, box.y - h, near)
        one.at.set(spot.x, spot.y, spot.z, (size * near) / away)
        // Behind the eye a building is projected the other way round, and its searchlights would cross the whole picture to get there: unseen, they stand over it.
        one.kept = still ? (seen ? 1 : 0) : Math.max(0, Math.min(1, one.kept + (seen ? elapsed : -elapsed) * 2.5))
        // Too far round, it is unwritten where it stands: a word cut by the edge says nothing.
        one.box = seen ? box : null
        if (seen) front.push(box)
        if (own) { one.clock += elapsed; tie(one, camera.position); continue }
        high.set(x, height + 6 + size * 2.3, z)
        if (ahead) high.lerp(through(spot, camera, flat.x + Math.max(-FOLLOW * box.w, Math.min(FOLLOW * box.w, box.x - flat.x)), box.y - h, away), one.kept)
        one.lit.set(high.x, high.y, high.z, size)
      }
      const drawn = (since: number): number => (still ? 1 : Math.min(1, Math.max(0, since) / WRITTEN))
      first.written.fromArray(words.map(({ kept }, k) => kept * drawn(clock - RAISED - k * 0.2)))
      for (const { mesh: own, words: all, written, hot: lamp } of names) {
        own.visible = all.some(({ kept }) => kept > 0)
        for (const { id, kept, clock: since, slot } of all) {
          // The nearest first.
          written.setComponent(slot, kept * drawn(since - 0.12 * order.findIndex((one) => one.id === id)))
          lamp.setComponent(slot, mix(lamp.getComponent(slot), id === pointed ? 1 : 0, Math.min(1, elapsed * 4)))
        }
      }
    },
    /** The word under a point of a picture this many pixels tall: the nearest, if a finger is on two. */
    under(right: number, up: number, pixels: number, aspect: number): PlaceId | null {
      if (show.value < 0.4) return null
      let found: PlaceId | null = null, least = Infinity
      for (const { id, box } of order) {
        if (!box || Math.abs(right - box.x) >= box.w + (box.h * 0.6) / aspect || Math.abs(up - box.y) >= Math.max(box.h * 1.35, FINGER / pixels)) continue
        const off = Math.abs(up - box.y) + Math.max(0, Math.abs(right - box.x) - box.w)
        if (off < least) { least = off; found = id }
      }
      return found
    },
  }
}
export type Signs = ReturnType<typeof buildSigns>
