/**
 * The words over the buildings that open, standing in the air where their searchlights meet: neon, tubes of glass with
 * their light inside and its glow round them. They keep their size on the screen, so that they read from anywhere and
 * never cover the town.
 */
import * as THREE from 'three'
import type { Shared } from '../materials'
import { AIR, bent, blow, glow, GLOW_MOST, type Glass } from './neon'
import { LETTERS, type Spot, WORDS } from './signLetters'
import { GATES, type VenueId } from './venue'

export const SIGNS = Object.keys(GATES) as VenueId[]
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
const HEADER = 84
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
uniform vec3 uAcross[3], uUp[3], uTint[3];
uniform vec3 uHot, uWritten;
uniform float uTime, uFogDensity, uGlass;
varying vec3 vSkin, vTint;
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
varying vec3 vSkin, vTint;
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
    vec3 color = mix(vTint * 1.05 + 0.05, vec3(1.0), min(1.0, 0.2 + 0.52 * core * strong));
    gl_FragColor = vec4(color, 1.0);
    #include <colorspace_fragment>
  } else {
    vec2 spread = texture2D(uGlow, vGlow).rg * ${GLOW_MOST.toFixed(1)};
    // It lights the air, and what is behind loses by comparison: that is what makes it read over a lit street.
    gl_FragColor = vec4(pow(vTint, vec3(0.4545)) * (spread.r * 0.34 + spread.g * 0.26) * strong, min(0.5, spread.g * 0.34 + spread.r * 0.1));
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

function write(): { geometry: THREE.BufferGeometry; widths: number[]; texture: THREE.DataTexture } {
  const words = SIGNS.map((id) => spell(WORDS[id])), light = glow(words, TALL), glass: Glass = { middle: [], skin: [], index: [] }, letter: number[] = [], shine: number[] = []
  words.forEach(({ places, wide }, k) => {
    // The glow first, a little behind the glass: in strips, for each to be lit with its letter.
    const foot = glass.middle.length / 3, strips = 12, w = wide + AIR * 2
    for (let i = 0; i <= strips; i += 1) for (const top of [0, 1]) {
      const x = (w * i) / strips
      glass.middle.push(x - AIR - wide / 2, light.tall * top - AIR, -0.12)
      glass.skin.push(0, 0, 0)
      shine.push(x / light.wide, (k + top) / words.length)
      letter.push(k, Math.min(1, Math.max(0, (x - AIR) / wide)), 0)
    }
    for (let i = 0; i < strips; i += 1) { const a = foot + i * 2; glass.index.push(a, a + 2, a + 3, a, a + 3, a + 1) }
    for (const { glyph, x } of places) for (const line of LETTERS[glyph]!.lines) {
      blow(glass, bent(line), x - wide / 2)
      while (letter.length < glass.middle.length) { letter.push(k, x / wide, glyph === '→' ? 1 : 0); shine.push(-1, -1) }
    }
  })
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
interface Placed { at: THREE.Vector4; lit: THREE.Vector4; across: THREE.Vector3; up: THREE.Vector3; wide: number; box: Box | null; lift: number; kept: number }

/** How far up a word has to go to clear the ones in front of it, in the picture's own measure; or down, if up there it would run into the header. */
export function clearance(own: Box, front: readonly Box[], ceiling = Infinity): number {
  const going = (way: 1 | -1): number => {
    let off = 0
    for (const one of front) {
      if (Math.abs(one.x - own.x) > one.w + own.w + 0.03 || Math.abs(one.y - (own.y + off)) > one.h + own.h * 2.2) continue
      off = one.y + way * (one.h + own.h * 2.2) - own.y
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

export function buildSigns(shared: Shared, hot: THREE.Vector3, show: { value: number }, still: boolean) {
  const { geometry, widths, texture } = write(), written = new THREE.Vector3(), thick = { value: GLASS }
  const placed: Placed[] = widths.map((wide) => ({ at: new THREE.Vector4(), lit: new THREE.Vector4(), across: new THREE.Vector3(1, 0, 0), up: new THREE.Vector3(0, 1, 0), wide, box: null, lift: 0, kept: 0 }))
  const uAcross = { value: placed.map(({ across }) => across) }
  const material = new THREE.ShaderMaterial({
    vertexShader: VERTEX, fragmentShader: FRAGMENT, transparent: true, depthWrite: false,
    // Its light is added to what is behind, and its glass is not seen through: one drawing for both.
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    uniforms: {
      uAt: { value: placed.map(({ at }) => at) }, uAcross, uTime: shared.uTime, uFogDensity: shared.uFogDensity, uHot: { value: hot }, uShow: show, uGlow: { value: texture }, uGlass: thick, uWritten: { value: written },
      uUp: { value: placed.map(({ up }) => up) }, uTint: { value: SIGNS.map((id) => new THREE.Vector3(...GATES[id].sign)) },
    },
  })
  const mesh = new THREE.Mesh(geometry, material)
  mesh.name = 'signs'
  mesh.frustumCulled = false
  mesh.renderOrder = 11
  const spot = new THREE.Vector3(), forward = new THREE.Vector3(), high = new THREE.Vector3(), flat = new THREE.Vector3(), end = new THREE.Vector3()
  const order = SIGNS.map((_, k) => k), far = [0, 0, 0]
  let clock = 0
  return {
    mesh, widths,
    /** For the searchlights: where each word would be if the picture had no edges. */
    uniforms: { uAt: { value: placed.map(({ lit }) => lit) }, uAcross },
    /** Once a frame, with the camera already where it is going to be. */
    update(elapsed: number, on: boolean, camera: THREE.PerspectiveCamera): void {
      mesh.visible = show.value > 0.01
      clock = mesh.visible ? Math.min(4, clock + (on ? elapsed : 0)) : 0
      if (!mesh.visible) return
      camera.updateMatrixWorld()
      const tall = camera.aspect < 1, picture = 2 * Math.tan((camera.fov * Math.PI) / 360)
      const reach = (innerWidth < 768 || tall ? REACH.phone : REACH.desk) / camera.aspect, ceiling = 1 - (2 * HEADER) / innerHeight, share = tall ? Math.min(SHARE.tall, (ACROSS * camera.aspect) / Math.max(...widths)) : SHARE.wide
      thick.value = Math.max(GLASS, THINNEST / (share * innerHeight))
      SIGNS.forEach((id, k) => { const { x, z, height } = GATES[id].spot; far[k] = spot.set(x, height, z).distanceTo(camera.position) })
      order.sort((a, b) => far[a]! - far[b]!)
      const front: Box[] = []
      for (const k of order) {
        const one = placed[k]!, { x, z, height } = GATES[SIGNS[k]!].spot, away = far[k]!, metres = away * picture
        const size = Math.min(LARGEST, Math.max(SMALLEST, metres * share)), h = size / metres
        flat.set(x, height + 6 + size * 2.3, z).project(camera)
        const box = { x: flat.x, y: flat.y + h, w: (h * one.wide) / camera.aspect, h }, seen = flat.z < 1 && Math.abs(box.x) - 1 < reach && Math.abs(box.y) < 1.3
        // Twice, since towards the sides of the picture everything is drawn wider.
        for (let turn = 0; turn < 2; turn += 1) {
          ;[box.x, box.y] = whole({ ...box, x: flat.x, y: flat.y + h }, MARGIN * Math.min(1, 1 / camera.aspect), ceiling)
          through(spot, camera, box.x, box.y - h, away)
          // Turned to whoever looks, but still standing: from above, the snow on them shows.
          forward.subVectors(camera.position, spot).normalize()
          one.across.set(forward.z, 0, -forward.x).normalize()
          box.w = Math.max(...[-1, 1].map((side) => Math.abs(end.copy(spot).addScaledVector(one.across, (side * size * one.wide) / 2).project(camera).x - box.x)))
        }
        high.crossVectors(forward, one.across)
        one.up.set(0, 1, 0).lerp(high, 0.72).normalize()
        // Two words never share a place: the one behind goes up until it clears the one in front.
        const wanted = seen ? Math.max(-0.5, Math.min(0.5, clearance(box, front, ceiling))) : 0
        one.lift += (wanted - one.lift) * Math.min(1, elapsed * 3)
        box.y += one.lift
        through(spot, camera, box.x, box.y - h, away * NEARER)
        one.at.set(spot.x, spot.y, spot.z, size * NEARER)
        // Behind the eye a building is projected the other way round, and its searchlights would cross the whole picture to get there: unseen, they stand over it.
        one.kept = still ? (seen ? 1 : 0) : Math.max(0, Math.min(1, one.kept + (seen ? elapsed : -elapsed) * 2.5))
        high.set(x, height + 6 + size * 2.3, z)
        if (flat.z < 1) high.lerp(through(spot, camera, flat.x + Math.max(-FOLLOW * box.w, Math.min(FOLLOW * box.w, box.x - flat.x)), box.y - h, away), one.kept)
        one.lit.set(high.x, high.y, high.z, size)
        // Too far round, it is unwritten where it stands: a word cut by the edge says nothing.
        one.box = seen ? box : null
        if (seen) front.push(box)
      }
      written.fromArray(placed.map(({ kept }, k) => kept * (still ? 1 : Math.min(1, Math.max(0, clock - RAISED - k * 0.2) / WRITTEN))))
    },
    /** The word under a point of a picture this many pixels tall. */
    under(right: number, up: number, pixels: number, aspect: number): VenueId | null {
      if (show.value < 0.4) return null
      for (const k of order) {
        const { box } = placed[k]!
        if (box && Math.abs(right - box.x) < box.w + (box.h * 0.6) / aspect && Math.abs(up - box.y) < Math.max(box.h * 1.35, FINGER / pixels)) return SIGNS[k]!
      }
      return null
    },
  }
}
