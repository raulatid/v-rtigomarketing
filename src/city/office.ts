/**
 * What shines on Vértigo's office in the avenida de la Libertad: the blue light behind the edge of each sheet of its front,
 * the name in solid letters, the screen that hangs before the window, and the rooms behind the glass, which are not built:
 * the shader follows each ray into them. The sheets themselves are stone (`landmarks/libertad.ts`), and dark without this.
 *
 * All of it is one thing to draw and one picture, painted here: not a byte to bring down. On it there was room for the
 * neighbour who plays at his window (`player.ts`).
 */
import * as THREE from 'three'
import type { Extra, ExtraHost } from './extra'
import { COMMON, OUTPUT } from './glsl'
import { CORNERS, FOOT, HUNG, INSIDE, type Rect, SCREEN, SHEETS, SHOPS, STEP, SUNK, TOP, WIDE, WINDOW } from './landmarks/officePlan'
import { paintPlayer } from './playerFigure'
import { spill } from './spill'
import { siteType } from './venues/board'

/** What each piece is, for the shader. The first three are the light that falls on each sheet. */
const OFFICE = 3, SHOP = 4, PLAYING = 5, NAME = 6, EDGE = 7, AIR = 8

/** Where the name and its light fit. */
const SIGN: Rect = [1.36, 6.98, 4.93, 5.77]
/** Of the letters: where they start and end, and the line they stand on. */
const WRITTEN = [2.4, 6.77, 5.155] as const, MARK: Rect = [1.59, 2.13, 5.06, 5.6]
/** The rooms: from side to side, floor and ceiling, and how deep. */
const UPSTAIRS = [0.25, 7.85, 4.42, 7.52, 5.4] as const, DOWNSTAIRS = [0.2, 7.9, 0.04, 3.9, 4.2] as const

// --- The picture -------------------------------------------------------------------------------------------------------
export const ACROSS = 2048, DOWN = 1024
/** x, y, width and height in it. The name in red with its glow in green; the screen's white in red and its blue in blue; the far walls as they are. */
export const PLATE = { name: [0, 0, 2048, 306], screen: [0, 322, 2048, 350], office: [0, 688, 840, 336], shop: [860, 688, 860, 336], player: [1736, 688, 312, 336] } as const
/** The mark of the house, on a square of 397 by 400 (`home-mark` in `MurciaHome.tsx`). */
const SYMBOL = [
  'M33.7 13.6 7.7 39.4l4.7 3.4c92.3 67.2 193 82.8 292.7 45.5 30.2-11.3 63.8-30.1 85-47.4L354.1.2l-3.4 2.3c-37.9 26-78.1 42.2-118.4 47.7-19.1 2.6-39.4 2.9-58.5.7-26.4-3-52.3-10.2-77.5-21.7C79.3 21.5 62.2 11.4 49.9 1.8L47.5 0Z',
  'M34.5 99.7 168.6 399.5h62.5L365 99.7l-6 2.9c-20.4 10.2-45.7 20.3-65.4 26l-2.5.9-45.5 101.1-45.4 101.2-45.6-101.1L109.1 129.3l-1.7-.3c-13.6-2.4-43.2-14.2-69.4-27.7Z',
] as const

type Pen = CanvasRenderingContext2D
function symbol(pen: Pen, x: number, y: number, wide: number): void {
  pen.save()
  pen.translate(x, y)
  pen.scale(wide / 397, wide / 397)
  for (const path of SYMBOL) pen.fill(new Path2D(path))
  pen.restore()
}

