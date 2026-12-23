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
/** Metres across that the words take of the slab. */
const WORDS = 3.44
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
/** A logo drawn all in black would be lost on black stone: it turns white. One with a ground of its own, or only some black in it, is left alone. Answers how far down its ink goes, if that may be read: many bring air of their own. */
function lift(pen: CanvasRenderingContext2D, w: number, h: number): number | null {
  try {
    const seen = pen.getImageData(0, 0, w, h), { data } = seen
    const black = (i: number): boolean => { const r = data[i]!, g = data[i + 1]!, b = data[i + 2]!, most = Math.max(r, g, b); return most <= 110 && most - Math.min(r, g, b) <= 45 }
    let ink = 0, dark = 0
    for (let i = 0; i < data.length; i += 4) if (data[i + 3]! > 128) { ink++; if (black(i)) dark++ }
    let last = data.length - 1
    while (last > 0 && data[last]! < 40) last -= 4
    const foot = Math.ceil(last / 4 / w) / h
    if (dark < ink * 0.6) return foot
    for (let i = 0; i < data.length; i += 4) if (data[i + 3] && black(i)) data[i] = data[i + 1] = data[i + 2] = 255 - Math.max(data[i]!, data[i + 1]!, data[i + 2]!) * 0.4
    pen.putImageData(seen, 0, 0)
    return foot
  } catch { return null /* A picture from elsewhere that may not be read: as it comes. */ }
}
/** The logo of a client, or its name set in the site's own type. Answers whether it is the logo, and how far down the plate it comes: a wide one leaves half of it for the words. */
export async function paintPlate(board: Board, one: CaseStudy, type: Type): Promise<{ logo: boolean; foot: number }> {
  const logo = await picture(one.logo) ?? await picture(one.isotype)
  let foot = 0.9
  board.paint((pen, w, h) => {
    if (logo) {
      const [lw, lh] = inBox(logo, w * 0.94, h * 0.8)
      pen.drawImage(logo, (w - lw) / 2, (h - lh) / 2, lw, lh)
      foot = lift(pen, w, h) ?? 0.5 + lh / h / 2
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
  return { logo: logo !== null, foot }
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
/** Metres from the middle of the ring, over its sand and to the right of the slab in front. */
export interface Pose { away: number; eye: number; aside: number }

export function createStage(light: Light, renderer: THREE.WebGLRenderer, type: Type, small: boolean) {
  const group = new THREE.Group(), slate = new THREE.Group()
  group.visible = false
  group.add(slate)
  const unit = new THREE.PlaneGeometry(1, 1)
  const plane = (material: THREE.Material, order: number): THREE.Mesh => { const mesh = new THREE.Mesh(unit, material); mesh.renderOrder = order; return mesh }

  const words = new Board(small ? 768 : 1024, small ? 560 : 746, renderer), said = printMaterial(words.texture), text = plane(said, 3)
  slate.add(text)
  const caption = new Board(small ? 1024 : 1536, small ? 256 : 256, renderer), captioned = printMaterial(caption.texture), plaque = plane(captioned, 5)
  const stone = slabMaterial(light), foot = new THREE.InstancedBufferAttribute(new Float32Array(4), 4)
  const plinth = new THREE.InstancedMesh(new THREE.BufferGeometry(), stone, 1)
  plinth.frustumCulled = false
  const glass = chartMaterial(light), chart = new THREE.Mesh(new THREE.BufferGeometry(), glass), dais = new THREE.Group()
  chart.renderOrder = 4
  chart.frustumCulled = false
  dais.add(plaque, chart)
  group.add(plinth, dais)
  const LAYERS = 9
  const figures = [0, 1, 2, 3].map(() => {
    const board = new Board(...FIGURE, renderer), material = printMaterial(board.texture, LAYERS, 0.3), mesh = new THREE.InstancedMesh(unit, material, LAYERS)
    mesh.frustumCulled = false
    mesh.renderOrder = 5
    return { board, material, mesh, count: null as Count | null, metric: null as CaseStudyMetric | null, drawn: '' }
  })
  type Figure = (typeof figures)[number]

  let one: CaseStudy | null = null, tint = new THREE.Color(1, 1, 1), marks: Mark[] = [], wheel = false, plateFoot = 0.9
  /**
   * What the picture is like: upright, wide, or a phone on its side; and how many metres a pixel of the page is at each
   * depth. All that is written is measured in those pixels, up from the foot of the picture.
   */
  let shape: 'tall' | 'wide' | 'low' = 'wide', pose: Pose = { away: 28.8, eye: 3.3, aside: 0 }, pixels = 0, grain = (depth: number): number => depth * 0.00106
  let chartScale = 1, plinthSize: [number, number] = [5, 0.74], sinking = 1, rows = 1, stoneHeight = 1
  /** One figure and a chart, with room for both: one on either side of the slab, which keeps all its height for the words. */
  let paired = false
  /** The smallest letter: some fourteen pixels of the real page. */
  let smallest = 14.2
  const pen = words.canvas.getContext('2d')!
  const display = (size: number): string => `500 ${size}px ${type.display}`, running = (size: number): string => `400 ${size}px ${type.text}`

  // --- What is said on the stone, before it is written ------------------------------------------------------------------
  interface Said { name: number; sector: number; sectors: string[]; head: number; size: number; lines: string[] }
  /** From line to line, in letters; and the air under the last one. */
  const LEAD = 1.32, TAIL = 10
  const headOf = (of: CaseStudy, across: number, named: boolean): Said => {
    const head: Said = { name: 0, sector: 0, sectors: [], head: 4, size: 0, lines: [] }
    if (named && (of.logo || of.isotype)) { head.name = fit(pen, of.name, across, 1, 25, display); head.head += head.name + 6 }
    if (of.sector) {
      head.sector = fit(pen, of.sector, across * 0.98, 2, Math.max(17.5, smallest), display)
      head.sectors = wrap(pen, of.sector, across * 0.98)
      head.head += head.sectors.length * head.sector * 1.1 + 13
    }
    return head
  }
  /** Breaks the text at a size, and answers how tall it all is. */
  const say = (head: Said, text: string, across: number, size: number): number => {
    pen.font = running(size)
    head.size = size
    head.lines = wrap(pen, text, across * 0.985)
    return head.head + head.lines.length * size * LEAD + TAIL
  }
  /** A label on one line, or on two before it goes under the smallest letter. */
  const labelled = (label: string, across: number): { size: number; lines: string[] } => {
    for (const most of [1, 2]) for (let size = 18; size >= smallest; size -= 0.5) {
      pen.font = display(size)
      const lines = wrap(pen, label, across)
      if (lines.length <= most && lines.every((line) => pen.measureText(line).width <= across)) return { size, lines }
    }
    return { size: fit(pen, label, across, 2, smallest, display), lines: wrap(pen, label, across) }
  }
  const footing = (label: { size: number; lines: string[] }): number => label.lines.length * label.size * 1.12 + 8

  let told: Said | null = null, high = 1
  const layout = (aspect: number, real: number, slope: number): Pose => {
    const key = Math.round(aspect * 500) * 10000 + Math.round(real)
    if (key === pixels) return pose
    pixels = key
    shape = aspect < 1.2 ? 'tall' : real < 520 ? 'low' : 'wide'
    // On a low window everything shrinks with it, and on a very tall one it grows. A phone on its side has nothing to shrink.
    const height = shape === 'low' ? real : Math.min(900, Math.max(720, real)), v = height / real
    smallest = 14.2 * Math.max(1, v)
    grain = (depth) => (2 * slope * depth) / height
    const half = slope * aspect, W = aspect * height, narrow = W / v <= 720
    // The page's buttons: the way out and, on a phone, the arrows beside it.
    const stand = (shape === 'low' ? 40 : shape === 'tall' ? (narrow ? 126 : 104) : 92) * (shape === 'wide' ? Math.max(1, v) : v)
    let top = Math.max(94, height * 0.112, 78 * v), face = 11.4, stone = 0
    if (shape === 'tall') {
      const deep = height - top - (narrow ? 28 * v : stand)
      face = Math.min(8.3, Math.max(5.4, SLAB.w / ((narrow ? 0.86 : 0.8) * 2 * half), (SLAB.h * height) / (2 * slope * deep)))
      // On a very long screen the stone and what stands before it share what is left.
      top += Math.max(0, height - stand - top - SLAB.h / grain(face)) * 0.15
    } else if (shape === 'low') {
      // Two columns: the stone, from the header or beside its button to the foot of the picture, and what it is about.
      stone = Math.max(150, Math.min(250, W / 2 - 158))
      top = W < 768 && W / 2 - 30 - stone >= 116 ? 14 : 66
      face = (SLAB.w * height) / (stone * 2 * slope)
    }
    const eye = TOP - (height / 2 - top) * grain(face), away = FACE + face
    pose = { away, eye, aside: shape === 'low' ? (30 + stone / 2) * grain(face) : 0 }
    stone = SLAB.w / grain(face)
    /** From pixels over the foot of the picture to metres over the sand, at a depth, and back. */
    const metres = (up: number, depth: number): number => eye - (height / 2 - up) * grain(depth), over = (y: number, depth: number): number => height / 2 - (eye - y) / grain(depth)
    const of = one, many = Math.min(4, of?.metrics.length ?? 2), across = WORDS / grain(face)
    const crown = PLATE.y + PLATE.h * (0.5 - plateFoot) - 0.1, wordsTop = over(crown, face), slabFoot = over(RING.sand, face)

    // The plinth and what stands on it, clear of the page's buttons.
    const depth = shape === 'tall' ? face - 2 : shape === 'low' ? face - 1.2 : face - 1.75, per = grain(depth)
    const near = face - 1.2, clear = (SLAB.w / 2) * (near / face) + 34 * grain(near), beside = Math.min(360 * grain(near), half * near - clear - 44 * grain(near))
    paired = shape === 'wide' && !!of && hasChart(of) && many === 1 && beside > 250 * grain(near)
    // The second column of a phone on its side, from the middle of the picture to its buttons.
    const column = Math.min(330, W / 2 - (W >= 800 ? 118 : 84) + 8), columnAt = column / 2 - 8
    const wide = shape === 'tall' ? Math.min(3.4, 2 * half * depth * 0.9, (SLAB.w * 1.1 * depth) / face) : shape === 'low' ? column * 0.94 * per : paired ? (beside * depth) / near : 5
    chartScale = wide / 5
    // The names of a wheel's pieces, on one line if they fit.
    rows = wheel ? Math.min(3, Math.ceil(marks.reduce((all, m) => all + (m.text.length + m.value!.length + 1) * 9.1 + 32, 0) / ((wide * 0.97) / per))) : 1
    const plinthTall = (shape === 'wide' ? 72 : shape === 'low' ? 48 : 62) * Math.max(1, smallest / 16.5) + (rows - 1) * 24
    const base = Math.max(stand, over(RING.sand, depth)), whole = (CHART.h * chartScale) / per

    // How much the words need decides how much is left for the figures and the chart.
    // Two and two on an upright stone; one under another where they would come out smaller than what is said of them.
    const counted = (of?.metrics ?? []).slice(0, 4).map((metric) => ({ metric, count: readFigure(metric.value) }))
    const abreast = shape === 'tall' && (many === 1 || counted.some(({ metric, count }) => { const [body, end] = widthOf(count ? atShare(count, 1) : metric.value, count?.after ?? '', 25); return body + end > stone * 0.455 })) ? 1 : 2
    const pairs = Math.max(1, Math.ceil(many / abreast))
    const cell = shape === 'tall' ? (abreast === 1 ? Math.min(stone * 0.86, 330) : stone * 0.47) : shape === 'low' ? (many > 3 ? column / 2 : column / Math.max(1, many)) - 8 : 0
    const label = cell ? Math.max(0, ...(of?.metrics ?? []).slice(0, 4).map((metric) => footing(labelled(metric.label, cell)))) : 0
    let squash = 1, row = 0, charted = !!of && hasChart(of), feet = 0, front = false
    told = null
    if (of) {
      const alone = !charted && !many
      const solve = (withChart: boolean, named: boolean, text = of.summary, forward = false): boolean => {
        // Where the figures begin, or the chart if they are elsewhere, or else the foot of the stone; on a long screen they may come forward from it.
        const floor = withChart && !paired ? base + plinthTall + 4 : shape === 'tall' && many ? Math.max(stand + 6, forward ? 0 : slabFoot + 10) : slabFoot + 14
        const lines = shape === 'tall' && many ? pairs : 0, least = label + 36, best = label + (withChart ? (pairs > 1 ? 44 : 62) : pairs > 1 ? 56 : Math.min(120, cell * 0.36))
        const chartLeast = withChart && !paired ? 56 * Math.max(1, v) : 0, chartBest = withChart && !paired ? whole : 0
        // One figure and no chart: it comes out of the foot of the stone.
        const single = shape === 'wide' && !withChart && many === 1 ? Math.min(330, stone * 0.86) * 0.53 + 8 : 0
        const room = shape === 'low' ? wordsTop - Math.max(14, slabFoot + 12) : wordsTop - floor - single, head = headOf(of, across, named)
        const need = shape === 'low' ? 0 : lines * least + chartLeast, want = shape === 'low' ? 0 : lines * best + chartBest
        // The words never leave the stone, even if the figures stand before it.
        const written = wordsTop - slabFoot - 6
        if (say(head, text, across, smallest) > Math.min(room - need, forward ? written : Infinity)) return false
        let size = Math.max(smallest, alone ? 31 : paired ? 27 : !withChart ? 23 : shape === 'tall' ? 21 : 19)
        while (size > smallest && say(head, text, across, size) > Math.min(room - want, forward ? written : Infinity)) size = Math.max(smallest, size - 0.5)
        const left = room - say(head, text, across, size)
        told = head
        charted = withChart
        front = forward
        high = room
        if (shape === 'low') return true
        const chartTall = chartBest ? Math.min(chartBest, Math.max(chartLeast, left - lines * best)) : 0
        squash = chartBest ? chartTall / chartBest : 1
        row = lines ? Math.min(best * (withChart ? 1.25 : 1.1), (left - chartTall) / lines) : 0
        feet = floor + chartTall
        high = Math.min(room - chartTall - lines * row, forward ? written : Infinity)
        return true
      }
      // What does not fit gives way in this order: the height of the chart, the name that the logo already says, the chart; and
      // on the smallest phones the last sentences, whole. On its side the chart takes nothing from the words, and stays.
      const drawn = charted, ways = [[drawn, true, false], [drawn, false, false], ...(drawn && shape !== 'low' ? [[false, true, false], [false, false, false]] : []), ...(shape === 'tall' ? [[false, true, true], [false, false, true]] : [])] as [boolean, boolean, boolean][]
      const [chartLast, , forwardLast] = ways.at(-1)!, sentences = of.summary.split(/(?<=[.!?])\s+/)
      if (!ways.some(([withChart, named, forward]) => solve(withChart, named, of.summary, forward))) {
        while (sentences.length > 1 && !solve(chartLast, false, sentences.slice(0, -1).join(' '), forwardLast)) sentences.pop()
        // Not even the first one: as many lines of it as there are.
        if (!told) {
          told = headOf(of, across, false)
          say(told, of.summary, across, smallest)
          charted = chartLast
          front = forwardLast
          row = label + 36
          feet = stand + 6
          high = Math.max(80, wordsTop - (shape === 'low' ? 14 : feet + (shape === 'tall' && many ? pairs * row : 0)))
        }
      }
    }
    chart.visible = plinth.visible = plaque.visible = charted

    plinthSize = [wide, plinthTall * per]
    dais.position.set(shape === 'low' ? pose.aside + columnAt * per : paired ? ((clear + beside / 2) * depth) / near : 0, metres(base + plinthTall, depth), pose.away - depth)
    plinth.geometry.dispose()
    stoneHeight = dais.position.y - RING.sand + 0.05
    plinth.geometry = new RoundedBoxGeometry(wide, stoneHeight, DEEP * chartScale, 2, 0.03)
    plinth.geometry.setAttribute('aFoot', foot)
    plaque.scale.set(wide * 0.97, plinthSize[1], 1)
    plaque.position.set(0, -plinthSize[1] / 2, (DEEP * chartScale) / 2 + 0.012)
    /** A figure so many pixels wide and tall, its middle so far from the middle of the picture and its foot over that of the picture. */
    const put = (mesh: THREE.Mesh, parent: THREE.Object3D, at: number, x: number, up: number, w: number, h: number): void => {
      const g = grain(at)
      mesh.scale.set(w * g, h * g, 1)
      mesh.position.set(pose.aside + x * g, metres(up + h / 2, at), pose.away - at)
      mesh.rotation.y = 0
      parent.add(mesh)
    }
    if (shape === 'tall') {
      // The figures come out of the stone, between the words and the chart; or stand before it, where the sand is clear of the buttons.
      const at = front ? Math.max(1.6, Math.min(face - 0.2, (eye - RING.sand - 0.02) / grain(height / 2 - feet))) : face - 0.2
      const spare = charted && told ? Math.max(0, high - told.head - told.lines.length * told.size * LEAD - TAIL) * 0.3 : 0
      figures.forEach(({ mesh }, i) => {
        // The odd one out goes in the middle.
        const side = abreast === 1 || (many % 2 && i === many - 1) ? 0 : i % 2 ? 1 : -1
        put(mesh, slate, at, side * stone * 0.245, feet + spare + row * (pairs - 1 - Math.floor(i / abreast)), cell, row)
      })
      high -= spare
    } else if (shape === 'low') {
      const floor = charted ? base + plinthTall : stand, deck = many > 3 ? 2 : 1, most = height - 68 - floor
      const chartTall = charted ? Math.max(40, Math.min(whole, most - deck * (label + 34) - 8)) : 0
      squash = charted ? chartTall / whole : 1
      const free = most - chartTall, each = Math.min(free / deck, label + (many === 1 ? 74 : 44)), lift = Math.max(0, free - each * deck) * (charted ? 0.4 : 0.5)
      figures.forEach(({ mesh }, i) => {
        const wide = many > 3 ? 2 : Math.max(1, many)
        put(mesh, group, depth, columnAt - column / 2 + (column / wide) * ((i % wide) + 0.5), floor + chartTall + lift + each * (deck - 1 - Math.floor(i / wide)), cell, each)
      })
    } else {
      const at = near, edge = half * at, from = paired ? clear : (wide / 2) * (at / depth) + 28 * grain(at)
      // Two rows of them reach up to the page's arrows.
      const room = paired ? beside : Math.min(360 * grain(at), edge - from - (pairs > 1 ? 116 : 44) * grain(at))
      figures.forEach(({ mesh }, i) => {
        // One alone, with no chart, comes out of its slab.
        if (many === 1 && !charted) { const w = Math.min(330, stone * 0.86); put(mesh, slate, face - 0.2, 0, slabFoot + 14, w, w * 0.53); return }
        const side = i % 2 ? 1 : -1, h = room * 0.53
        mesh.scale.set(room, h, 1)
        mesh.position.set(side * (from + room / 2), RING.sand + 0.05 + h * (0.5 + Math.floor(i / 2) * 1.04), pose.away - at)
        // Turned a little towards whoever looks.
        mesh.rotation.y = -side * 0.12
        group.add(mesh)
      })
    }
    // A wheel stays round.
    chart.scale.set(chartScale * (wheel ? squash : 1), chartScale * squash, chartScale)
    text.scale.set(WORDS, high * grain(face), 1)
    text.position.set(0, crown - (high * grain(face)) / 2, FACE + 0.012)
    if (of) paint(of)
    return pose
  }

  // --- Writing it -----------------------------------------------------------------------------------------------------
  const paintWords = (of: CaseStudy): void => words.paint((_, w, h) => {
    if (!told) return
    // In pixels of the page, so that letters are not stretched.
    const across = WORDS / grain(pose.away - FACE), middle = across / 2, { size } = told
    pen.scale(w / across, h / high)
    pen.fillStyle = '#fff'
    pen.textAlign = 'center'
    pen.textBaseline = 'alphabetic'
    let y = 4
    if (told.name) {
      pen.font = display(told.name)
      pen.fillText(of.name, middle, y + told.name)
      y += told.name + 6
    }
    pen.font = display(told.sector)
    for (const line of told.sectors) { y += told.sector * 1.1; pen.fillText(line, middle, y) }
    y = told.head
    pen.font = running(size)
    let { lines } = told
    const fits = Math.max(1, Math.floor((high - 4 - y) / (size * LEAD)))
    if (lines.length > fits) { lines = lines.slice(0, fits); lines[fits - 1] = `${lines[fits - 1]!.replace(/[\s,.;:]*\S*$/, '')}…` }
    pen.fillStyle = 'rgba(255,255,255,0.86)'
    lines.forEach((line, i) => pen.fillText(line, middle, y + (i * LEAD + 0.95) * size))
    // With no chart under it, what was done for them, on the stone the words leave free: whole lines of it, or nothing.
    if (shape !== 'low' && !paired && chart.visible) return
    const small = shape === 'low' ? smallest : Math.max(16, smallest)
    pen.font = display(small)
    let at = y + lines.length * size * LEAD + small * 1.2
    for (const detail of of.details) {
      const piece = wrap(pen, detail, across * 0.9), deep = (piece.length * 1.25 + 1.2) * small
      if (at + deep > high - 8) break
      pen.fillStyle = 'rgba(255,255,255,0.22)'
      pen.fillRect(across * 0.05, at, across * 0.9, 1)
      pen.fillStyle = '#fff'
      piece.forEach((line, i) => pen.fillText(line, middle, at + (1.5 + i * 1.25) * small))
      at += deep
    }
  })
  const paintCaption = (of: CaseStudy): void => caption.paint((pen, w, h) => {
    if (!of.chart) return
    const across = (plinthSize[0] * 0.97) / grain(pose.away - dais.position.z), k = w / across, high = (plinthSize[1] / grain(pose.away - dais.position.z)) * k
    pen.scale(1, h / high)
    pen.textBaseline = 'alphabetic'
    // Its lines, evenly: the pieces and, under them, what they are.
    const line = high / (rows + 1.35), row = line * 0.98, base = high - line * 0.55, ink = '#fff', soft = 'rgba(255,255,255,0.8)', size = Math.max(16.5, smallest) * k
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
  /** The box of a figure in pixels of the page. */
  const boxOf = ({ mesh }: Figure): [number, number] => { const g = grain(pose.away - mesh.position.z); return [mesh.scale.x / g, mesh.scale.y / g] }
  /** A percentage stands as tall as its figure; words after it, half. */
  const tailFont = (tail: string, size: number): string => display(tail.trim().length > 1 ? Math.max(size * 0.46, smallest) : size)
  const widthOf = (whole: string, tail: string, size: number): [number, number] => {
    pen.font = display(size)
    const body = pen.measureText(whole).width
    pen.font = tailFont(tail, size)
    return [body, pen.measureText(tail).width]
  }
  /** What all the figures of a client share: the size of their digits, and the height of the longest label, so that they stand level. */
  let digits = 40, under = 30
  const cast = (): void => {
    const all = figures.filter(({ metric }) => metric)
    under = Math.max(0, ...all.map((figure) => footing(labelled(figure.metric!.label, boxOf(figure)[0] * 0.99))))
    digits = Math.min(...all.map((figure) => {
      const [wide, h] = boxOf(figure), { count, metric } = figure
      let size = (h - under - 4) * 1.28
      while (size > 12) { const [body, end] = widthOf(count ? atShare(count, 1) : metric!.value, count?.after ?? '', size); if (body + end <= wide * 0.97) break; size *= 0.96 }
      return size
    }))
  }
  const paintFigure = (figure: Figure, share: number): void => {
    const { metric, count, board } = figure
    if (!metric) return
    const now = count ? atShare(count, share) : metric.value
    if (now === figure.drawn) return
    figure.drawn = now
    board.paint((ink, w, tall) => {
      const tail = count?.after ?? '', [wide, h] = boxOf(figure), named = labelled(metric.label, wide * 0.99), base = h - under - 4
      const [body, end] = widthOf(count ? atShare(count, 1) : metric.value, tail, digits), start = (wide - body - end) / 2
      ink.scale(w / wide, tall / h)
      figure.material.uniforms.uFoot!.value = 1 - (base + 4) / h
      ink.fillStyle = '#fff'
      ink.textBaseline = 'alphabetic'
      ink.font = display(digits)
      ink.textAlign = 'right'
      ink.fillText(now, start + body, base)
      ink.textAlign = 'left'
      ink.font = tailFont(tail, digits)
      ink.fillText(tail, start + body, base)
      ink.textAlign = 'center'
      ink.font = display(named.size)
      named.lines.forEach((line, i) => ink.fillText(line, wide / 2, base + (i * 1.12 + 1) * named.size + 6))
    })
  }
  const paint = (of: CaseStudy): void => {
    paintWords(of)
    paintCaption(of)
    cast()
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
    get item(): CaseStudy | null { return one },
    get gone(): boolean { return veil <= 0 },
    /** Another client, whose logo comes this far down its plate: only when the one before has gone. */
    set(of: CaseStudy, down: number): void {
      one = of
      plateFoot = down
      tint = tintOf(of.brandColor)
      chart.geometry.dispose()
      const made = of.chart && hasChart(of) ? sculpt(of.chart) : null
      chart.geometry = made?.geometry ?? new THREE.BufferGeometry()
      marks = made?.marks ?? []
      wheel = made?.wheel ?? false
      chart.visible = plinth.visible = plaque.visible = made !== null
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
      // It is measured, and written, on the next frame.
      pixels = 0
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
      plaque.position.y = -plinthSize[1] / 2 + sinking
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
      ta.set(tint.r, tint.g, tint.b).multiplyScalar(one.chart && shape === 'wide' ? grow * veil * 0.85 : 0)
      for (const [glow, colour, i] of [[b, tb, 0], [c, tc, 1]] as const) {
        const { mesh, metric } = figures[i]!
        world.set(mesh.position.x, 0, mesh.position.z).applyMatrix4(group.matrixWorld)
        glow.set(world.x, world.z, mesh.scale.x * 0.34, 0.06)
        colour.copy(white).multiplyScalar(metric && shape === 'wide' ? 0.42 * veil * shownShare(shown) : 0)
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
