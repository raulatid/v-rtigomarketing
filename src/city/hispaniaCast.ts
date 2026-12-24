/**
 * The two of the tenth floor, as the street sees them: from nearer they are
 * those of `hispaniaPortrait.ts`. A lady with her silver hair cut short, sunglasses
 * of turquoise that nobody can miss, a red coat with a collar of false fur,
 * pearls and gloves; and beside her a woman of twenty-five, dark hair over
 * her shoulders, in a jersey of petrol blue, that a lit curtain does not swallow,
 * and a long pleated skirt. They toast, look at the snow and wave to the street.
 * Both are made up, from the first corner to the last.
 */
import * as THREE from 'three'
import { type Colour, part, weld } from './shape'

type V3 = readonly [number, number, number]
type Parts = THREE.BufferGeometry[]
/** Where an arm turns, on the side of x; the other is its mirror. */
const SHOULDER: V3 = [0.168, 1.375, -0.005], ELBOW: V3 = [0.182, 1.105, -0.01], HAND: V3 = [0.182, 0.845, 0]
/** The middle of a head. */
const FACE = 1.612

const COAT: Colour = [0.31, 0.012, 0.018], SEAM: Colour = [0.15, 0.006, 0.01], FUR: Colour = [0.66, 0.59, 0.5], SKIN: Colour = [0.72, 0.43, 0.31], BLUSH: Colour = [0.74, 0.31, 0.23], WHITE: Colour = [0.86, 0.85, 0.83], SILVER: Colour = [0.55, 0.55, 0.58]
const LENS: Colour = [0.03, 0.016, 0.014], FRAME: Colour = [0.01, 0.34, 0.28], LIPS: Colour = [0.5, 0.01, 0.02], PEARL: Colour = [0.9, 0.85, 0.76], GLOVE: Colour = [0.05, 0.02, 0.022], GOLD: Colour = [0.85, 0.52, 0.16], EYE: Colour = [0.8, 0.77, 0.72], IRIS: Colour = [0.035, 0.03, 0.028]
const WOOL: Colour = [0.016, 0.105, 0.175], RIB: Colour = [0.009, 0.06, 0.105], SKIRT: Colour = [0.6, 0.5, 0.36], PLEAT: Colour = [0.33, 0.26, 0.17], OLIVE: Colour = [0.66, 0.37, 0.25], ROSE: Colour = [0.66, 0.27, 0.19], BERRY: Colour = [0.4, 0.06, 0.07], DARK: Colour = [0.04, 0.02, 0.013], SHEEN: Colour = [0.13, 0.066, 0.04]
const CAVA: Colour = [1, 0.72, 0.28], CRYSTAL: Colour = [0.75, 0.78, 0.8]

const lathe = (points: readonly (readonly [number, number])[], sides: number): THREE.BufferGeometry => new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), sides)
const ball = (r: number, w: number, h: number): THREE.BufferGeometry => new THREE.SphereGeometry(r, w, h)
const stick = (r0: number, r1: number, h: number, sides = 3): THREE.BufferGeometry => new THREE.CylinderGeometry(r1, r0, h, sides, 1, true)
const face = ([x, y, z]: V3): V3 => [x, FACE + y, z]
/** Each corner where `move` puts it, and its normals told again. */
function shaped(solid: THREE.BufferGeometry, move: (p: THREE.Vector3) => void): THREE.BufferGeometry {
  const at = solid.getAttribute('position') as THREE.BufferAttribute, p = new THREE.Vector3()
  for (let i = 0; i < at.count; i += 1) { move(p.fromBufferAttribute(at, i)); at.setXYZ(i, p.x, p.y, p.z) }
  solid.computeVertexNormals()
  return solid
}
/** Paint that changes from one corner to the next. */
function tinted(one: THREE.BufferGeometry, tint: (p: THREE.Vector3) => Colour): THREE.BufferGeometry {
  const at = one.getAttribute('position') as THREE.BufferAttribute, colour = one.getAttribute('aColor') as THREE.BufferAttribute, p = new THREE.Vector3()
  for (let i = 0; i < at.count; i += 1) { const [r, g, b] = tint(p.fromBufferAttribute(at, i)); colour.setXYZ(i, r, g, b) }
  return one
}
const between = (a: Colour, b: Colour, t: number): Colour => { const k = Math.min(1, Math.max(0, t)); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k] }
/** From one joint to the next, round at both ends. */
function sleeve(a: V3, b: V3, r0: number, r1: number): THREE.BufferGeometry {
  const from = new THREE.Vector3(...a), way = new THREE.Vector3(...b).sub(from), l = way.length()
  return lathe([[0, -r0 * 0.9], [r0 * 0.86, -r0 * 0.5], [r0, 0], [r1, l], [0, l + r1 * 0.8]], 7).applyMatrix4(new THREE.Matrix4().compose(from, new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), way.normalize()), new THREE.Vector3(1, 1, 1)))
}
const strand = (line: readonly V3[], r: number, colour: Colour, steps = 5): THREE.BufferGeometry => part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(line.map((p) => new THREE.Vector3(...face(p)))), steps, r, 4), colour)