function paintPicture(face: string, small: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas'), k = small ? 0.5 : 1
  canvas.width = ACROSS * k
  canvas.height = DOWN * k
  const pen = canvas.getContext('2d')!
  pen.scale(k, k)
  pen.fillStyle = '#000'
  pen.fillRect(0, 0, ACROSS, DOWN)
  pen.textBaseline = 'alphabetic'
  /** Of a height in letters that makes it as long as it is. */
  const write = (text: string, x: number, y: number, long: number, weight = 500): void => {
    pen.font = `${weight} 100px ${face}`
    const size = (100 * long) / pen.measureText(text).width
    pen.font = `${weight} ${size}px ${face}`
    pen.fillText(text, x, y)
  }

  // The name: its letters, and then only the shadow of letters written off the sheet, which is their glow.
  const [, , width, height] = PLATE.name, m = width / (SIGN[1] - SIGN[0])
  const name = (dx: number): void => {
    symbol(pen, (MARK[0] - SIGN[0]) * m + dx, (SIGN[3] - MARK[3]) * m, (MARK[1] - MARK[0]) * m)
    write('vértigo marketing', (WRITTEN[0] - SIGN[0]) * m + dx, (SIGN[3] - WRITTEN[2]) * m, (WRITTEN[1] - WRITTEN[0]) * m, 550)
  }
  pen.save()
  pen.beginPath()
  pen.rect(0, 0, width, height)
  pen.clip()
  pen.globalCompositeOperation = 'lighter'
  pen.fillStyle = '#f00'
  name(0)
  pen.fillStyle = '#0f0'
  pen.shadowColor = '#0f0'
  pen.shadowBlur = 62 * k
  pen.shadowOffsetX = ACROSS * 2 * k
  name(-ACROSS * 2)
  pen.restore()

  // The screen: the mark, the line and the two of words.
  const [, top, long] = PLATE.screen, s = long / (SCREEN[1] - SCREEN[0]), at = (u: number, y: number): [number, number] => [(u - SCREEN[0]) * s, top + (SCREEN[3] - y) * s]
  pen.globalCompositeOperation = 'lighter'
  pen.fillStyle = '#f00'
  symbol(pen, ...at(2.1, 6.55), 0.385 * s)
  write('hacemos que ', ...at(2.92, 6.445), 1.86 * s)
  write('recomiende tu empresa', ...at(2.92, 6.16), 2.98 * s)
  pen.fillStyle = '#00f'
  write('la IA', ...at(4.78, 6.445), 0.56 * s, 600)
  pen.fillRect(...at(2.672, 6.6), 0.012 * s, 0.4 * s)
  pen.globalCompositeOperation = 'source-over'

  furnish(pen)
  paintPlayer(pen, ...PLATE.player)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.NoColorSpace
  texture.anisotropy = 8
  texture.flipY = false
  return texture
}

let sheet: Promise<THREE.CanvasTexture> | null = null
/** Painted once, for the two of them. */
export const sharedSheet = (small: boolean): Promise<THREE.CanvasTexture> => (sheet ??= siteType().then(({ display }) => paintPicture(display, small)))
/** The next city paints its own: a picture kept here keeps with it every card it was ever on, and everything that was on them. */
export const dropSheet = (): void => {
  void sheet?.then((texture) => texture.dispose(), () => {})
  sheet = null
}

