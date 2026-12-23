/**
 * Murcia made of light, drawn. A river of small lights comes down from the moon, winds round the tower of the
 * cathedral and, as the city loads, each of them goes to its own place in the town, which comes out of the dark there.
 * No three, no dependencies: the plates, one full-screen pass, the lights, the number and the snow. Every frame is a
 * function of the timeline, so a slow phone misses frames and never the story.
 */
import { ENTRY, poseAt, type Pose } from './flight'
import { DARK, SHAPES, type Shape } from './plates'
import { FIGURE, FLAKE, FULL, INK, LIGHT, PICTURE, SNOW, SOFTEN, STROKE } from './shaders'
import { FIELDS, landings, moonIn, riverKeys, type Reading } from './swarm'
import { agesOf, ORDERS, SETTLED, type Timeline, waveAt } from './timeline'

/** The digits and the sign, drawn by the page with its own typeface, side by side in cells of the same size. */
export interface Figure {
  sheet: ImageBitmap
  /** All in pixels of the page: a cell, what each glyph advances (0 to 9, then the space and the sign), and where the middle of the number and its top are. */
  cell: number; high: number; digit: number; sign: number; space: number; x: number; y: number
}

/** How many lights: the town has to look full of them, and a phone has to draw them in a breath. */
const LIGHTS = { small: 12_000, large: 24_000 } as const
/** How bright the river burns: a wide screen has it longer, and further apart. */
const GLOW: Record<Shape, number> = { wide: 1.9, tall: 1.1 }
/** Metres: as far as anything is told apart by what is in front of it. */
const FAR = 9000
/** Seconds of the end at which the number starts to go, and how long it takes. */
const LEAVES = 0.52, LEAVING = 0.3

const WHEN = 0, DUSK = 1, LIT = 2, AGES = 3, SHEET = 4, MAP = 5
const smooth = (from: number, to: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - from) / (to - from))); return t * t * (3 - 2 * t) }
const columns = ({ right, up, back }: Pose): number[] => [...right, ...up, ...back]
const rows = ({ right, up, back }: Pose): number[] => [right[0], up[0], back[0], right[1], up[1], back[1], right[2], up[2], back[2]]

interface Program { use(): void; at(name: string): WebGLUniformLocation | null }
function program(gl: WebGL2RenderingContext, vertex: string, fragment: string): Program {
  const made = gl.createProgram(), where = new Map<string, WebGLUniformLocation | null>()
  for (const [kind, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(kind)!
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(made, shader)
  }
  gl.linkProgram(made)
  if (!gl.getProgramParameter(made, gl.LINK_STATUS)) throw new Error(`${gl.getProgramInfoLog(made)} ${gl.getAttachedShaders(made)?.map((one) => gl.getShaderInfoLog(one)).join(' ')}`)
  return {
    use: () => gl.useProgram(made),
    at(name) {
      if (!where.has(name)) where.set(name, gl.getUniformLocation(made, name))
      return where.get(name) ?? null
    },
  }
}

/** On its own unit for good. As colour it is read in linear light, and with its smaller copies: they are its glow. */
function texture(gl: WebGL2RenderingContext, unit: number, image: ImageBitmap | null, colour: boolean): WebGLTexture {
  const made = gl.createTexture()
  gl.activeTexture(gl.TEXTURE0 + unit)
  gl.bindTexture(gl.TEXTURE_2D, made)
  if (image) gl.texImage2D(gl.TEXTURE_2D, 0, colour ? gl.SRGB8_ALPHA8 : gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, image)
  if (colour) gl.generateMipmap(gl.TEXTURE_2D)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, colour ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR)
  // Past its edges, itself again: the picture moves a little.
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT)
  return made
}

export type Show = ReturnType<typeof openShow>