interface Look { cloth: Colour; hand: Colour; cuff: Colour; thick: number; full: number }
/** An arm down to the elbow and from there on, hanging: one hand round a stem, and the other open. */
function arm(side: number, open: boolean, { cloth, hand, cuff, thick, full }: Look): Parts {
  const mirror = (parts: Parts): THREE.BufferGeometry => { const one = weld(parts); return side < 0 ? one.applyMatrix4(new THREE.Matrix4().makeScale(-1, 1, 1)) : one }, [x, y, z] = HAND
  return [mirror([part(sleeve(SHOULDER, ELBOW, 0.062 * thick, 0.05 * thick), cloth)]), mirror([
    part(sleeve(ELBOW, [x, y + 0.05, z], 0.05 * thick, 0.041 * thick), cloth), part(ball(0.05, 7, 3), cuff, { at: [x, y + 0.052, z], scale: [full, 0.68, full] }), part(ball(0.036, 6, 4), hand, { at: [x, y - 0.012, z], scale: [0.95, 1.2, 0.62] }),
    ...(open ? [-1.5, -0.5, 0.5, 1.5].map((k) => part(stick(0.006, 0.0085, 0.066 - 0.006 * Math.abs(k)), hand, { at: [x + k * 0.0165, y - 0.077, z], turn: [0, 0, k * 0.13] })) : [part(ball(0.03, 5, 3), hand, { at: [x, y - 0.045, z + 0.016], scale: [1, 0.75, 0.9] })]),
    part(stick(0.007, 0.009, 0.05), hand, { at: [x - 0.036, y - 0.026, z + 0.01], turn: [0, 0, -0.6] }),
  ])]
}
/** A flute, told from the hand that holds it by the stem. */
const flute = (): THREE.BufferGeometry => weld([
  part(lathe([[0.03, -0.075], [0.005, -0.066], [0.0045, 0.03], [0.02, 0.055]], 5), CRYSTAL), part(lathe([[0.02, 0.055], [0.027, 0.1], [0.027, 0.15], [0, 0.15]], 6), { colour: CAVA, burn: 0.55 }), part(lathe([[0.027, 0.15], [0.0245, 0.185]], 6), CRYSTAL),
])
/** Skull, jaw and cheeks in one; then nose, lips and eyes. `jaw`: how much it narrows. */
const features = (skin: Colour, blush: Colour, lips: Colour, jaw: number): Parts => [
  tinted(part(shaped(ball(0.1, 12, 8), (p) => { const low = Math.max(0, -p.y / 0.1); p.set(p.x * (0.84 - jaw * low * low), p.y * 1.2 + FACE, p.z * (0.96 - 0.08 * low) + (p.z > 0 ? 0.012 * low : 0)) }), skin), (p) => between(skin, blush, 1.3 * Math.exp(-((Math.abs(p.x) - 0.048) ** 2 + (p.y - FACE + 0.028) ** 2) * 900) * (p.z > 0.02 ? 1 : 0))),
  part(shaped(new THREE.ConeGeometry(0.0165, 0.052, 4, 1, true), (p) => p.set(p.x, p.y, p.z + (p.y < 0 ? 0.004 : -0.012))), skin, { at: face([0, -0.012, 0.1]) }),
  // The corners of the mouth, a little up: they are having a good time.
  part(shaped(ball(0.022, 6, 2), (p) => p.set(p.x * 1.2, p.y * 0.38 + p.x * p.x * 13, p.z * 0.5 - p.x * p.x * 8)), lips, { at: face([0, -0.06, 0.088]) }),
  ...[-1, 1].flatMap((s) => [part(ball(0.0145, 5, 2), EYE, { at: face([s * 0.035, 0.014, 0.084]), scale: [1.1, 0.7, 0.45] }), part(ball(0.0086, 5, 2), IRIS, { at: face([s * 0.034, 0.013, 0.091]), scale: [1, 1, 0.45] })]),
]