/** The far wall of each room, by the light of its own lamps. */
function furnish(pen: Pen): void {
  const fill = (colour: string, x: number, y: number, w: number, h: number): void => { pen.fillStyle = colour; pen.fillRect(x, y, w, h) }
  let seed = 7
  const chance = (): number => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }
  const of = <T>(all: readonly T[]): T => all[Math.floor(chance() * all.length)]!

  // Upstairs: a white wall with one of its bays in the blue of the house, shelves, a door and the board of whoever was thinking.
  pen.save()
  pen.translate(PLATE.office[0], PLATE.office[1])
  fill('#c9c4ba', 0, 0, 840, 336)
  fill('#232a4d', 300, 0, 210, 336)
  symbol(pen, 372, 74, 66)
  pen.fillStyle = '#e9ecff'
  symbol(pen, 370, 72, 66)
  fill('#6d5a45', 40, 70, 200, 266)
  for (let row = 0; row < 5; row += 1) {
    fill('#3b3127', 46, 76 + row * 52, 188, 46)
    for (let x = 50; x < 224;) { const w = 5 + chance() * 11, h = 24 + chance() * 18; if (chance() > 0.18) fill(of(['#b8b2a5', '#7b8aa8', '#a3543f', '#d8d2c4', '#4d5d57', '#c7a15a']), x, 122 + row * 52 - h, w - 1, h); x += w }
  }
  fill('#e8e8e4', 548, 92, 150, 96)
  pen.strokeStyle = '#5b6cc0'
  pen.lineWidth = 2.5
  pen.beginPath()
  for (let i = 0; i <= 8; i += 1) pen.lineTo(562 + i * 14, 168 - i * i * 0.85 - chance() * 8)
  pen.stroke()
  for (let i = 0; i < 4; i += 1) fill('#9a9a98', 568, 106 + i * 9, 30 + chance() * 50, 2)
  fill('#8d8479', 730, 84, 84, 252)
  fill('#a89f92', 736, 90, 72, 246)
  fill('#3a3a3a', 742, 208, 4, 18)
  // A plant between them.
  for (let i = 0; i < 46; i += 1) { pen.fillStyle = of(['#2f4a2b', '#3f6136', '#24391f']); pen.beginPath(); pen.ellipse(270 + (chance() - 0.5) * 48, 236 + (chance() - 0.5) * 70, 4, 14, chance() * 3, 0, 7); pen.fill() }
  fill('#dcd6ca', 254, 276, 32, 60)
  fill('#6f6a62', 0, 326, 840, 10)
  pen.restore()

  // On the street: shelves of bottles, lit from under each, over a counter of wood.
  pen.save()
  pen.translate(PLATE.shop[0], PLATE.shop[1])
  pen.scale(PLATE.shop[2] / 1188, 1)
  fill('#5c4028', 0, 0, 1188, 336)
  for (let x = 0; x < 1188; x += 27) fill(`rgba(20,10,4,${(0.1 + chance() * 0.2).toFixed(2)})`, x, 0, 26, 336)
  for (const [from, to] of [[40, 340], [470, 1140]] as const) for (let row = 0; row < 3; row += 1) {
    const y = 92 + row * 46
    const glow = pen.createLinearGradient(0, y - 44, 0, y)
    glow.addColorStop(0, '#6b4218')
    glow.addColorStop(1, '#f2b563')
    pen.fillStyle = glow
    pen.fillRect(from, y - 44, to - from, 42)
    for (let x = from + 5; x < to - 10; x += 9 + chance() * 6) {
      if (chance() < 0.14) continue
      const h = 23 + chance() * 11, colour = of(['#173a20', '#57200e', '#8c5a16', '#d8d0b8', '#1c2436', '#7e1f1c'])
      fill(colour, x, y - 2 - h * 0.66, 7, h * 0.66)
      fill(colour, x + 2.2, y - 2 - h, 2.6, h * 0.4)
    }
    fill('#2b1a0d', from - 4, y - 3, to - from + 8, 5)
  }
  fill('#8d5d33', 420, 226, 768, 9)
  fill('#3d2413', 428, 235, 760, 101)
  for (let x = 440; x < 1188; x += 62) fill('#4d2f1a', x, 246, 50, 78)
  pen.restore()
}

// --- Its light ----------------------------------------------------------------------------------------------------------
/** The strips: from where to where, which sheet each lies on, and how much of it shows. */
const [, SECOND, THIRD] = SHEETS, [W0, W1, LOW, HIGH] = WINDOW
type Strip = readonly [from: readonly [number, number], to: readonly [number, number], sheet: number, shows: number]
const STRIPS: readonly Strip[] = [
  ...outline(SECOND[0] - 0.065, SECOND[1] + 0.065, SECOND[2] - 0.035, SECOND[3] + 0.07, 0, [1, 1, 1, 1]),
  ...outline(THIRD[0] - 0.065, THIRD[1] + 0.065, SECOND[2], THIRD[3] + 0.07, 1, [0.6, 1, 1, 0]),
  ...outline(W0 - 0.055, W1 + 0.055, LOW, HIGH + 0.06, 2, [0.4, 1, 1, 0]),
  [[0.1, 4.445], [WIDE - 0.1, 4.445], 0, 1],
]
function outline(u0: number, u1: number, y0: number, y1: number, on: number, [left, over, right, under]: readonly [number, number, number, number]): Strip[] {
  const all: Strip[] = [[[u0, y0], [u0, y1], on, left], [[u0, y1], [u1, y1], on, over], [[u1, y0], [u1, y1], on, right], [[u0, y0], [u1, y0], on, under]]
  return all.filter(([, , , shows]) => shows > 0)
}
const n = (value: number): string => value.toFixed(4)
const vectors = (all: readonly (readonly number[])[]): string => `vec4[${all.length}](${all.map((one) => `vec4(${one.map(n).join(', ')})`).join(', ')})`

