/**
 * The clocks of the cathedral's tower and of the town hall, on time: Murcia's, wherever whoever looks at them is. The tower's
 * dials are the real ones, white glass lit from inside with plain figures, a stroke a minute and a lozenge an hour.
 */
import * as THREE from 'three'
import type { Extra, ExtraHost } from './extra'
import { COMMON, OUTPUT } from './glsl'
import { type Dial, dialOn, HALL_CLOCK, stationDial, towerDials } from './landmarks/dials'
import { sides, tidy } from './landmarks/mason'

const VERTEX = /* glsl */ `
attribute vec3 aDial; // where on it, in radii, and how many metres one is
varying vec3 vP;
varying vec3 vDial;
void main() { vP = position; vDial = aDial; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }
`
const FRAGMENT = /* glsl */ `
${COMMON}
uniform sampler2D uDial;
uniform vec2 uHands;
varying vec3 vP;
varying vec3 vDial;
/** A hand of dark iron, wider past its middle and ending in a point, with its short tail. Never thinner than the picture can hold. */
float hand(vec2 p, float turn, float reach, float wide, float px) {
  vec2 d = vec2(sin(turn), cos(turn));
  float along = dot(p, d) / reach, across = abs(dot(p, vec2(d.y, -d.x)));
  float half_ = along < 0.0 ? wide * 0.8 : wide * mix(0.62, 1.0, smoothstep(0.1, 0.62, along)) * smoothstep(1.0, 0.66, along) + wide * 0.10 * step(along, 1.0);
  half_ = max(half_, px * 0.62 * step(along, 1.0));
  return smoothstep(half_ + px * 0.6, half_ - px * 0.6, across) * smoothstep(-0.24 - px, -0.24 + px, along) * smoothstep(1.0 + px, 1.0 - px, along);
}
void main() {
  vec2 p = vDial.xy;
  float r = length(p), px = max(fwidth(p.x), fwidth(p.y)) + 1e-5, edge = smoothstep(1.0 + px * 0.5, 1.0 - px * 0.5, r);
  if (edge < 0.01) discard;
  float ink = texture2D(uDial, p * 0.5 + 0.5).r;
  float iron = max(max(hand(p, uHands.x, 0.56, 0.060, px), hand(p, uHands.y, 0.86, 0.044, px)), smoothstep(0.075 + px, 0.075 - px, r));
  // Two tubes stand behind the glass: a little more light along each, and less by the rim.
  float tubes = exp(-pow((abs(p.x) - 0.34) / 0.16, 2.0)), glass = (0.86 + 0.16 * tubes) * (1.0 - 0.24 * smoothstep(0.55, 1.0, r));
  vec3 c = vec3(1.0, 0.965, 0.88) * 1.25 * glass;
  c = mix(c, vec3(0.012, 0.013, 0.016), max(ink * 0.94, iron));
  gl_FragColor = vec4(air(c, vP), 1.0);
${OUTPUT}
  gl_FragColor.a = edge;
}
`

/** Seconds since midnight in Murcia. */
export function hereInMurcia(now: Date): number {
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Madrid', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' }).formatToParts(now)
  const read = (type: string): number => Number(parts.find((part) => part.type === type)?.value ?? 0)
  return read('hour') * 3600 + read('minute') * 60 + read('second') + (now.getTime() % 1000) / 1000
}

/** How far each hand has turned from the twelve. The long one waits and steps with each minute, as a tower's does, and shivers as it stops. */
export function handsAt(seconds: number, still = false): readonly [number, number] {
  const minute = Math.floor(seconds / 60), since = seconds - minute * 60
  const step = still || since > 1.2 ? 1 : 1 - Math.exp(-since * 9) * Math.cos(since * 16)
  const minutes = minute - 1 + step
  return [(minutes / 720) * Math.PI * 2, (minutes / 60) * Math.PI * 2]
}

/** Ink on glass: the figures stand upright all the way round. */
function paintDial(): THREE.Texture {
  const size = 512, canvas = document.createElement('canvas'), pen = canvas.getContext('2d')!, half = size / 2
  canvas.width = canvas.height = size
  pen.fillStyle = '#000'
  pen.fillRect(0, 0, size, size)
  pen.fillStyle = pen.strokeStyle = '#fff'
  pen.lineWidth = 6
  for (let i = 0; i < 60; i += 1) {
    const a = (i / 60) * Math.PI * 2, x = Math.sin(a), y = -Math.cos(a)
    pen.beginPath()
    if (i % 5) {
      pen.moveTo(half + x * half * 0.865, half + y * half * 0.865)
      pen.lineTo(half + x * half * 0.945, half + y * half * 0.945)
      pen.stroke()
      continue
    }
    for (const [out, side] of [[0.955, 0], [0.905, 0.034], [0.855, 0], [0.905, -0.034]] as const) pen.lineTo(half + (x * out - y * side) * half, half + (y * out + x * side) * half)
    pen.fill()
  }
  pen.beginPath()
  pen.arc(half, half, half * 0.985, 0, Math.PI * 2)
  pen.stroke()
  pen.font = `500 ${size * 0.172}px Helvetica, Arial, sans-serif`
  pen.textAlign = 'center'
  pen.textBaseline = 'middle'
  for (let hour = 1; hour <= 12; hour += 1) {
    const a = (hour / 12) * Math.PI * 2
    pen.fillText(String(hour), half + Math.sin(a) * half * 0.665, half - Math.cos(a) * half * 0.665 + size * 0.01)
  }
  const texture = new THREE.CanvasTexture(canvas)
  texture.anisotropy = 8
  return texture
}

export function buildClocks({ data, shared, still }: ExtraHost): Extra {
  const dials: Dial[] = [...towerDials(), stationDial()], hall = data.index.plans.ayuntamiento?.[0]
  const front = hall && sides(tidy(hall)).find(([a, b]) => a[1] > 112 && b[1] > 112)
  if (front) dials.push(dialOn(front[0], front[1], HALL_CLOCK.y, HALL_CLOCK.proud, HALL_CLOCK.radius))
  const position: number[] = [], where: number[] = [], index: number[] = []
  for (const { at, right, radius } of dials) {
    const first = position.length / 3
    for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) {
      position.push(at[0] + right[0] * u * radius, at[1] + v * radius, at[2] + right[1] * u * radius)
      where.push(u, v, radius)
    }
    index.push(first, first + 1, first + 2, first, first + 2, first + 3)
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3))
  geometry.setAttribute('aDial', new THREE.Float32BufferAttribute(where, 3))
  geometry.setIndex(index)
  const hands = new THREE.Vector2()
  const object = new THREE.Mesh(geometry, new THREE.ShaderMaterial({
    vertexShader: VERTEX, fragmentShader: FRAGMENT, transparent: true, uniforms: { ...shared, uDial: { value: paintDial() }, uHands: { value: hands } },
  }))
  // Asking what time it is there is dear, and the answer is only ever some hours away from here.
  let ahead = 0, asked = -Infinity
  const set = (): void => {
    const now = Date.now()
    if (now - asked > 60_000 || now < asked) { asked = now; ahead = hereInMurcia(new Date(now)) - now / 1000 }
    hands.set(...handsAt(((((now / 1000 + ahead) % 43200) + 43200) % 43200), still))
  }
  set()
  return { object, update: set }
}