/** Body, head, and then the arm with the glass, the other one and the glass itself. The one on the left holds it in the hand on the right as one looks at her, and the other way round. */
function lady(): Parts {
  const body = [
    // The coat: cut at the waist, with folds that open towards its hem.
    tinted(part(shaped(lathe([[0.27, 0.3], [0.235, 0.62], [0.19, 0.88], [0.148, 1.03], [0.172, 1.18], [0.186, 1.29], [0.165, 1.385], [0.07, 1.45]], 12), (p) => {
      const a = Math.atan2(p.x, p.z), fold = 1 + 0.09 * Math.sin(a * 6) * Math.min(1, Math.max(0, (1 - p.y) / 0.6))
      p.set(p.x * fold * (p.y > 1.1 ? 1.16 : 1.12), p.y, p.z * fold * 0.8 + (p.y > 1.12 && p.y < 1.33 && p.z > 0 ? 0.022 : 0))
    }), COAT), (p) => between(COAT, SEAM, (Math.abs(p.x - 0.03) < 0.012 && p.z > 0 ? 0.9 : 0) + (p.y < 0.95 ? 0.35 * Math.max(0, -Math.sin(Math.atan2(p.x, p.z) * 6)) : 0))),
    part(lathe([[0.15, 1.005], [0.157, 1.03], [0.15, 1.055]], 10), SEAM, { scale: [1.03, 1, 0.77] }), ...[1.13, 1.23].map((y) => part(ball(0.014, 4, 2), GOLD, { at: [0.05, y, 0.155] })),
    // False fur, open at the throat.
    tinted(part(shaped(new THREE.TorusGeometry(0.108, 0.052, 5, 11, Math.PI * 1.62).rotateX(Math.PI / 2).rotateY(Math.PI * 1.31), (p) => { const k = 1 + 0.1 * Math.sin(p.x * 97 + p.y * 61) * Math.cos(p.z * 83); p.set(p.x * 1.08 * k, p.y * 1.15 * k + 1.437 - p.z * 0.24, p.z * k * 0.92) }), FUR), (p) => between(FUR, [0.42, 0.36, 0.31], 0.5 + 0.5 * Math.sin(p.x * 131 + p.y * 173 + p.z * 89))),
    part(stick(0.056, 0.044, 0.13, 7), SKIN, { at: [0, 1.475, 0] }),
    ...Array.from({ length: 9 }, (_, i) => { const a = ((i - 4) / 4) * 1.25; return part(ball(0.0135, 4, 2), PEARL, { at: [Math.sin(a) * 0.075, 1.4 + 0.052 * (1 - Math.cos(a)), 0.03 + Math.cos(a) * 0.085] }) }),
  ]
  const head = [
    ...features(SKIN, BLUSH, LIPS, 0.26),
    // Sunglasses two sizes too large, at night, that go up at their outer corner.
    ...[-1, 1].flatMap((s) => [
      part(shaped(new THREE.TorusGeometry(0.031, 0.0085, 3, 9), (p) => p.set(p.x * 1.2, p.y * 0.92 + (p.x * s > 0.012 && p.y > 0 ? 0.014 : 0), p.z)), FRAME, { at: face([s * 0.0405, 0.012, 0.102]), turn: [0, s * 0.2, 0] }),
      part(ball(0.03, 6, 2), LENS, { at: face([s * 0.0405, 0.013, 0.1]), scale: [1.3, 1, 0.2], turn: [0, s * 0.2, 0] }),
      part(stick(0.004, 0.004, 0.095), FRAME, { at: face([s * 0.08, 0.018, 0.045]), turn: [Math.PI / 2, 0, s * -0.1] }), part(ball(0.0115, 4, 2), PEARL, { at: face([s * 0.084, -0.036, 0.008]) }),
    ]),
    part(stick(0.004, 0.004, 0.02), FRAME, { at: face([0, 0.018, 0.103]), turn: [0, 0, Math.PI / 2] }),
    // Hair: cropped at the back and over the ears, and brushed off the forehead.
    tinted(part(shaped(ball(0.104, 12, 8), (p) => {
      const front = Math.max(0, p.z / 0.104), low = Math.max(0, -p.y / 0.104), up = Math.max(0, p.y / 0.104)
      p.set(p.x * (0.94 + 0.04 * Math.sin(p.y * 60)) * (1 - 0.36 * low), p.y * (1 + 0.16 * up) * (low > 0 ? 0.72 - 0.3 * front : 1) + 0.028 + (front > 0.3 ? 0.055 * front * (1 - up) : 0) + FACE, p.z * (front > 0 ? 0.88 - 0.3 * (1 - up) * front : 1.06) - 0.012)
    }), WHITE), (p) => between(WHITE, SILVER, 0.55 + 0.6 * Math.sin(p.x * 95 + p.y * 40 + 2 * Math.sin(p.z * 60)))),
    strand([[-0.066, 0.058, 0.072], [-0.03, 0.108, 0.094], [0.03, 0.112, 0.088], [0.082, 0.062, 0.05]], 0.021, WHITE), strand([[-0.05, 0.09, 0.062], [0, 0.135, 0.07], [0.055, 0.125, 0.05], [0.094, 0.05, 0.022]], 0.021, WHITE),
  ]
  const look: Look = { cloth: COAT, hand: GLOVE, cuff: FUR, thick: 1.14, full: 1.12 }
  return [weld(body), weld(head), ...arm(1, false, look), ...arm(-1, true, look), flute()]
}
function young(): Parts {
  const body = [
    // Thick wool, loose over the waist of a pleated skirt, with its cables and a high collar.
    tinted(part(shaped(lathe([[0.172, 0.93], [0.178, 0.985], [0.158, 1.07], [0.168, 1.19], [0.172, 1.28], [0.156, 1.375], [0.062, 1.44]], 14), (p) => {
      p.set(p.x * (p.y > 1.1 ? 1.05 : 1), p.y, p.z * 0.72 + (p.z > 0 ? 0.034 * Math.exp(-((p.y - 1.235) ** 2) * 130) * Math.min(1, p.z / 0.1) : 0))
    }), WOOL), (p) => between(WOOL, RIB, p.y < 0.96 ? 0.8 : 0.3 + 0.35 * Math.sin(Math.atan2(p.x, p.z) * 14))),
    tinted(part(shaped(lathe([[0.3, 0.24], [0.225, 0.6], [0.165, 0.95]], 14), (p) => { const fold = 1 + 0.07 * Math.sin(Math.atan2(p.x, p.z) * 7); p.set(p.x * fold, p.y, p.z * fold * 0.78) }), SKIRT), (p) => between(SKIRT, PLEAT, 0.5 - 0.6 * Math.sin(Math.atan2(p.x, p.z) * 7))),
    tinted(part(lathe([[0.07, 1.425], [0.067, 1.46], [0.063, 1.5], [0.072, 1.515], [0.078, 1.48], [0.08, 1.445]], 9), WOOL), (p) => between(WOOL, RIB, 0.4 + 0.5 * Math.sin(Math.atan2(p.x, p.z) * 9))),
  ]
  const head = [
    ...features(OLIVE, ROSE, BERRY, 0.32),
    // Brows, and small hoops of gold.
    ...[-1, 1].flatMap((s) => [part(stick(0.0034, 0.0022, 0.034), DARK, { at: face([s * 0.037, 0.035, 0.087]), turn: [0, 0, Math.PI / 2 - s * 0.05] }), part(new THREE.TorusGeometry(0.013, 0.0032, 3, 6), GOLD, { at: face([s * 0.083, -0.045, 0.012]), turn: [0, s * 0.9, 0] })]),
    // Hair parted on one side, that falls in a wave behind her shoulders and over one of them.
    tinted(part(shaped(ball(0.112, 12, 8), (p) => {
      const front = Math.max(0, p.z / 0.112), up = Math.max(0, p.y / 0.112)
      p.set(p.x * 0.97, p.y * (1 + 0.1 * up) + 0.022 + (front > 0.3 ? 0.07 * front * (1 - up) : 0) + FACE, p.z * (front > 0 ? 0.9 - 0.36 * (1 - up) * front : 1.04) - 0.01)
    }), DARK), (p) => between(DARK, SHEEN, 0.35 + 0.9 * Math.sin(p.x * 70 + p.y * 25))),
    tinted(part(shaped(lathe([[0.03, -0.37], [0.1, -0.33], [0.128, -0.22], [0.112, -0.1], [0.108, 0.01]], 12), (p) => {
      // Open in front, for her face.
      const a = Math.atan2(p.x, p.z), wave = 1 + 0.07 * Math.sin(a * 6 + p.y * 34), open = Math.max(0, Math.cos(a))
      p.set(p.x * wave * (1 + 0.12 * open), p.y + FACE, p.z * wave * (p.z > 0 ? 0.24 : 0.92) - 0.028)
    }), DARK), (p) => between(DARK, SHEEN, 0.3 + 0.9 * Math.sin(Math.atan2(p.x, p.z) * 9 + p.y * 12))),
    strand([[0.02, 0.122, 0.055], [0.075, 0.075, 0.07], [0.094, -0.02, 0.05], [0.1, -0.13, 0.06], [0.088, -0.27, 0.115]], 0.026, DARK, 7), strand([[0.015, 0.122, 0.055], [-0.05, 0.095, 0.075], [-0.092, 0.01, 0.05], [-0.1, -0.13, 0.022], [-0.105, -0.26, 0.02]], 0.026, DARK, 7),
  ]
  const look: Look = { cloth: WOOL, hand: OLIVE, cuff: RIB, thick: 0.95, full: 0.94 }
  return [weld(body), weld(head), ...arm(-1, false, look), ...arm(1, true, look), flute()]
}
/** Every triangle the way round that its normals say: a mirrored arm has them all the other way. */
function faced(one: THREE.BufferGeometry): THREE.BufferGeometry {
  const at = one.getAttribute('position'), normal = one.getAttribute('normal'), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3()
  for (let i = 0; i < at.count; i += 3) {
    a.fromBufferAttribute(at, i)
    b.fromBufferAttribute(at, i + 1).sub(a)
    c.fromBufferAttribute(at, i + 2).sub(a)
    n.set(0, 0, 0)
    for (let k = 0; k < 3; k += 1) n.add(a.fromBufferAttribute(normal, i + k))
    if (b.cross(c).dot(n) >= 0) continue
    for (const { array, itemSize: s } of Object.values(one.attributes) as THREE.BufferAttribute[]) for (let k = (i + 1) * s; k < (i + 2) * s; k += 1) [array[k], array[k + s]] = [array[k + s]!, array[k]!]
  }
  return one
}
/** Each in seven pieces: body, head, upper arm and forearm with the glass, upper arm and forearm without it, and the glass. */
export const cast: readonly (() => Parts)[] = [lady, young].map((one, i) => () => {
  const parts = one().map(faced)
  counts[i] = parts.reduce((all, piece) => all + piece.getAttribute('position').count, 0)
  return parts
})
const counts = [0, 0]
/** How many corners the two of them have, once they have been built: the first of the flat's mesh. */
export const corners = (): number => counts[0]! + counts[1]!