/** Along its wall, and out of it. */
const [[AX, AZ], [BX, BZ]] = [CORNERS[1], CORNERS[2]], LONG = Math.hypot(BX - AX, BZ - AZ), UX = (BX - AX) / LONG, UZ = (BZ - AZ) / LONG

const VERTEX = /* glsl */ `
attribute vec4 aSpot; // metres along, up and out of the wall, and what it is
attribute vec2 aAtlas;
varying vec3 vP;
varying vec2 vSpot;
varying vec2 vAtlas;
flat varying float vWhat;
void main() {
  vP = position;
  vSpot = aSpot.xy;
  vAtlas = aAtlas;
  vWhat = aSpot.w;
  gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
}
`
const FRAGMENT = /* glsl */ `
${COMMON}
uniform sampler2D uPicture;
uniform float uClock;
varying vec3 vP;
varying vec2 vSpot;
varying vec2 vAtlas;
flat varying float vWhat;

const vec4 STRIP[${STRIPS.length}] = ${vectors(STRIPS.map(([a, b]) => [...a, ...b]))};
const vec4 LIES[${STRIPS.length}] = ${vectors(STRIPS.map(([a, b, sheet, shows]) => [sheet, shows, a[1] === b[1] ? 1 : 0, 0]))};
const vec3 BLUE = vec3(0.008, 0.095, 1.0);

/** The strips on this sheet, and what they and the others leave on it. A strip is a finger wide: from far off it is drawn as wide as a pixel, and pays for most of it. */
vec3 strips(vec2 p, vec2 px, float sheet) {
  float line = 0.0, heart = 0.0, wash = 0.0;
  for (int i = 0; i < ${STRIPS.length}; i++) {
    vec2 a = STRIP[i].xy, b = STRIP[i].zw, way = b - a, off = p - a;
    float e = LIES[i].z > 0.5 ? px.y : px.x, d = length(off - way * clamp(dot(off, way) / dot(way, way), 0.0, 1.0)), own = step(abs(LIES[i].x - sheet), 0.5), shows = LIES[i].y;
    float half_ = max(0.013, e * 0.62), on = own * shows * smoothstep(half_ + e * 0.42, half_ - e * 0.42, d) * min(1.0, 0.085 / half_);
    line = max(line, on);
    heart = max(heart, on * smoothstep(0.011 + e * 0.3, 0.0, d) * smoothstep(0.03, 0.005, e));
    // Near it the light grazes the sheet; farther it is only in the air.
    wash += shows * mix(0.25, 1.0, own) * 0.30 * exp(-d * 21.0);
  }
  return BLUE * (2.4 * line + wash) + vec3(0.10, 0.19, 0.5) * heart;
}

/** Of what is painted on a far wall, some eleven dots to the hand: the card would lose count of them where a wall ends. */
vec3 picture(vec2 at, float e) { vec3 c = textureLod(uPicture, at, max(log2(e * 110.0 * float(textureSize(uPicture, 0).x) / ${n(ACROSS)}), 0.0)).rgb; return c * c; }
/** One cell of a grid. */
vec2 cell(vec2 p, vec2 size) { return (fract(p / size) - 0.5) * size; }

/** The office after hours: its ceiling of tiles with one lit here and there, two rows of tables with their screens on, the far wall. p at the pane, r inwards along z. */
vec3 upstairs(vec2 p, vec3 r, float px) {
  const vec3 room = vec3(${n(UPSTAIRS[0])}, ${n(UPSTAIRS[2])}, 0.0), size = vec3(${n(UPSTAIRS[1] - UPSTAIRS[0])}, ${n(UPSTAIRS[3] - UPSTAIRS[2])}, ${n(UPSTAIRS[4])});
  vec3 o = vec3(p, 0.0) - room, inv = 1.0 / (r + vec3(1e-5)), far = max(-o * inv, (size - o) * inv);
  float t = min(far.z, min(far.x, far.y)), e = px * (1.0 + 0.25 * t);
  vec3 h = o + r * t, c, warm = vec3(1.0, 0.86, 0.66);
  vec2 lamp = cell(h.xz - vec2(0.1, 0.35), vec2(1.8, 1.8));
  float pool = 0.62 + 0.42 * exp(-dot(lamp, lamp) * 1.4);
  if (t == far.y && r.y > 0.0) {
    vec2 q = abs(lamp), tile = abs(cell(h.xz - vec2(0.4, 0.05), vec2(0.6)));
    c = vec3(0.085, 0.083, 0.082) * (1.0 - 0.35 * smoothstep(0.285 - e, 0.295, max(tile.x, tile.y)) * (1.0 - smoothstep(0.02, 0.10, e)));
    c = mix(c, warm * 4.2, smoothstep(0.30 + e, 0.29 - e * 0.5, max(q.x, q.y)));
  } else if (t == far.y) {
    c = vec3(0.105, 0.108, 0.125) * pool * (0.92 + 0.16 * step(0.5, fract(floor(h.x / 0.5) * 0.5 + floor(h.z / 0.5) * 0.5)));
  } else if (t == far.x) c = vec3(0.26, 0.245, 0.22) * (0.4 + 0.25 * h.y / size.y);
  else c = picture((vec2(${n(PLATE.office[0])}, ${n(PLATE.office[1])}) + vec2(h.x / size.x, 1.0 - h.y / size.y) * vec2(${n(PLATE.office[2])}, ${n(PLATE.office[3])})) / vec2(${n(ACROSS)}, ${n(DOWN)}), e) * (0.42 + 0.3 * h.y / size.y) * warm;
  // The tables: a top at the height of the hands, and what stands on it.
  if (r.y < -0.001) {
    float s = (0.74 - o.y) / r.y; vec3 q = o + r * s;
    if (s > 0.0 && s < t) {
      vec2 on = vec2(cell(vec2(q.x - 0.1, 0.0), vec2(1.9, 1.0)).x, mod(q.z, 2.45) - 1.25);
      float top = smoothstep(0.82 + e, 0.82 - e, abs(on.x)) * smoothstep(0.40 + e, 0.40 - e, abs(on.y)), id = hash2(floor(vec2((q.x - 0.1) / 1.9, q.z / 2.45)) + 3.0);
      vec3 wood = vec3(0.46, 0.41, 0.34) * pool;
      wood = mix(wood, vec3(0.035), smoothstep(0.24 + e, 0.24 - e, abs(on.x)) * smoothstep(0.075 + e, 0.075 - e, abs(on.y + 0.18)));
      wood = mix(wood, vec3(0.62, 0.62, 0.58) * pool, smoothstep(0.11 + e, 0.11 - e, abs(on.x - 0.52 + 0.9 * step(0.5, id))) * smoothstep(0.15 + e, 0.15 - e, abs(on.y + 0.1)));
      c = mix(c * 0.8, wood + vec3(0.03, 0.06, 0.16) * exp(-abs(on.y) * 5.0) * step(0.3, id), top);
      if (top > 0.5) t = s;
    }
  }
  for (float k = 0.0; k < 2.0; k++) {
    float s = (1.35 + 2.45 * k) / max(r.z, 0.001); vec3 q = o + r * s;
    if (s > t) break;
    float x = cell(vec2(q.x - 0.1, 0.0), vec2(1.9, 1.0)).x, id = hash2(vec2(floor((q.x - 0.1) / 1.9), k) + 3.0), y = q.y - 1.04, on = smoothstep(0.29 + e, 0.29 - e, abs(x)) * smoothstep(0.17 + e, 0.17 - e, abs(y));
    // Whoever sits there faces the street or the wall: of some one sees what they were at, and of others the back.
    vec3 seen = id > 0.3 ? vec3(0.10, 0.17, 0.42) + vec3(0.42, 0.46, 0.55) * step(0.5, fract(y * 17.0 + 0.2)) * step(fract(id * 9.0 + floor(y * 17.0) * 0.37) * 0.5 - 0.25, -x) * (1.0 - smoothstep(0.015, 0.05, e)) + vec3(0.2) * smoothstep(0.015, 0.05, e) : vec3(0.03);
    if (on > 0.0) { c = mix(c, seen, on); break; }
  }
  return c * 0.40;
}

/** The shop on the street: a floor of stone, a row of lamps over the counter and the shelves behind it. */
vec3 downstairs(vec2 p, vec3 r, float px) {
  const vec3 room = vec3(${n(DOWNSTAIRS[0])}, ${n(DOWNSTAIRS[2])}, 0.0), size = vec3(${n(DOWNSTAIRS[1] - DOWNSTAIRS[0])}, ${n(DOWNSTAIRS[3] - DOWNSTAIRS[2])}, ${n(DOWNSTAIRS[4])});
  vec3 o = vec3(p, 0.0) - room, inv = 1.0 / (r + vec3(1e-5)), far = max(-o * inv, (size - o) * inv);
  float t = min(far.z, min(far.x, far.y)), e = px * (1.0 + 0.25 * t);
  vec3 h = o + r * t, c;
  vec2 spot = cell(h.xz + vec2(0.2, 0.0), vec2(1.3, 1.4));
  float pool = exp(-dot(spot, spot) * 2.6);
  if (t == far.y && r.y > 0.0) c = vec3(0.10, 0.075, 0.05) + vec3(1.0, 0.74, 0.42) * 3.0 * smoothstep(0.09 + e, 0.07, length(spot));
  else if (t == far.y) c = vec3(0.17, 0.125, 0.085) * (0.9 + 0.2 * hash2(floor(h.xz / 0.45))) * (0.4 + 0.9 * pool);
  else if (t == far.x) c = vec3(0.30, 0.20, 0.12) * (0.4 + 0.25 * h.y);
  else c = picture((vec2(${n(PLATE.shop[0])}, ${n(PLATE.shop[1])}) + vec2(h.x / size.x, 1.0 - h.y / size.y) * vec2(${n(PLATE.shop[2])}, ${n(PLATE.shop[3])})) / vec2(${n(ACROSS)}, ${n(DOWN)}), e) * vec3(1.25, 1.1, 0.95);
  return c * 0.46;
}

/** What a pane gives back: the dusk, and the warmth of the houses across the avenue. */
vec3 pane(vec3 V, vec3 N) {
  vec3 R = reflect(V, N);
  float fres = 0.05 + 0.9 * pow(1.0 - max(dot(-V, N), 0.0), 5.0);
  float front = smoothstep(0.55, 0.15, R.y) * noise(vec2(atan(R.z, R.x) * 9.0, R.y * 14.0));
  return (mix(vec3(0.09, 0.10, 0.15), vec3(0.03, 0.05, 0.11), smoothstep(0.0, 0.5, R.y)) + vec3(0.34, 0.22, 0.12) * front) * fres;
}

/** What plays on the screen: a night blue, with a wave of points that comes up at one corner and two at the other end. q from 0 to 1, from the foot. */
vec3 playing(vec2 q, float px) {
  float x = q.x * ${n((SCREEN[1] - SCREEN[0]) / (SCREEN[3] - SCREEN[2]))}, w = uClock * 0.16, soft = 0.014 + px * 1.1;
  vec3 c = mix(vec3(0.0035, 0.0055, 0.034), vec3(0.008, 0.005, 0.045), q.x);
  float a = 0.40 - 0.52 * smoothstep(0.0, 1.0, x / 1.6) + 0.045 * sin(x * 4.0 - w * 3.0) + 0.02 * sin(x * 7.3 + w * 2.0);
  float b = 1.06 - 0.62 * smoothstep(4.55, 5.95, x) + 0.04 * sin(x * 4.4 + w * 2.6), d = -0.08 + 0.42 * smoothstep(4.0, 5.95, x) + 0.04 * sin(x * 3.6 - w * 3.1);
  // The cloth the waves are cut from: points in rows, that close up from far off into a haze.
  vec2 g = vec2(x * 21.0, (q.y + 0.05 * sin(x * 2.6 + w)) * 21.0), f = fract(g) - 0.5;
  float points = mix(smoothstep(0.32, 0.12, length(f)), 0.22, smoothstep(0.012, 0.035, px));
  float under = smoothstep(0.03, -0.02, q.y - a) * exp(-(a - q.y) * 3.6), over = smoothstep(-0.02, 0.03, q.y - b) * exp(-(q.y - b) * 3.2), foot = smoothstep(0.03, -0.02, q.y - d) * exp(-(d - q.y) * 3.6);
  float haze = exp(-x * 0.9);
  c += vec3(0.02, 0.10, 0.75) * points * (0.95 * under + 0.30 * haze * smoothstep(-0.05, 0.9, q.y - a * 0.4)) + vec3(0.17, 0.05, 0.85) * points * (0.8 * over + 0.9 * foot);
  c += vec3(0.02, 0.09, 0.62) * 0.30 * exp(-abs(q.y - a) * 8.0) + vec3(0.14, 0.04, 0.70) * 0.26 * (exp(-abs(q.y - b) * 8.0) * smoothstep(3.9, 4.9, x) + exp(-abs(q.y - d) * 8.0) * smoothstep(3.6, 4.9, x));
  c += vec3(0.05, 0.42, 1.35) * smoothstep(soft, 0.0, abs(q.y - a)) * smoothstep(2.2, 0.9, x) + vec3(0.42, 0.16, 1.45) * (smoothstep(soft, 0.0, abs(q.y - b)) * smoothstep(4.4, 5.0, x) + 0.8 * smoothstep(soft, 0.0, abs(q.y - d)) * smoothstep(4.0, 5.0, x));
  vec3 ink = texture2D(uPicture, vAtlas).rgb;
  c = mix(c, vec3(0.95, 0.97, 1.0) * 1.25, ink.r);
  return mix(c, vec3(0.045, 0.52, 0.98) * 1.25, ink.b);
}

void main() {
  vec3 V = normalize(vP - cameraPosition), N = vec3(${n(-UZ)}, 0.0, ${n(UX)}), c = vec3(0.0);
  vec2 px = fwidth(vSpot);
  float e = max(px.x, px.y), cover = 0.0;
  vec3 r = vec3(dot(V.xz, vec2(${n(UX)}, ${n(UZ)})), V.y, max(-dot(V, N), 0.02));
  int what = int(vWhat + 0.5);
  if (what < ${OFFICE}) c = strips(vSpot, px, vWhat);
  else if (what == ${OFFICE}) {
    c = upstairs(vSpot, r, e) + pane(V, N);
    // The strip runs round the edge of the pane, and the glass doubles it.
    vec2 in_ = min(vSpot - vec2(${n(W0)}, ${n(LOW)}), vec2(${n(W1)}, ${n(HIGH)}) - vSpot);
    c += BLUE * (0.20 * exp(-in_.x * 9.0) + 0.24 * exp(-(${n(HIGH)} - vSpot.y) * 9.0));
    cover = 1.0;
  } else if (what == ${SHOP}) { c = downstairs(vSpot, r, e) + pane(V, N); cover = 1.0; }
  else if (what == ${PLAYING}) { c = playing((vSpot - vec2(${n(SCREEN[0])}, ${n(SCREEN[2])})) / vec2(${n(SCREEN[1] - SCREEN[0])}, ${n(SCREEN[3] - SCREEN[2])}), e); cover = 1.0; }
  else if (what == ${NAME}) {
    vec2 ink = texture2D(uPicture, vAtlas).rg;
    // The two are mixed after the light has been turned into colour: half a pixel of white, as it is, would shut every a and every e.
    cover = mix(ink.r, min(1.0, ink.r * 1.4), smoothstep(0.07, 0.16, e));
    c = vec3(1.0, 1.02, 1.08) * 1.5 * pow(cover, mix(2.0, 1.3, smoothstep(0.07, 0.16, e))) + vec3(0.30, 0.42, 0.95) * 0.10 * ink.g * (1.0 - cover);
  } else if (what == ${EDGE}) { cover = texture2D(uPicture, vAtlas).r; c = vec3(0.16, 0.19, 0.30) * cover * cover; }
  else {
    // The cold air before it: hardly anything, or it would be fog.
    vec2 half_ = vec2(${n(WIDE / 2)}, ${n((TOP - FOOT) / 2)}), q = abs(vSpot - vec2(${n(WIDE / 2)}, ${n((TOP + FOOT) / 2)})) - half_ + 0.35;
    float off = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
    c = BLUE * 0.017 * exp(-abs(off) * 1.7) * smoothstep(1.75, 0.6, off) * smoothstep(-0.15, 0.45, off);
  }
  // What only adds light has no fog of its own to bring.
  c = cover > 0.99 ? air(c, vP) : c * (air(vec3(1.0), vP) - air(vec3(0.0), vP)) + air(vec3(0.0), vP) * cover;
  gl_FragColor = vec4(c, cover);
  ${OUTPUT}
}
`

