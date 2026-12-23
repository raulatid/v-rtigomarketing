/** What the slab in front has to say: its words cut in the stone, its figures standing on the sand and its chart on a plinth. */
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import type { CaseStudy, CaseStudyMetric } from '../../content/types'
import { OUTPUT } from '../glsl'
import { RING } from './arenaBowl'
import { CHART, chartMaterial, type Mark, sculpt } from './arenaChart'
import { type Light, SLAB, slabMaterial } from './arenaLight'
import { Board, fit, picture, type Type, wrap } from './board'

const TOP = RING.sand + SLAB.h, FACE = SLAB.ring + SLAB.t / 2
/** Where a slab carries its name: the same place in front and at the back of the ring. */
export const PLATE = { w: 3.4, h: 1.62, y: TOP - 0.3 - 0.81 } as const
const WORDS = { w: 3.44, top: PLATE.y - PLATE.h / 2 + 0.16 } as const
const DEEP = 0.9
const FIGURE = [640, 340] as const

const PRINT_VERTEX = /* glsl */ `
uniform float uLayers;
varying vec2 vUv;
varying float vLayer;
void main() {
  vUv = uv;
  // Letters with a body: the same drawing, one behind another.
  vLayer = uLayers > 1.0 ? float(gl_InstanceID) / (uLayers - 1.0) : 1.0;
  vec4 at = modelMatrix * vec4(position - vec3(0.0, 0.0, (1.0 - vLayer) * 0.20), 1.0);
  gl_Position = projectionMatrix * viewMatrix * at;
}
`
const PRINT_FRAGMENT = /* glsl */ `
uniform sampler2D uMap;
uniform float uShow;
uniform float uPower;
uniform float uFoot; // the share, from below, that has no body
uniform float uTrue; // a logo keeps its own colours, whatever the light
uniform vec3 uTint;
varying vec2 vUv;
varying float vLayer;
void main() {
  vec4 t = texture2D(uMap, vUv);
  float down = 1.0 - vUv.y, edge = uShow * 1.25 - down;
  float a = t.a * smoothstep(0.0, 0.22, edge);
  if (vLayer < 0.999) a *= step(uFoot, vUv.y);
  // Unlit it is not there, rather than black.
  a *= min(1.0, uPower);
  if (a < 0.004) discard;
  // Written by a light that runs down it.
  vec3 c = vLayer < 0.999 ? uTint * (0.10 + 0.34 * vLayer * vLayer) : t.rgb * uPower * (1.0 + 2.2 * smoothstep(0.35, 0.05, edge));
  gl_FragColor = vec4(c, 1.0);
${OUTPUT}
  if (uTrue > 0.5) gl_FragColor.rgb = linearToOutputTexel(vec4(t.rgb, 1.0)).rgb * min(1.0, uPower * 0.36);
  gl_FragColor = vec4(gl_FragColor.rgb * a, a);
}
`
export function printMaterial(texture: THREE.Texture | null, layers = 1, foot = 0): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: PRINT_VERTEX, fragmentShader: PRINT_FRAGMENT, transparent: true, depthWrite: false,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    uniforms: { uMap: { value: texture }, uShow: { value: 1 }, uPower: { value: 2.4 }, uLayers: { value: layers }, uFoot: { value: foot }, uTrue: { value: 0 }, uTint: { value: new THREE.Color(1, 1, 1) } },
  })
}

/** The brand's colour as light: as bright as it goes, and white for a brand that has none. */
export function tintOf(hex: string): THREE.Color {
  const colour = new THREE.Color(hex), most = Math.max(colour.r, colour.g, colour.b)
  return most < 0.03 ? colour.setRGB(1, 1, 1) : colour.multiplyScalar(1 / most)
}