const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1)
const turn = (axis: THREE.Vector3, angle: number): THREE.Matrix4 => new THREE.Matrix4().makeRotationAxis(axis, angle)
/** Whatever `moves` do, done round a point. */
const round = ([x, y, z]: V3, ...moves: THREE.Matrix4[]): THREE.Matrix4 => moves.reduce((all, one) => all.multiply(one), new THREE.Matrix4().makeTranslation(x, y, z)).multiply(new THREE.Matrix4().makeTranslation(-x, -y, -z))
const ease = (k: number): number => { const v = Math.min(1, Math.max(0, k)); return v * v * (3 - 2 * v) }
/** 0, up to 1 and back, taking its time to go and to come. */
const spell = (t: number, from: number, to: number, slow = 1.3): number => ease((t - from) / slow) * ease((to - t) / (slow * 1.15))
const mix = (a: number, b: number, k: number): number => a + (b - a) * k

/** Seconds of the whole scene: a toast, the lady's wave, a hand held out to the snow. */
const SCENE = 34
/** A moment of it with both glasses up. */
export const TOAST = 6.4
/** Reach forward and out, bend and sway of an arm; look aside, down and tilt of a head. */
interface Bearing { glass: readonly [number, number, number]; free: readonly [number, number, number, number]; head: V3; lean: V3; breath: number; tip: number }
function limbs(s: 1 | -1, whole: THREE.Matrix4, { glass, free, head, lean, breath, tip }: Bearing): THREE.Matrix4[] {
  const body = whole.clone().multiply(turn(Y, lean[1])).multiply(turn(Z, lean[2])).multiply(turn(X, lean[0])).multiply(new THREE.Matrix4().makeScale(1 + 0.006 * breath, 1 + 0.002 * breath, 1 + 0.014 * breath))
  const arms = ([side, [forward, out, bend, sway = 0]]: readonly [number, readonly number[]]): [THREE.Matrix4, THREE.Matrix4] => {
    const upper = body.clone().multiply(round([side * SHOULDER[0], SHOULDER[1], SHOULDER[2]], turn(Z, side * out!), turn(X, -forward!)))
    return [upper, upper.clone().multiply(round([side * ELBOW[0], ELBOW[1], ELBOW[2]], turn(Z, sway), turn(X, -bend!)))]
  }
  const [glassArm, glassFore] = arms([s, glass]), [freeArm, freeFore] = arms([-s, free])
  // The glass goes where the hand does, and stays upright but for the toast.
  const hand = new THREE.Vector3(s * HAND[0], HAND[1] - 0.04, HAND[2] + 0.03).applyMatrix4(glassFore)
  return [body, body.clone().multiply(round([0, 1.51, -0.01], turn(Y, head[0]), turn(X, head[1]), turn(Z, head[2]))), glassArm, glassFore, freeArm, freeFore, new THREE.Matrix4().makeTranslation(hand.x, hand.y, hand.z).multiply(turn(Z, -s * tip))]
}
/** Where every piece is at one moment, for a lady who stands at `a` and another at `b`: never both at the same thing in the same breath. */
export function pose(seconds: number, a: V3, b: V3): THREE.Matrix4[] {
  const t = seconds % SCENE, hers = spell(t, 3.4, 9), other = spell(t, 4.3, 9.7, 1.6), wave = spell(t, 13, 18.5), snow = spell(t, 21, 29.5, 1.9), curious = spell(t, 22.6, 28.4, 1.7)
  const place = ([x, y, z]: V3, facing: number): THREE.Matrix4 => new THREE.Matrix4().makeTranslation(x, y, z).multiply(turn(Y, facing))
  const s1 = Math.sin(seconds * 1.31), s2 = Math.sin(seconds * 1.67 + 2)
  // Those who look at them are down in the street, and they know.
  const one = limbs(1, place(a, 0.3), {
    glass: [mix(0.5, 1.72, hers), mix(0.2, 0.42, hers), mix(1.85, 0.62, hers) + 0.02 * s1], free: [mix(0.4, 0.15, wave), mix(0.2, 1.75, wave), mix(0.78, 0.15, wave), wave * (0.28 * Math.sin(seconds * 5.6) - 0.8)],
    head: [0.24 * Math.sin(seconds * 0.29) - 0.12 + 0.62 * hers + 0.75 * curious - 0.35 * wave, 0.18 + 0.05 * Math.sin(seconds * 0.47) - 0.08 * hers, 0.05 * Math.sin(seconds * 0.4) - 0.06 * wave + 0.06 * hers],
    lean: [0.035 + 0.02 * hers, 0.05 * Math.sin(seconds * 0.21), 0.012 * Math.sin(seconds * 0.52) - 0.03 * hers], breath: s1, tip: 0.2 * hers,
  })
  const two = limbs(-1, place(b, -0.32), {
    glass: [mix(0.42, 1.8, other), mix(0.16, 0.36, other), mix(1.7, 0.55, other) + 0.02 * s2], free: [mix(0.36, 1.42, snow), mix(0.12, 0.5, snow), mix(0.72, 0.2, snow), 0.05 * snow * Math.sin(seconds * 0.9)],
    head: [0.2 * Math.sin(seconds * 0.37 + 1) + 0.1 - 0.66 * other - 0.55 * wave + 0.3 * snow, 0.14 + 0.05 * Math.sin(seconds * 0.55 + 2) - 0.32 * snow, 0.05 * Math.sin(seconds * 0.33 + 1) - 0.07 * other + 0.08 * snow],
    lean: [0.03 + 0.05 * snow, 0.07 * Math.sin(seconds * 0.26 + 2), 0.014 * Math.sin(seconds * 0.43 + 1) + 0.03 * other], breath: s2, tip: 0.2 * other,
  })
  return [...one, ...two]
}