/** Flat pieces before the wall, back to front, as they have to be drawn. */
function pieces(): THREE.BufferGeometry {
  const position: number[] = [], spot: number[] = [], atlas: number[] = [], index: number[] = []
  const lay = ([u0, u1, y0, y1]: Rect, on: number, what: number, plate: readonly [number, number, number, number] = [0, 0, 0, 0]): void => {
    // A hair before what it lies on.
    const first = position.length / 3, d = on + 0.008
    for (const [s, t] of [[0, 0], [1, 0], [1, 1], [0, 1]] as const) {
      const u = u0 + (u1 - u0) * s, y = y0 + (y1 - y0) * t
      position.push(AX + UX * u - UZ * d, y, AZ + UZ * u + UX * d)
      spot.push(u, y, d, what)
      atlas.push((plate[0] + plate[2] * s) / ACROSS, (plate[1] + plate[3] * (1 - t)) / DOWN)
    }
    index.push(first, first + 1, first + 2, first, first + 2, first + 3)
  }
  for (const shop of SHOPS) lay(shop, INSIDE + 0.03, SHOP)
  lay(WINDOW, STEP * 3 - SUNK, OFFICE)
  // The light on each sheet, round the hole the next one covers.
  const holes: readonly Rect[] = [SECOND, [THIRD[0], THIRD[1], SECOND[2], THIRD[3]], WINDOW]
  SHEETS.forEach(([u0, u1, y0, y1], i) => {
    const [a, b, low, high] = holes[i]!, d = STEP * (i + 1)
    for (const one of [[u0, u1, high, y1], [u0, u1, y0, low], [u0, a, low, high], [b, u1, low, high]] as const) if (one[1] - one[0] > 0.001 && one[3] - one[2] > 0.001) lay(one, d, i)
  })
  for (const d of [0.012, 0.03, 0.048]) lay(SIGN, STEP * 3 + d, EDGE, PLATE.name)
  lay(SIGN, STEP * 3 + 0.066, NAME, PLATE.name)
  lay(SCREEN, HUNG, PLAYING, PLATE.screen)
  lay([-1.4, WIDE + 1.4, FOOT - 1.4, TOP + 1.4], 0.62, AIR)
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3))
  geometry.setAttribute('aSpot', new THREE.Float32BufferAttribute(spot, 4))
  geometry.setAttribute('aAtlas', new THREE.Float32BufferAttribute(atlas, 2))
  geometry.setIndex(index)
  geometry.computeBoundingSphere()
  return geometry
}

export async function buildOffice({ data, shared, still, small }: ExtraHost): Promise<Extra> {
  const picture = await sharedSheet(small), clock = { value: 3 }
  const object = new THREE.Mesh(pieces(), new THREE.ShaderMaterial({
    uniforms: { ...shared, uPicture: { value: picture }, uClock: clock }, vertexShader: VERTEX, fragmentShader: FRAGMENT,
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -20,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  }))
  object.name = 'office'
  object.material.addEventListener('dispose', dropSheet)
  object.matrixAutoUpdate = false
  // On the snow of the pavement, and on whatever stands near.
  spill(data.light, [AX + UX * 4 - UZ * 2.4, AZ + UZ * 4 + UX * 2.4], 9, [0.012, 0.075, 0.85])
  return {
    object,
    update(_seconds, elapsed, eye) {
      // From behind there is a wall.
      object.visible = (eye.x - AX) * -UZ + (eye.z - AZ) * UX > 0
      if (!still) clock.value += elapsed
    },
  }
}
