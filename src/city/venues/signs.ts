/**
 * The words over the buildings that open, standing in the air where their searchlights meet. They are letters, not a
 * picture of letters: they have a side, an edge that catches the light and the snow of tonight on top. They keep their
 * size on the screen, so that they read from anywhere and never cover the town.
 */
import * as THREE from 'three'
import type { Shared } from '../materials'
import { LETTERS, WORDS } from './signLetters'
import { GATES, type VenueId } from './venue'

export const SIGNS = Object.keys(GATES) as VenueId[]
/** All in capitals' heights: how thick a letter is, its cut edge, and the air after each. */
const DEEP = 0.26, EDGE = 0.018, SPACING = 0.03
/** Of the picture's height, how much a capital takes: on a desk and on an upright phone. */
const SHARE = { wide: 0.032, tall: 0.0235 }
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
attribute vec3 aLetter; // which word, its place in it (0 to 1; the arrow, 2), its middle
uniform vec4 uAt[3]; // foot of the word's middle, height of a capital
uniform vec3 uAcross[3], uUp[3], uTint[3];
uniform vec3 uHot, uWritten;
uniform float uTime, uFogDensity;
varying vec3 vNormal, vTint;
varying vec2 vSpot; // how high in the letter, how much of it gets through the air
varying float vHot, vSeen;
void main() {
  int k = int(aLetter.x + 0.5);
  vec4 at = uAt[k];
  vec3 across = uAcross[k], up = uUp[k], ahead = cross(across, up);
  vHot = k == 0 ? uHot.x : k == 1 ? uHot.y : uHot.z;
  float written = k == 0 ? uWritten.x : k == 1 ? uWritten.y : uWritten.z;
  // One letter after another, each coming up out of the light.
  float t = clamp(written * 1.6 - min(aLetter.y, 1.0) * 0.6, 0.0, 1.0);
  t = 1.0 - pow(1.0 - t, 3.0);
  vSeen = t;
  // The arrow asks to be followed: a small push now and then, and it stays out under the hand.
  float push = aLetter.y > 1.5 ? max(0.16 * vHot, 0.11 * pow(max(0.0, sin(uTime * 2.2)), 6.0)) : 0.0;
  vec3 p = position + vec3(push, (t - 1.0) * 0.7, 0.0);
  vec3 world = at.xyz + (across * p.x + up * p.y + ahead * p.z) * at.w;
  vNormal = normalize(across * normal.x + up * normal.y + ahead * normal.z);
  vTint = uTint[k];
  vSpot = vec2(position.y, exp(-distance(cameraPosition, world) * uFogDensity * ${(0.1 / NEARER).toFixed(2)}));
  gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.0);
}
`
const FRAGMENT = /* glsl */ `
uniform float uShow, uSnow;
varying vec3 vNormal, vTint;
varying vec2 vSpot;
varying float vHot, vSeen;
void main() {
  float alpha = uShow * vSeen;
  if (alpha < 0.01) discard;
  vec3 n = normalize(vNormal);
  float under = max(0.0, -n.y), top = smoothstep(0.55, 0.9, n.y), face = 1.0 - abs(n.y);
  // Lit from below: the foot of each letter burns and its head keeps the colour.
  float climb = 1.0 - smoothstep(-0.15, 1.05, vSpot.x);
  vec3 tint = mix(vTint, vec3(1.0), 0.04 + 0.26 * climb * climb + 0.3 * vHot);
  vec3 color = tint * (face * (0.96 + 0.2 * climb + 0.2 * vHot) + under * 1.2);
  color = mix(color, vec3(0.6, 0.68, 0.86) * mix(vec3(1.0), tint, 0.35), top * uSnow);
  gl_FragColor = vec4(mix(vec3(0.05, 0.07, 0.13), color, vSpot.y), alpha);
  #include <colorspace_fragment>
}
`

/** A letter's outline as shapes with their holes. */
function outline(path: string): THREE.Shape[] {
  const drawn = new THREE.ShapePath(), steps = path.split(' ')
  let at = 0
  const next = (): number => Number(steps[(at += 1)]) / 100
  for (; at < steps.length; at += 1) {
    const step = steps[at]
    if (step === 'M') drawn.moveTo(next(), next())
    else if (step === 'L') drawn.lineTo(next(), next())
    else if (step === 'Q') drawn.quadraticCurveTo(next(), next(), next(), next())
  }
  return drawn.toShapes(false)
}
/** Points on: this can be pressed. As heavy as the letters beside it. */
const ARROW = 'M 0 28 L 0 46 L 51 46 L 34 63 L 47 76 L 86 37 L 47 -2 L 34 11 L 51 28 Z'

function write(): { geometry: THREE.BufferGeometry; widths: number[] } {
  const position: number[] = [], normal: number[] = [], letter: number[] = [], widths: number[] = [], cut = new Map<string, THREE.BufferGeometry>()
  const shape = (name: string, path: string): THREE.BufferGeometry => {
    const one = cut.get(name) ?? new THREE.ExtrudeGeometry(outline(path), { depth: DEEP, curveSegments: 3, bevelEnabled: true, bevelSize: EDGE, bevelThickness: EDGE, bevelOffset: -EDGE, bevelSegments: 1 })
    cut.set(name, one)
    return one
  }
  SIGNS.forEach((id, k) => {
    const places: { name: string; path: string; x: number }[] = []
    let x = 0
    for (const char of WORDS[id]) {
      const [wide, path] = LETTERS[char]!
      if (path) places.push({ name: char, path, x })
      x += wide / 100 + SPACING
    }
    x += 0.24
    places.push({ name: 'arrow', path: ARROW, x })
    x += 0.86
    widths.push(x)
    places.forEach((place, i) => {
      const one = shape(place.name, place.path), p = one.getAttribute('position')!, n = one.getAttribute('normal')!
      for (let v = 0; v < p.count; v += 1) {
        position.push(p.getX(v) + place.x - x / 2, p.getY(v), p.getZ(v) - DEEP)
        normal.push(n.getX(v), n.getY(v), n.getZ(v))
        letter.push(k, place.name === 'arrow' ? 2 : i / places.length, place.x - x / 2)
      }
    })
  })
  for (const one of cut.values()) one.dispose()
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3))
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3))
  geometry.setAttribute('aLetter', new THREE.Float32BufferAttribute(letter, 3))
  return { geometry, widths }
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

export function buildSigns(shared: Shared, hot: THREE.Vector3, show: { value: number }, festive: boolean, still: boolean) {
  const { geometry, widths } = write(), written = new THREE.Vector3()
  const placed: Placed[] = widths.map((wide) => ({ at: new THREE.Vector4(), lit: new THREE.Vector4(), across: new THREE.Vector3(1, 0, 0), up: new THREE.Vector3(0, 1, 0), wide, box: null, lift: 0, kept: 0 }))
  const uAcross = { value: placed.map(({ across }) => across) }
  const material = new THREE.ShaderMaterial({
    vertexShader: VERTEX, fragmentShader: FRAGMENT, transparent: true,
    uniforms: {
      uAt: { value: placed.map(({ at }) => at) }, uAcross, uTime: shared.uTime, uFogDensity: shared.uFogDensity, uHot: { value: hot }, uShow: show, uSnow: { value: festive ? 1 : 0 }, uWritten: { value: written },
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
      const reach = (innerWidth < 768 || tall ? REACH.phone : REACH.desk) / camera.aspect, ceiling = 1 - (2 * HEADER) / innerHeight, share = tall ? Math.min(SHARE.tall, (0.46 * camera.aspect) / Math.max(...widths)) : SHARE.wide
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
