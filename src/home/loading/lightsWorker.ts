/**
 * Murcia switching its lights on, drawn off the page's thread: while the city is being built that thread stops for
 * seconds, and this goes on. No three, no dependencies: two triangles, some flakes and four small shaders.
 */
import { arrive, ENTRY, poseAt, type Pose } from './flight'
import { drawGarland, type Garland } from './garland'
import { plate, SHAPES, type Shape } from './plates'
import { advance, newRise, report } from './rise'
import { CURRENT, FLAKE, FULL, PICTURE, SNOW, SOFTEN } from './shaders'

export type Order =
  | { type: 'open'; canvas: OffscreenCanvas; garland: OffscreenCanvas; shape: Shape; clock: number; small: boolean }
  | { type: 'size'; width: number; height: number; hung: Garland }
  | { type: 'share'; share: number }
  /** Where the visitor points, 0 to 1 from the top left corner. */
  | { type: 'hand'; x: number; y: number }
  /** The city is ready, or will not be (`stay`): everything on. */
  | { type: 'lift'; stay: boolean }
  | { type: 'close' }
/** A number is how much has loaded, in hundredths. */
export type Word = 'lit' | 'failed' | number

/** The last lights, in seconds: when the last one is switched on, and when all of them have settled. */
const LAST = 0.42, SETTLED = 0.78
/** Seconds of flight the picture falls behind the city's first frame, and how much of that the load makes up for. */
const BEHIND = 1.4, CLOSED = 0.7
/** Seconds: it takes over from a still picture, so the snow comes in and the camera draws back little by little. */
const FALLING = 1.2, BACK = 3.6
/** Seconds a frame may take before the picture is drawn smaller, and how small it may get. */
const HEAVY = 0.042, LEAST = 0.45

const say = (word: Word): void => (self as unknown as Worker).postMessage(word)
const fail = (error: unknown): void => { console.warn('[home] the lights are not drawn', error); say('failed') }
const columns = ({ right, up, back }: Pose): number[] => [...right, ...up, ...back]
const rows = ({ right, up, back }: Pose): number[] => [right[0], up[0], back[0], right[1], up[1], back[1], right[2], up[2], back[2]]

const rise = newRise(), hand = { x: 0, y: 0, stir: 0 }
/** Seconds since everything was asked for, or before that -1. */
let lifted = -1, stay = false
/** When that was, for the garland. */
let asked = 0
let gl: WebGL2RenderingContext | null = null, size: { width: number; height: number; hung: Garland } | null = null
/** What the garland and its number say. Not the town's own share: that one waits for its pictures. */
const count = newRise()

self.onmessage = ({ data }: MessageEvent<Order>) => {
  if (data.type === 'open') { hang(data.garland); open(data).catch(fail) }
  else if (data.type === 'size') size = data
  else if (data.type === 'share') { report(rise, data.share); report(count, data.share) }
  else if (data.type === 'hand') Object.assign(hand, { x: data.x, y: data.y, stir: 1 })
  else if (data.type === 'lift') { stay = data.stay; if (lifted < 0) lifted = 0; asked ||= performance.now() }
  else {
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
    self.close()
  }
}

const soon = (then: () => void): void => { if (typeof requestAnimationFrame === 'function') requestAnimationFrame(then); else setTimeout(then, 16) }

/** The string of bulbs and its number, from the first moment: it does not wait for any picture. */
function hang(canvas: OffscreenCanvas): void {
  const pen = canvas.getContext('2d')
  if (!pen) return
  let before = performance.now(), told = -1, from = 0
  const frame = (): void => {
    const now = performance.now(), elapsed = Math.min(0.1, (now - before) / 1000)
    before = now
    if (!asked) from = advance(count, elapsed)
    else count.shown = from + (1 - from) * Math.min(1, (now - asked) / 1000 / LAST)
    const hundredths = Math.floor(count.shown * 100 + 1e-6)
    if (hundredths !== told) say((told = hundredths))
    if (size) {
      const { hung } = size, width = Math.round(hung.width * hung.ratio), height = Math.round(hung.height * hung.ratio)
      if (canvas.width !== width || canvas.height !== height) Object.assign(canvas, { width, height })
      drawGarland(pen, hung, count.shown, now / 1000)
    }
    soon(frame)
  }
  frame()
}