const inBox = (image: HTMLImageElement, w: number, h: number): [number, number] => {
  // A drawing with no size of its own says nothing of it.
  const [iw, ih] = [image.naturalWidth || 400, image.naturalHeight || 200], k = Math.min(w / iw, h / ih)
  return [iw * k, ih * k]
}
/** A logo drawn all in black would be lost on black stone: it turns white. One with a ground of its own, or only some black in it, is left alone. */
function lift(pen: CanvasRenderingContext2D, w: number, h: number): void {
  try {
    const seen = pen.getImageData(0, 0, w, h), { data } = seen
    const black = (i: number): boolean => { const r = data[i]!, g = data[i + 1]!, b = data[i + 2]!, most = Math.max(r, g, b); return most <= 110 && most - Math.min(r, g, b) <= 45 }
    let ink = 0, dark = 0
    for (let i = 0; i < data.length; i += 4) if (data[i + 3]! > 128) { ink++; if (black(i)) dark++ }
    if (dark < ink * 0.6) return
    for (let i = 0; i < data.length; i += 4) if (data[i + 3] && black(i)) data[i] = data[i + 1] = data[i + 2] = 255 - Math.max(data[i]!, data[i + 1]!, data[i + 2]!) * 0.4
    pen.putImageData(seen, 0, 0)
  } catch { /* A picture from elsewhere that may not be read: as it comes. */ }
}
/** The logo of a client, or its name set in the site's own type. Answers whether it is the logo. */
export async function paintPlate(board: Board, one: CaseStudy, type: Type): Promise<boolean> {
  const logo = await picture(one.logo) ?? await picture(one.isotype)
  board.paint((pen, w, h) => {
    if (logo) {
      const [lw, lh] = inBox(logo, w * 0.94, h * 0.8)
      pen.drawImage(logo, (w - lw) / 2, (h - lh) / 2, lw, lh)
      lift(pen, w, h)
      return
    }
    pen.fillStyle = '#fff'
    pen.textAlign = 'center'
    pen.textBaseline = 'middle'
    const set = (lines: number, most: number): number => fit(pen, one.name, w * 0.94, lines, most, (s) => `500 ${s}px ${type.display}`)
    // Two lines, or three if a long name gains by it.
    const three = set(3, h * 0.28), two = set(2, h * 0.4), size = three > two * 1.12 ? three : two
    pen.font = `500 ${size}px ${type.display}`
    const lines = wrap(pen, one.name, w * 0.94)
    lines.forEach((line, i) => pen.fillText(line, w / 2, h * (lines.length > 1 ? 0.46 : 0.5) + (i - (lines.length - 1) / 2) * size * (lines.length > 2 ? 1.08 : 1)))
  })
  return logo !== null
}

// --- Figures that count ------------------------------------------------------------------------------------------------
interface Count { before: string; to: number; decimals: number; grouped: boolean; after: string; whole: string }
/** Takes a figure apart as it is written in Spain: thousands with a point, decimals with a comma. */
export function readFigure(whole: string): Count | null {
  const found = /^(\D*)(\d[\d.,]*\d|\d)([\s\S]*)$/.exec(whole)
  if (!found) return null
  const [, before = '', digits = '', after = ''] = found
  const grouped = /^\d{1,3}(\.\d{3})+(,\d+)?$/.test(digits), plain = grouped ? digits.replaceAll('.', '') : digits
  const [, decimals = ''] = plain.split(/[.,]/)
  return { before, to: Number(plain.replace(',', '.')), decimals: decimals.length, grouped, after, whole }
}
export function atShare(count: Count, share: number): string {
  if (share >= 1) return count.whole.slice(0, count.whole.length - count.after.length)
  return count.before + (count.to * share).toLocaleString('es-ES', { minimumFractionDigits: count.decimals, maximumFractionDigits: count.decimals, useGrouping: count.grouped })
}

const hasChart = (of: CaseStudy): boolean => !!of.chart?.values.length
export interface Pose { away: number; eye: number }