export function openShow(canvas: OffscreenCanvas | HTMLCanvasElement, shape: Shape, small: boolean, dusk: ImageBitmap, map: ImageBitmap) {
  const context = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' }) as WebGL2RenderingContext | null
  if (!context) throw new Error('no WebGL 2')
  const g = context, wide = map.width, high = map.height / 2, many = LIGHTS[small ? 'small' : 'large']
  const { aspect, fov, lookAt, horizon } = SHAPES[shape], tall = Math.tan((fov * Math.PI) / 360), tan = [tall * aspect, tall] as const
  const plateAt = poseAt(ENTRY, lookAt)
  const soften = program(g, FULL, SOFTEN), scene = program(g, FULL, PICTURE), light = program(g, LIGHT, STROKE), snow = program(g, SNOW, FLAKE), ink = program(g, FIGURE, INK)
  const none = g.createVertexArray(), swarm = g.createVertexArray()
  g.pixelStorei(g.UNPACK_COLORSPACE_CONVERSION_WEBGL, g.NONE)
  texture(g, MAP, map, false)
  texture(g, DUSK, dusk, true)
  for (const { use, at } of [soften, scene, light, snow, ink]) {
    use()
    for (const [name, unit] of [['uWhen', WHEN], ['uDusk', DUSK], ['uLit', LIT], ['uAges', AGES], ['uSheet', SHEET], ['uMap', MAP]] as const) g.uniform1i(at(name), unit)
    g.uniform2f(at('uMapSize'), wide, high)
    g.uniform2f(at('uTan'), tan[0], tan[1])
    g.uniform1f(at('uHorizon'), horizon)
    g.uniform1f(at('uFar'), FAR)
  }

  // The map, as the picture wants it: once.
  g.bindVertexArray(none)
  texture(g, WHEN, null, false)
  g.texStorage2D(g.TEXTURE_2D, 1, g.RGBA8, wide, high)
  const sheet = g.createFramebuffer()
  g.bindFramebuffer(g.FRAMEBUFFER, sheet)
  g.activeTexture(g.TEXTURE0 + WHEN)
  g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, g.getParameter(g.TEXTURE_BINDING_2D) as WebGLTexture, 0)
  soften.use()
  g.viewport(0, 0, wide, high)
  g.drawArrays(g.TRIANGLES, 0, 3)
  g.bindFramebuffer(g.FRAMEBUFFER, null)
  g.deleteFramebuffer(sheet)

  // How long ago each step of the order was called.
  const ages = new Float32Array(ORDERS)
  texture(g, AGES, null, false)
  g.texStorage2D(g.TEXTURE_2D, 1, g.R16F, ORDERS, 1)

  // The lights. Where they land is known when the lit picture comes; until then they only fall.
  const places = g.createBuffer()
  g.bindVertexArray(swarm)
  g.bindBuffer(g.ARRAY_BUFFER, places)
  g.bufferData(g.ARRAY_BUFFER, new Float32Array(many * FIELDS).map((_, i) => (i % FIELDS === FIELDS - 1 ? (Math.floor(i / FIELDS) * 0.7548776662) % 1 : 0)), g.STATIC_DRAW)
  for (const [slot, from] of [[0, 0], [1, 16]] as const) {
    g.enableVertexAttribArray(slot)
    g.vertexAttribPointer(slot, 4, g.FLOAT, false, FIELDS * 4, from)
    g.vertexAttribDivisor(slot, 1)
  }

  scene.use()
  g.uniformMatrix3fv(scene.at('uTo'), false, rows(plateAt))
  g.uniform3f(scene.at('uPlate'), ...plateAt.eye)
  light.use()
  g.uniform1f(light.at('uGlow'), GLOW[shape])

  const small2d = (image: ImageBitmap, rowsOf: number): Uint8ClampedArray => {
    const pen = new OffscreenCanvas(wide, rowsOf).getContext('2d', { willReadFrequently: true })!
    pen.imageSmoothingQuality = 'high'
    pen.drawImage(image, 0, 0, wide, rowsOf)
    return pen.getImageData(0, 0, wide, rowsOf).data
  }
  const reading: Omit<Reading, 'lit'> = { dark: small2d(dusk, high), map: small2d(map, high * 2), width: wide, height: high }
  g.uniform4fv(light.at('uRiver'), riverKeys(shape, moonIn(reading)))
  dusk.close()
  map.close()

  let ready = false, figure: Figure | null = null, centred = 0
  return {
    get ready(): boolean { return ready },
    /** Whether it has the number. */
    get counts(): boolean { return figure !== null },
    /** The town with its lights on: from here they have somewhere to go. */
    town(lit: ImageBitmap): void {
      texture(g, LIT, lit, true)
      g.bindBuffer(g.ARRAY_BUFFER, places)
      g.bufferData(g.ARRAY_BUFFER, landings(shape, { ...reading, lit: small2d(lit, high) }, many), g.STATIC_DRAW)
      scene.use()
      g.uniform2f(scene.at('uTexels'), lit.width, lit.height)
      lit.close()
      ready = true
    },
    figure(next: Figure): void {
      figure = next
      g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
      texture(g, SHEET, next.sheet, false)
      g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
      next.sheet.close()
    },
    /** `seconds`: the page's own clock, the one its snow falls by. `ratio`: pixels drawn to a pixel of the page. `share`: of the lights and the snow, for who cannot draw them all. */
    draw(line: Timeline, seconds: number, elapsed: number, ratio: number, share = 1): void {
      const { width, height } = canvas, fit = width / height / aspect
      const cover = fit < 1 ? ([fit, 1] as const) : ([1, 1 / fit] as const)
      const pose = poseAt(ENTRY - line.behind, lookAt, line.closer), { eye } = pose
      const end = Math.max(0, line.lifted), done = smooth(0.62, 1, end / SETTLED), wave = waveAt(line)
      // What is left in the river, and how much of it has got here.
      const swarmed = smooth(0.5, 1.7, line.clock) * (1 - line.called) ** 0.8 * (1 - done)

      agesOf(line, ages)
      g.activeTexture(g.TEXTURE0 + AGES)
      g.texSubImage2D(g.TEXTURE_2D, 0, 0, 0, ORDERS, 1, g.RED, g.FLOAT, ages)
      g.viewport(0, 0, width, height)
      g.clear(g.DEPTH_BUFFER_BIT)
      g.disable(g.BLEND)
      g.disable(g.DEPTH_TEST)
      g.bindVertexArray(none)

      scene.use()
      g.uniformMatrix3fv(scene.at('uFrom'), false, columns(pose))
      g.uniform3f(scene.at('uEye'), ...eye)
      g.uniform3f(scene.at('uMoved'), eye[0] - plateAt.eye[0], eye[1] - plateAt.eye[1], eye[2] - plateAt.eye[2])
      g.uniform2f(scene.at('uCover'), cover[0], cover[1])
      g.uniform1f(scene.at('uTime'), line.age)
      g.uniform1f(scene.at('uReady'), ready ? 1 : 0)
      g.uniform1f(scene.at('uCalled'), line.called)
      g.uniform1f(scene.at('uDark'), DARK + (0.86 - DARK) * line.called)
      g.uniform1f(scene.at('uMoon'), DARK + (1 - DARK) * smooth(0, 0.8, line.age))
      g.uniform1f(scene.at('uSwarm'), swarmed * 0.9)
      g.uniform1f(scene.at('uWave'), wave)
      g.uniform1f(scene.at('uDone'), done)
      g.drawArrays(g.TRIANGLES, 0, 3)

      g.enable(g.BLEND)
      g.enable(g.DEPTH_TEST)
      if (figure) {
        const shown = line.rise.shown, hundredths = String(Math.floor(shown * 100 + 1e-6)), { cell, high: tallest, digit, sign, space, y } = figure
        const whole = hundredths.length * digit + space + sign
        // It opens up for a digit more without a jump.
        centred = centred ? centred + (whole - centred) * (1 - Math.exp(-elapsed * 22)) : whole
        let pen = figure.x - centred / 2
        ink.use()
        g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA)
        g.uniform2f(ink.at('uPixels'), width, height)
        g.uniform1f(ink.at('uDepth'), (430 / FAR) * 2 - 1)
        g.uniform1f(ink.at('uShown'), 1 - smooth(LEAVES, LEAVES + LEAVING, end))
        const glyph = (which: number, advance: number): void => {
          g.uniform4f(ink.at('uCell'), (pen + (advance - cell) / 2) * ratio, y * ratio, cell * ratio, tallest * ratio)
          g.uniform4f(ink.at('uGlyph'), which / 11, 0, 1 / 11, 1)
          g.drawArrays(g.TRIANGLE_STRIP, 0, 4)
          pen += advance
        }
        for (const one of hundredths) glyph(Number(one), digit)
        pen += space
        glyph(10, sign)
      }

      g.depthMask(false)
      if (done < 1) {
        light.use()
        g.bindVertexArray(swarm)
        g.blendFunc(g.ONE, g.ONE)
        g.uniformMatrix3fv(light.at('uBack'), false, rows(pose))
        g.uniform3f(light.at('uEye'), ...eye)
        g.uniform2f(light.at('uCover'), cover[0], cover[1])
        g.uniform2f(light.at('uPixels'), width, height)
        g.uniform1f(light.at('uClock'), line.clock)
        g.uniform1f(light.at('uShutter'), 0.017 * line.rate)
        g.uniform1f(light.at('uGrain'), ratio)
        g.uniform1f(light.at('uWave'), wave)
        g.uniform1f(light.at('uTown'), ready ? 1 : 0)
        g.uniform1f(light.at('uThin'), 0.4 + 0.6 * Math.sqrt(1 - line.called))
        g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, 4, Math.round(many * share))
        g.bindVertexArray(none)
      }

      snow.use()
      g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA)
      g.uniformMatrix3fv(snow.at('uBack'), false, rows(pose))
      g.uniform3f(snow.at('uEye'), ...eye)
      g.uniform2f(snow.at('uCover'), cover[0], cover[1])
      g.uniform1f(snow.at('uTime'), seconds)
      g.uniform1f(snow.at('uHeight'), height)
      g.uniform1f(snow.at('uShare'), line.called)
      g.uniform1f(snow.at('uSwarm'), swarmed)
      // The two falls the city has.
      for (const [box, count] of [[150, small ? 4000 : 9000], [34, small ? 5000 : 9000]] as const) {
        g.uniform1f(snow.at('uSize'), box)
        g.uniform1f(snow.at('uFade'), smooth(0, 1.2, line.age))
        g.drawArrays(g.POINTS, 0, count)
      }
      g.depthMask(true)
    },
    context: g,
  }
}