function program(gl: WebGL2RenderingContext, vertex: string, fragment: string): { use(): void; at(name: string): WebGLUniformLocation | null } {
  const made = gl.createProgram(), where = new Map<string, WebGLUniformLocation | null>()
  for (const [kind, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(kind)!
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(made, shader)
  }
  gl.linkProgram(made)
  if (!gl.getProgramParameter(made, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(made) ?? 'link')
  return {
    use: () => gl.useProgram(made),
    at(name) {
      if (!where.has(name)) where.set(name, gl.getUniformLocation(made, name))
      return where.get(name) ?? null
    },
  }
}

const picture = async (url: string): Promise<ImageBitmap> => {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`${url}: ${response.status}`)
  return createImageBitmap(await response.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' })
}

/** On its own unit for good. As colour it is read in linear light, and with its smaller copies: they are the glow. */
function texture(gl: WebGL2RenderingContext, unit: number, image: ImageBitmap | null, colour: boolean): WebGLTexture {
  const made = gl.createTexture()
  gl.activeTexture(gl.TEXTURE0 + unit)
  gl.bindTexture(gl.TEXTURE_2D, made)
  if (image) {
    gl.texImage2D(gl.TEXTURE_2D, 0, colour ? gl.SRGB8_ALPHA8 : gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, image)
    image.close()
  }
  if (colour) gl.generateMipmap(gl.TEXTURE_2D)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, colour ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR)
  // Past its edges, itself again: the picture moves a little.
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT)
  return made
}

const DUSK = 0, MAP = 1, LIT = 2, STATE = 3, LOOK = 4, SOFT = 5