export function createStage(light: Light, renderer: THREE.WebGLRenderer, type: Type, small: boolean) {
  const group = new THREE.Group(), slate = new THREE.Group()
  group.visible = false
  group.add(slate)
  const unit = new THREE.PlaneGeometry(1, 1)
  const plane = (material: THREE.Material, order: number): THREE.Mesh => { const mesh = new THREE.Mesh(unit, material); mesh.renderOrder = order; return mesh }

  const words = new Board(small ? 768 : 1024, small ? 560 : 746, renderer), said = printMaterial(words.texture), text = plane(said, 3)
  slate.add(text)
  const caption = new Board(small ? 1024 : 1536, small ? 256 : 256, renderer), captioned = printMaterial(caption.texture), label = plane(captioned, 5)
  const stone = slabMaterial(light), foot = new THREE.InstancedBufferAttribute(new Float32Array(4), 4)
  const plinth = new THREE.InstancedMesh(new THREE.BufferGeometry(), stone, 1)
  plinth.frustumCulled = false
  const glass = chartMaterial(light), chart = new THREE.Mesh(new THREE.BufferGeometry(), glass), dais = new THREE.Group()
  chart.renderOrder = 4
  chart.frustumCulled = false
  dais.add(label, chart)
  group.add(plinth, dais)
  const LAYERS = 9
  const figures = [0, 1, 2, 3].map(() => {
    const board = new Board(...FIGURE, renderer), material = printMaterial(board.texture, LAYERS, 0.3), mesh = new THREE.InstancedMesh(unit, material, LAYERS)
    mesh.frustumCulled = false
    mesh.renderOrder = 5
    return { board, material, mesh, count: null as Count | null, metric: null as CaseStudyMetric | null, drawn: '' }
  })

  let one: CaseStudy | null = null, tint = new THREE.Color(1, 1, 1), marks: Mark[] = [], wheel = false
  /** What the picture is like: upright or not, and how many metres a pixel of the page is at each depth. */
  let tall = false, pose: Pose = { away: 28.8, eye: 3.3 }, pixels = 0, grain = (depth: number): number => depth * 0.00106
  let chartScale = 1, plinthSize: [number, number] = [5, 0.74], sinking = 1, tellBottom = 2.7, rows = 1, stoneHeight = 1
  /** One figure and a chart, with room for both: one on either side of the slab, which keeps all its height for the words. */
  let paired = false

  const layout = (aspect: number, real: number, slope: number): Pose => {
    // On a low window everything shrinks with it, and on a very tall one it grows.
    const height = Math.min(900, Math.max(720, real))
    const key = Math.round(aspect * 500) * 10000 + Math.round(height)
    if (key === pixels) return pose
    pixels = key
    tall = aspect < 1.2
    const face = tall ? Math.max(8.3, SLAB.w / (0.84 * 2 * slope * aspect)) : 11.4, top = Math.max(94, height * 0.112)
    grain = (depth) => (2 * slope * depth) / height
    const eye = TOP - (height / 2 - top) * grain(face), away = FACE + face
    pose = { away, eye }
    const half = slope * aspect

    // The plinth and what stands on it, clear of the page's buttons.
    const depth = tall ? face - 2 : face - 1.75, per = grain(depth)
    const near = face - 1.2, clear = (SLAB.w / 2) * (near / face) + 34 * grain(near), beside = Math.min(360 * grain(near), half * near - clear - 44 * grain(near))
    paired = !tall && !!one && hasChart(one) && one.metrics.length === 1 && beside > 250 * grain(near)
    const wide = tall ? Math.min(3.4, 2 * half * depth * 0.9) : paired ? (beside * depth) / near : 5
    chartScale = wide / 5
    const low = Math.max(RING.sand, eye - (height / 2 - (tall ? 128 : 92)) * per)
    // The names of a wheel's pieces, on one line if they fit.
    rows = wheel ? Math.min(3, Math.ceil(marks.reduce((all, m) => all + (m.text.length + m.value!.length + 1) * 9.1 + 32, 0) / ((wide * 0.97) / per))) : 1
    plinthSize = [wide, ((tall ? 62 : 72) + (rows - 1) * 24) * per]
    plinth.geometry.dispose()
    stoneHeight = plinthSize[1] + low - RING.sand + 0.05
    plinth.geometry = new RoundedBoxGeometry(wide, stoneHeight, DEEP * chartScale, 2, 0.03)
    plinth.geometry.setAttribute('aFoot', foot)
    dais.position.set(paired ? ((clear + beside / 2) * depth) / near : 0, low + plinthSize[1], pose.away - depth)
    chart.scale.setScalar(chartScale)
    label.scale.set(wide * 0.97, plinthSize[1], 1)
    label.position.set(0, -plinthSize[1] / 2, (DEEP * chartScale) / 2 + 0.012)
    // On an upright screen the figures come out of the stone, between the words and the chart; else they stand on the sand.
    const many = one?.metrics.length ?? 2, pairs = Math.max(1, Math.ceil(Math.min(4, many) / 2))
    const chartTop = one && (paired || !hasChart(one)) ? RING.sand + 0.5 : dais.position.y + CHART.h * chartScale, seen = eye - ((eye - chartTop) * face) / depth
    if (tall) {
      const at = face - 0.2, each = Math.min((1.78 * FIGURE[1]) / FIGURE[0], (116 / pairs + (pairs > 1 ? 20 : 0)) * grain(at))
      tellBottom = Math.max(RING.sand, seen + 0.04) + each * pairs
      figures.forEach(({ mesh }, i) => {
        // The odd one out goes in the middle.
        const side = many % 2 && i === many - 1 ? 0 : i % 2 ? 1 : -1
        mesh.scale.set((each * FIGURE[0]) / FIGURE[1], each, 1)
        mesh.position.set(side * 0.93, tellBottom - each * (Math.floor(i / 2) + 0.5), FACE + 0.2)
        slate.add(mesh)
      })
    } else {
      tellBottom = Math.max(RING.sand + 0.4, seen + 0.05)
      const at = near, edge = half * at, from = paired ? clear : (wide / 2) * (at / depth) + 28 * grain(at)
      // Two rows of them reach up to the page's arrows.
      const room = paired ? beside : Math.min(360 * grain(at), edge - from - (pairs > 1 ? 116 : 44) * grain(at))
      figures.forEach(({ mesh }, i) => {
        // One alone, with no chart, stands before its slab.
        const side = many === 1 && one && !hasChart(one) ? 0 : i % 2 ? 1 : -1, w = room, h = (w * FIGURE[1]) / FIGURE[0]
        mesh.scale.set(w, h, 1)
        mesh.position.set(side * (from + room / 2), RING.sand + 0.05 + h * (0.5 + Math.floor(i / 2) * 1.04), pose.away - at)
        // Turned a little towards whoever looks.
        mesh.rotation.y = -side * 0.12
        group.add(mesh)
      })
    }
    text.scale.set(WORDS.w, WORDS.top - tellBottom, 1)
    text.position.set(0, (WORDS.top + tellBottom) / 2, FACE + 0.012)
    if (one) paint(one)
    return pose
  }

  // --- Writing it -----------------------------------------------------------------------------------------------------
  const paintWords = (of: CaseStudy): void => words.paint((pen, w, h) => {
    // Pixels of the canvas to one of the page, both ways, so letters are not stretched.
    const across = (WORDS.w / grain(pose.away - FACE)), k = w / across, high = ((WORDS.top - tellBottom) / grain(pose.away - FACE)) * k
    pen.scale(1, h / high)
    pen.fillStyle = '#fff'
    pen.textAlign = 'center'
    pen.textBaseline = 'alphabetic'
    let y = 4 * k
    if (of.logo || of.isotype) {
      const size = fit(pen, of.name, w, 1, 25 * k, (s) => `500 ${s}px ${type.display}`)
      y += size
      pen.fillText(of.name, w / 2, y)
      y += 6 * k
    }
    if (of.sector) {
      const size = fit(pen, of.sector, w * 0.98, 2, 17.5 * k, (s) => `500 ${s}px ${type.display}`)
      for (const line of wrap(pen, of.sector, w * 0.98)) { y += size * 1.1; pen.fillText(line, w / 2, y) }
      y += 14 * k
    }
    // With no chart under it there is room to say it louder, and with no figures either the words have the stone to themselves.
    const alone = !hasChart(of) && !of.metrics.length, roomy = alone || paired
    let size = alone ? 31 : paired ? 27 : !hasChart(of) ? 23 : tall ? 21 : 19, lines: string[] = []
    for (; size >= 16; size -= 0.5) {
      pen.font = `400 ${size * k}px ${type.text}`
      lines = wrap(pen, of.summary, w * 0.985)
      if (y + lines.length * size * 1.32 * k <= high * (roomy ? 0.9 : 1) - 4 * k) break
    }
    size = Math.max(16, size)
    const fits = Math.max(1, Math.floor((high - 4 * k - y) / (size * 1.32 * k)))
    if (lines.length > fits) { lines = lines.slice(0, fits); lines[fits - 1] = `${lines[fits - 1]!.replace(/[\s,.;:]*\S*$/, '')}…` }
    pen.fillStyle = 'rgba(255,255,255,0.86)'
    lines.forEach((line, i) => pen.fillText(line, w / 2, y + (i * 1.32 + 0.95) * size * k))
    if (!roomy) return
    // What was done for them, on the stone the words leave free: whole lines of it, or nothing.
    pen.font = `500 ${16 * k}px ${type.display}`
    let at = y + lines.length * size * 1.32 * k + 20 * k
    for (const detail of of.details) {
      const said = wrap(pen, detail, w * 0.9), tall = said.length * 20 * k + 19 * k
      if (at + tall > high - 10 * k) break
      pen.fillStyle = 'rgba(255,255,255,0.22)'
      pen.fillRect(w * 0.05, at, w * 0.9, Math.max(1, 0.8 * k))
      pen.fillStyle = '#fff'
      said.forEach((line, i) => pen.fillText(line, w / 2, at + (24 + i * 20) * k))
      at += tall
    }
  })
  const paintCaption = (of: CaseStudy): void => caption.paint((pen, w, h) => {
    if (!of.chart) return
    const across = (plinthSize[0] * 0.97) / grain(pose.away - dais.position.z), k = w / across, high = (plinthSize[1] / grain(pose.away - dais.position.z)) * k
    pen.scale(1, h / high)
    pen.textBaseline = 'alphabetic'
    // Its lines, evenly: the pieces and, under them, what they are.
    const line = high / (rows + 1.35), row = line * 0.98, base = high - line * 0.55, ink = '#fff', soft = 'rgba(255,255,255,0.8)', size = 16.5 * k
    if (wheel) {
      const gap = 18 * k, chip = 11 * k, each = Math.ceil(marks.length / rows)
      for (let r = 0; r < rows; r += 1) {
        const items = marks.slice(r * each, (r + 1) * each), y = row + r * line
        let s = size, widths: number[] = [], all = 0
        for (; s > 9 * k; s *= 0.96) {
          pen.font = `500 ${s}px ${type.display}`
          widths = items.map((m) => chip + 7 * k + pen.measureText(`${m.text} ${m.value}`).width)
          all = widths.reduce((a, b) => a + b, gap * (items.length - 1))
          if (all <= w) break
        }
        let x = (w - all) / 2
        pen.textAlign = 'left'
        items.forEach((m, i) => {
          pen.fillStyle = `#${tint.clone().multiplyScalar(0.03 + 0.3 * m.tone!).getHexString()}`
          pen.fillRect(x, y - chip * 0.95, chip, chip)
          pen.fillStyle = soft
          pen.fillText(m.text, x + chip + 7 * k, y)
          pen.fillStyle = ink
          pen.fillText(m.value!, x + chip + 7 * k + pen.measureText(`${m.text} `).width, y)
          x += widths[i]! + gap
        })
      }
    } else {
      // Each word under its piece, with its value while there is room for both.
      const share = (CHART.w * chartScale) / (plinthSize[0] * 0.97), room = marks.length > 2 || of.chart.type === 'bars' ? (w * share) / marks.length - 10 * k : w * 0.4
      pen.font = `500 ${size}px ${type.display}`
      const full = marks.every((m) => pen.measureText(`${m.text} ${m.value}`).width <= room), skip = full ? 1 : Math.max(1, Math.ceil(Math.max(...marks.map((m) => pen.measureText(m.text || m.value!).width)) / room))
      marks.forEach((m, i) => {
        if (i % skip) return
        const bars = of.chart!.type === 'bars', x = w / 2 + (m.at * share * w) / 2
        const a = m.text && full ? `${m.text} ` : m.text, b = full || !m.text ? m.value! : '', wa = pen.measureText(a).width, all = wa + pen.measureText(b).width
        const left = bars ? x - all / 2 : m.at < 0 ? x : x - all
        pen.textAlign = 'left'
        pen.fillStyle = soft
        pen.fillText(a, left, row)
        pen.fillStyle = ink
        pen.fillText(b, left + wa, row)
      })
    }
    pen.fillStyle = soft
    pen.textAlign = 'center'
    fit(pen, of.chart.title, w * 0.98, 1, size, (s) => `400 ${s}px ${type.text}`)
    pen.fillText(of.chart.title, w / 2, base)
  })
  const paintFigure = (figure: (typeof figures)[number], share: number): void => {
    const { metric, count, board } = figure
    if (!metric) return
    const now = count ? atShare(count, share) : metric.value
    if (now === figure.drawn) return
    figure.drawn = now
    board.paint((pen, w, h) => {
      const tail = count?.after ?? '', little = tail.trim().length > 1, font = (s: number): string => `500 ${s}px ${type.display}`
      // Its label, no smaller than sixteen of the page's pixels, and the figure in what is left.
      const at = tall ? pose.away - FACE - 0.2 : pose.away - figure.mesh.position.z, k = w / (figure.mesh.scale.x / grain(at))
      const whole = count ? atShare(count, 1) : metric.value, base = Math.min(h * 0.62, h - 32 * k), most = base * 0.96
      let size = most, body = 0, end = 0
      for (; size > 20; size *= 0.95) {
        pen.font = font(size)
        body = pen.measureText(whole).width
        if (little) pen.font = font(size * 0.46)
        end = pen.measureText(tail).width
        if (body + end <= w * 0.97) break
      }
      const start = (w - body - end) / 2
      figure.material.uniforms.uFoot!.value = 1 - (base + 6 * k) / h
      pen.fillStyle = '#fff'
      pen.textBaseline = 'alphabetic'
      pen.font = font(size)
      pen.textAlign = 'right'
      pen.fillText(now, start + body, base)
      pen.textAlign = 'left'
      if (little) pen.font = font(size * 0.46)
      pen.fillText(tail, start + body, base)
      pen.textAlign = 'center'
      fit(pen, metric.label, w * 0.99, 1, 18 * k, (s) => `500 ${s}px ${type.display}`)
      pen.fillText(metric.label, w / 2, base + 25 * k)
    })
  }
  const paint = (of: CaseStudy): void => {
    paintWords(of)
    paintCaption(of)
    for (const figure of figures) { figure.drawn = ''; paintFigure(figure, shownShare(shown)) }
  }

  // --- Its time ----------------------------------------------------------------------------------------------------------
  let shown = 0, veil = 0, heat = 0
  const ease = (x: number): number => { const t = Math.min(1, Math.max(0, x)); return 1 - (1 - t) ** 3 }
  const shownShare = (t: number): number => ease((t - 0.3) / 1.15)
  const matrix = new THREE.Matrix4(), world = new THREE.Vector3(), white = new THREE.Vector3(0.9, 0.86, 0.8)

  return {
    group, slate, layout,
    get pose(): Pose { return pose },
    get tall(): boolean { return tall },
    get item(): CaseStudy | null { return one },
    get gone(): boolean { return veil <= 0 },
    /** Another client: only when the one before has gone. */
    set(of: CaseStudy): void {
      const shape = (it: CaseStudy | null): string => `${Math.ceil(Math.min(4, it?.metrics.length ?? 2) / 2)} ${it ? hasChart(it) : true} ${it?.metrics.length === 1}`, again = wheel || shape(one) !== shape(of)
      one = of
      tint = tintOf(of.brandColor)
      chart.geometry.dispose()
      const made = of.chart && hasChart(of) ? sculpt(of.chart) : null
      chart.geometry = made?.geometry ?? new THREE.BufferGeometry()
      marks = made?.marks ?? []
      wheel = made?.wheel ?? false
      chart.visible = plinth.visible = label.visible = made !== null
      glass.uniforms.uWheel!.value = wheel ? 1 : 0
      ;(glass.uniforms.uTint!.value as THREE.Color).copy(tint)
      figures.forEach((figure, i) => {
        const metric = of.metrics[i] ?? null
        figure.metric = metric
        figure.count = metric && readFigure(metric.value)
        figure.mesh.visible = metric !== null
        ;(figure.material.uniforms.uTint!.value as THREE.Color).copy(tint)
      })
      shown = 0
      // Another shape of it is measured, and written, on the next frame.
      if (again || wheel) pixels = 0
      else paint(of)
    },
    /** Shows or puts away; `turned` is how far round the ring its slab has gone. */
    step(elapsed: number, on: boolean, turned: number, still: boolean, hot: boolean): void {
      veil = Math.min(1, Math.max(0, veil + elapsed * (on ? 6 : -5.5)))
      if (on) shown = still ? 9 : shown + elapsed
      heat += ((hot ? 1 : 0) - heat) * Math.min(1, elapsed * 9)
      group.visible = veil > 0 && one !== null
      if (!group.visible || !one) { for (const glow of light.uGlowTint.value) glow.setScalar(0); return }
      slate.rotation.y = turned
      const grow = ease((shown - 0.3) / 1.25) * 0.4 + Math.min(1, Math.max(0, (shown - 0.3) / 1.25)) * 0.6, up = ease(shown / 0.5) * (still ? 1 : ease(veil))
      sinking = (1 - up) * -(stoneHeight + 0.1)
      said.uniforms.uShow!.value = still ? 1 : Math.min(1, shown / 0.6)
      said.uniforms.uPower!.value = 3.4 * veil * (1 + 0.25 * heat)
      captioned.uniforms.uShow!.value = still ? 1 : Math.min(1, Math.max(0, (shown - 0.3) / 0.5))
      captioned.uniforms.uPower!.value = 3.2 * veil
      label.position.y = -plinthSize[1] / 2 + sinking
      chart.position.y = sinking
      glass.uniforms.uGrow!.value = grow
      glass.uniforms.uPower!.value = 1.15 * veil * (1 + 0.3 * heat)
      plinth.setMatrixAt(0, matrix.makeTranslation(dais.position.x, dais.position.y + sinking - stoneHeight / 2, dais.position.z).premultiply(group.matrixWorld))
      plinth.instanceMatrix.needsUpdate = true
      foot.setXYZW(0, tint.r * grow * 0.8, tint.g * grow * 0.8, tint.b * grow * 0.8, 0)
      foot.needsUpdate = true
      figures.forEach((figure, i) => {
        if (!figure.metric) return
        paintFigure(figure, still ? 1 : shownShare(shown - i * 0.12))
        figure.material.uniforms.uShow!.value = still ? 1 : Math.min(1, Math.max(0, (shown - 0.25 - i * 0.12) / 0.45))
        figure.material.uniforms.uPower!.value = 4 * veil * (1 + 0.2 * heat)
      })
      // What all of it throws on the sand.
      const [a, b, c] = light.uGlow.value as [THREE.Vector4, THREE.Vector4, THREE.Vector4], [ta, tb, tc] = light.uGlowTint.value as [THREE.Vector3, THREE.Vector3, THREE.Vector3]
      world.set(dais.position.x, 0, dais.position.z).applyMatrix4(group.matrixWorld)
      a.set(world.x, world.z, plinthSize[0] / 2, (DEEP * chartScale) / 2)
      ta.set(tint.r, tint.g, tint.b).multiplyScalar(one.chart && !tall ? grow * veil * 0.85 : 0)
      for (const [glow, colour, i] of [[b, tb, 0], [c, tc, 1]] as const) {
        const { mesh, metric } = figures[i]!
        world.set(mesh.position.x, 0, mesh.position.z).applyMatrix4(group.matrixWorld)
        glow.set(world.x, world.z, mesh.scale.x * 0.34, 0.06)
        colour.copy(white).multiplyScalar(metric && !tall ? 0.42 * veil * shownShare(shown) : 0)
      }
    },
    /** What to compile and send to the card before it is seen. */
    textures: [words.texture, caption.texture, ...figures.map(({ board }) => board.texture)],
    dispose(): void {
      for (const it of [unit, plinth.geometry, chart.geometry, stone, glass, said, captioned, words.texture, caption.texture]) it.dispose()
      plinth.dispose()
      for (const { board, material, mesh } of figures) { board.texture.dispose(); material.dispose(); mesh.dispose() }
    },
  }
}
export type Stage = ReturnType<typeof createStage>