async function open({ canvas, shape, clock, small }: Extract<Order, { type: 'open' }>): Promise<void> {
  const [dusk, map] = await Promise.all([picture(plate('dusk', shape)), picture(plate('dusk-map', shape))])
  const context = canvas.getContext('webgl2', { antialias: false, depth: false })
  if (!context) throw new Error('no WebGL 2')
  canvas.addEventListener('webglcontextlost', () => say('failed'))
  const g = (gl = context), wide = map.width, high = map.height / 2
  const current = program(g, FULL, CURRENT), soften = program(g, FULL, SOFTEN), scene = program(g, FULL, PICTURE), snow = program(g, SNOW, FLAKE)
  g.bindVertexArray(g.createVertexArray())
  g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA)
  texture(g, DUSK, dusk, true)
  texture(g, MAP, map, false)
  const sheet = (unit: number): WebGLTexture => {
    const made = texture(g, unit, null, false)
    g.texStorage2D(g.TEXTURE_2D, 1, g.RGBA8, wide, high)
    return made
  }
  const look = sheet(LOOK)
  const states = [0, 1].map(() => {
    const made = sheet(STATE), frame = g.createFramebuffer()
    g.bindFramebuffer(g.FRAMEBUFFER, frame)
    ;[made, look].forEach((one, k) => g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0 + k, g.TEXTURE_2D, one, 0))
    g.drawBuffers([g.COLOR_ATTACHMENT0, g.COLOR_ATTACHMENT1])
    return { made, frame }
  }) as [State, State]
  const soft = sheet(SOFT), softly = g.createFramebuffer()
  g.bindFramebuffer(g.FRAMEBUFFER, softly)
  g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, soft, 0)
  let ready = false
  picture(plate('poster', shape)).then((image) => { texture(g, LIT, image, true); ready = true }).catch(fail)

  const { aspect, fov, lookAt, horizon } = SHAPES[shape], tall = Math.tan((fov * Math.PI) / 360), tan = [tall * aspect, tall] as const
  const plateAt = poseAt(ENTRY, lookAt)
  for (const { use, at } of [current, soften, scene, snow]) {
    use()
    for (const [name, unit] of [['uDusk', DUSK], ['uMap', MAP], ['uLit', LIT], ['uState', STATE]] as const) g.uniform1i(at(name), unit)
    // Only the pass that spreads the lights reads them as they are.
    g.uniform1i(at('uLook'), at === soften.at ? LOOK : SOFT)
    g.uniform2f(at('uMapSize'), wide, high)
    g.uniform2f(at('uTan'), tan[0], tan[1])
    g.uniform1f(at('uHorizon'), horizon)
  }
  scene.use()
  g.uniformMatrix3fv(scene.at('uTo'), false, rows(plateAt))

  let before = 0, behind = 0, pace = 0, left = { behind: 0, pace: 0, shown: 0 }, told = false, age = 0
  let usual = 0.016, scale = 1, drawn = 0
  const frame = (): void => {
    soon(frame)
    // The page's own clock: its snow falls by it.
    const seconds = (performance.timeOrigin - clock + performance.now()) / 1000, late = before ? seconds - before : 0.016
    // A pause is not made up for, except at the end: the city is waiting.
    const elapsed = Math.min(lifted < 0 ? 0.1 : 0.4, late)
    before = seconds
    age += elapsed
    usual += (Math.min(0.1, late) - usual) * 0.12
    drawn += 1
    if (drawn > 10 && usual > HEAVY && scale > LEAST) { scale *= 0.72; drawn = 0 }
    if (size) {
      const width = Math.round(size.width * scale), height = Math.round(size.height * scale)
      if (canvas.width !== width || canvas.height !== height) Object.assign(canvas, { width, height })
    }

    let shown = rise.shown
    if (lifted < 0 || !ready) {
      if (ready) shown = advance(rise, elapsed)
      const was = behind
      const back = Math.min(1, age / BACK)
      behind = (BEHIND * (1 - CLOSED * shown) + 0.2 * Math.sin(age * 0.45)) * back * back * (3 - 2 * back)
      pace = (behind - was) / elapsed
      left = { behind, pace, shown }
    } else {
      lifted += elapsed
      shown = rise.shown = left.shown + (1 - left.shown) * Math.min(1, lifted / LAST)
      const end = stay ? 0 : -1
      behind = lifted < SETTLED ? arrive(left.behind, left.pace, SETTLED, lifted / SETTLED, end) : (lifted - SETTLED) * end
      if (lifted >= SETTLED && !told) { told = true; say('lit') }
    }
    const share = Math.max(0, lifted) / SETTLED, done = Math.min(1, Math.max(0, (share - 0.5) * 2)) ** 2
    hand.stir *= Math.exp(-elapsed * 3)

    const { width, height } = canvas, ratio = width / height / aspect
    const cover = ratio < 1 ? ([ratio, 1] as const) : ([1, 1 / ratio] as const)
    if (ready) {
      current.use()
      g.uniform1f(current.at('uShare'), shown)
      g.uniform1f(current.at('uStep'), elapsed * (lifted > 0 ? 2.4 : 1))
      g.uniform1f(current.at('uTime'), age)
      g.uniform3f(current.at('uHand'), 0.5 + (hand.x - 0.5) * cover[0], 0.5 + (hand.y - 0.5) * cover[1], hand.stir)
      g.activeTexture(g.TEXTURE0 + STATE)
      g.bindTexture(g.TEXTURE_2D, states[0].made)
      g.bindFramebuffer(g.FRAMEBUFFER, states[1].frame)
      g.viewport(0, 0, wide, high)
      g.drawArrays(g.TRIANGLES, 0, 3)
      states.reverse()
      soften.use()
      g.bindFramebuffer(g.FRAMEBUFFER, softly)
      g.drawArrays(g.TRIANGLES, 0, 3)
    }
    g.bindFramebuffer(g.FRAMEBUFFER, null)
    g.viewport(0, 0, width, height)

    const pose = poseAt(ENTRY - behind, lookAt)
    scene.use()
    g.uniformMatrix3fv(scene.at('uFrom'), false, columns(pose))
    g.uniform3f(scene.at('uMoved'), pose.eye[0] - plateAt.eye[0], pose.eye[1] - plateAt.eye[1], pose.eye[2] - plateAt.eye[2])
    g.uniform2f(scene.at('uCover'), cover[0], cover[1])
    g.uniform1f(scene.at('uTime'), age)
    g.uniform1f(scene.at('uReady'), ready ? 1 : 0)
    // Eyes open to the night at first, and to the lit town in the end.
    g.uniform1f(scene.at('uSky'), done + (1 - done) * shown ** 1.6)
    g.uniform1f(scene.at('uDone'), done)
    g.drawArrays(g.TRIANGLES, 0, 3)

    snow.use()
    g.enable(g.BLEND)
    g.uniformMatrix3fv(snow.at('uBack'), false, rows(pose))
    g.uniform3f(snow.at('uEye'), ...pose.eye)
    g.uniform2f(snow.at('uCover'), cover[0], cover[1])
    g.uniform1f(snow.at('uTime'), seconds)
    g.uniform1f(snow.at('uHeight'), height)
    g.uniform1f(snow.at('uReady'), ready ? 1 : 0)
    g.uniform1f(snow.at('uShare'), shown)
    // The two the city has, and one far out over the roofs that stops before it takes over.
    for (const [box, count, fade] of [[620, small ? 5000 : 10000, 0.8 * (1 - done)], [150, small ? 4000 : 9000, 1], [34, small ? 5000 : 9000, 1]] as const) {
      g.uniform1f(snow.at('uSize'), box)
      g.uniform1f(snow.at('uFade'), fade * Math.min(1, age / FALLING))
      g.drawArrays(g.POINTS, 0, count)
    }
    g.disable(g.BLEND)
  }
  soon(frame)
}
interface State { made: WebGLTexture; frame: WebGLFramebuffer }
