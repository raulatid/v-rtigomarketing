import * as THREE from 'three'
import { handOverPicture, seeded, wipe } from './shape'
import { byTurns, LOADING, type Turns } from './turns'

/**
 * The sheet of surfaces (`textures.py`), in four columns of cells of 512, or of 256 in the one for phones. The first sixteen are a layer each: asphalt, pavement
 * tile, curved roof tile, grass, plaster, snow, brick wall and stone slab, each over its own mean, and then their reliefs, but
 * for the tenth, which is dressed stone. The other eight are grey, and travel four to a layer: [cell, layer, channel].
 */
const COLUMNS = 4
const COLOURS = 16
const LAYERS = 18
const GREYS = [
  [16, 2, 3], // how high each tile stands
  [17, 16, 0], [18, 16, 1], [19, 16, 2], // where snow stays, its lit side, weather on walls; the fourth is what was done to those walls, drawn here
  [23, 0, 3], // wear on roads
  [20, 17, 0], [21, 17, 1], [22, 17, 2], // what flat roofs are laid with: painted tile, bitumen, gravel; the fourth is trodden snow, drawn here
] as const

/**
 * Ten metres of trodden snow, half of grey where nobody has been: people who crossed it, each at their own pace, a dog that
 * did not go straight, and a bicycle. The rim of every print is what the boot pushed up.
 */
function* paintTracks(side: number): Turns<Uint8ClampedArray> {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = side
  const g = canvas.getContext('2d', { willReadFrequently: true })!, random = seeded(41), metre = side / 10.24
  g.fillStyle = 'rgb(128 128 128)'
  g.fillRect(0, 0, side, side)
  /** Drawn on the nine sheets round about, for those that go over an edge. */
  const print = (x: number, y: number, heading: number, shapes: readonly (readonly [along: number, aside: number, long: number, wide: number])[], deep: number): void => {
    for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) {
      const px = ((x / 10.24) % 1 + 1) % 1 + i, py = ((y / 10.24) % 1 + 1) % 1 + j
      if (Math.abs(px - 0.5) > 0.56 || Math.abs(py - 0.5) > 0.56) continue
      g.save()
      g.translate(px * side, py * side)
      g.rotate(heading)
      g.scale(metre, metre)
      for (const [tone, more] of [[176, 0.045], [128 - deep, 0]] as const) for (const [along, aside, long, wide] of shapes) {
        g.fillStyle = `rgb(${tone} ${tone} ${tone})`
        g.beginPath()
        g.ellipse(along, aside, long / 2 + more, wide / 2 + more, 0, 0, 7)
        g.fill()
      }
      g.restore()
    }
  }
  const walk = (x: number, y: number, heading: number, steps: number, pace: number, straddle: number, turn: number, shapes: Parameters<typeof print>[3], deep: number): void => {
    for (let i = 0; i < steps; i += 1) {
      const foot = i % 2 ? 1 : -1
      print(x - Math.sin(heading) * straddle * foot, y + Math.cos(heading) * straddle * foot, heading + foot * 0.1, shapes, deep * (0.75 + random() * 0.25))
      x += Math.cos(heading) * pace
      y += Math.sin(heading) * pace
      heading += (random() - 0.5) * turn
    }
  }
  const boot = [[0.05, 0, 0.17, 0.105], [-0.1, 0, 0.09, 0.075]] as const, paw = [[0, 0, 0.055, 0.05]] as const
  for (let i = 0; i < 9; i += 1) { walk(random() * 10, random() * 10, random() * 6.283, 14 + random() * 16, 0.62 + random() * 0.16, 0.1, 0.16, boot, 88); yield }
  walk(2, 7, 0.4, 60, 0.21, 0.06, 0.5, paw, 60)
  // The bicycle: the front wheel wanders over the track of the back one.
  for (const lean of [0, 0.05]) for (let i = 0; i < 260; i += 1) { print(i * 0.06, 3 + Math.sin(i * 0.0368) * 0.8 + lean * Math.sin(i * 0.11), 0.05, [[0, 0, 0.09, 0.035]], 46); if (i % 32 === 0) yield }
  const { data } = g.getImageData(0, 0, side, side)
  wipe(canvas)
  return data
}

/**
 * Fourteen metres of a wall's history, half of grey where nothing happened: coats of paint that do not match, patches of new
 * render, places where it fell, and what ran down from sills and gutters. Its shapes are from half a metre to six, so they
 * are still there when the grain of the wall is lost.
 */
function* paintHistory(side: number): Turns<Uint8ClampedArray> {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = side
  const g = canvas.getContext('2d', { willReadFrequently: true })!, random = seeded(67), metre = side / 14
  const between = (a: number, b: number): number => a + (b - a) * random()
  g.fillStyle = 'rgb(128 128 128)'
  g.fillRect(0, 0, side, side)
  /** Drawn again over the edges it crosses. */
  const lay = (x: number, y: number, reach: number, draw: () => void): void => {
    for (const i of [-14, 0, 14]) for (const j of [-14, 0, 14]) {
      if (x + i + reach < 0 || x + i - reach > 14 || y + j + reach < 0 || y + j - reach > 14) continue
      g.save()
      g.scale(metre, metre)
      g.translate(x + i, y + j)
      draw()
      g.restore()
    }
  }
  /** An outline that no hand drew: `rough` is how far it strays. */
  const blot = (w: number, h: number, rough: number, n: number, square: number): Path2D => {
    const path = new Path2D()
    let stray = 0
    for (let k = 0; k < n; k += 1) {
      const a = (k / n) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a)
      stray = stray * 0.55 + (random() - 0.5) * rough
      const q = 1 + stray
      path.lineTo(Math.sign(c) * Math.abs(c) ** square * w * q, Math.sign(s) * Math.abs(s) ** square * h * q)
    }
    path.closePath()
    return path
  }
  // Coats: whole stretches a shade lighter or darker, as far as the scaffold went that time.
  for (let i = 0; i < 26; i += 1) {
    const w = between(0.8, 3.2), h = between(0.5, 2.2), path = blot(w, h, 0.05, 40, 0.28), tone = random() < 0.5 ? 0 : 255, much = between(0.08, 0.2)
    lay(random() * 14, random() * 14, 4, () => { g.fillStyle = `rgb(${tone} ${tone} ${tone} / ${much})`; g.fill(path) })
    yield
  }
  // Runs, from a point down.
  for (let i = 0; i < 90; i += 1) {
    const long = between(0.7, 5), wide = between(0.05, 0.3), much = between(0.12, 0.42), lean = between(-0.03, 0.03)
    lay(random() * 14, random() * 14, 5.2, () => {
      const down = g.createLinearGradient(0, 0, 0, long)
      down.addColorStop(0, `rgb(20 20 20 / ${much})`)
      down.addColorStop(0.3, `rgb(20 20 20 / ${much * 0.62})`)
      down.addColorStop(1, 'rgb(20 20 20 / 0)')
      g.fillStyle = down
      for (const k of [1, 0.55]) { g.beginPath(); g.moveTo(-wide * k * 0.35, 0); g.lineTo(wide * k * 0.35, 0); g.lineTo(wide * k + lean * long, long); g.lineTo(-wide * k + lean * long, long); g.fill() }
    })
    yield
  }
  // Mended: new render, squared off with the float.
  for (let i = 0; i < 9; i += 1) {
    const w = between(0.22, 1), h = between(0.18, 0.7), path = blot(w, h, 0.09, 30, 0.45), tone = between(196, 226)
    lay(random() * 14, random() * 14, 1.4, () => { g.fillStyle = `rgb(${tone} ${tone} ${tone})`; g.fill(path) })
    yield
  }
  // Fallen: in clusters, a large one and its crumbs.
  for (let i = 0; i < 11; i += 1) {
    const x = random() * 14, y = random() * 14, size = between(0.16, 0.95)
    for (let k = 0; k < 7; k += 1) {
      const small = k ? size * between(0.08, 0.34) : size, path = blot(small * between(0.8, 1.5), small, 0.62, 46, 0.9), tone = between(14, 34)
      lay(x + (k ? between(-1.5, 1.5) * size : 0), y + (k ? between(-1.3, 1.3) * size : 0), 2.2, () => { g.fillStyle = `rgb(${tone} ${tone} ${tone})`; g.fill(path) })
    }
    yield
  }
  const { data } = g.getImageData(0, 0, side, side)
  wipe(canvas)
  return data
}

/** `rest`: what the page has to do meanwhile. All of it at once is a tenth of a second on a computer, and several times that on a telephone. */
export async function loadSurfaces(url: string, rest: () => Promise<void>): Promise<THREE.DataArrayTexture> {
  return byTurns(layers(await loadImage(url)), rest, LOADING)
}
function* layers(image: HTMLImageElement): Turns<THREE.DataArrayTexture> {
  // A telephone's sheet has cells half as wide: it has a third of the pixels to spend them on.
  const side = image.naturalWidth / COLUMNS, bytes = side * side * 4
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = side
  const context = canvas.getContext('2d', { willReadFrequently: true })!
  const cell = (i: number): Uint8ClampedArray => {
    context.drawImage(image, (i % COLUMNS) * side, Math.floor(i / COLUMNS) * side, side, side, 0, 0, side, side)
    return context.getImageData(0, 0, side, side).data
  }
  const data = new Uint8Array(bytes * LAYERS).fill(255)
  for (let i = 0; i < COLOURS; i += 1) { data.set(cell(i), i * bytes); yield }
  for (const [from, layer, channel] of GREYS) {
    const grey = cell(from)
    for (let k = 0, o = layer * bytes + channel; k < bytes; k += 4) data[o + k] = grey[k]!
    yield
  }
  for (const [drawn, layer] of [[yield* paintTracks(side), 17], [yield* paintHistory(side), 16]] as const) { for (let k = 0, o = layer * bytes + 3; k < bytes; k += 4) data[o + k] = drawn[k]!; yield }
  wipe(canvas)
  const texture = new THREE.DataArrayTexture(data, side, side, LAYERS)
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping
  texture.minFilter = THREE.LinearMipmapLinearFilter
  texture.magFilter = THREE.LinearFilter
  texture.generateMipmaps = true
  texture.anisotropy = 4
  texture.needsUpdate = true
  return texture
}

export async function loadImage(url: string): Promise<HTMLImageElement> {
  const image = new Image()
  image.src = url
  await image.decode()
  return image
}

/** Shop signs, white on black. The trades are real; the shops are nobody's. */
/** The shader knows some by their number: 6, 18, 23, 24 and 26 sell clothes; 2, 5, 11, 13, 16, 19 and 25 are for sitting down. */
const SIGNS = [
  'PASTELERÍA', 'FARMACIA', 'BAR LA TAPA', 'LIBRERÍA', 'PANADERÍA', 'CAFÉ', 'MODA', 'ZAPATERÍA',
  'MARINERAS', 'FLORES', 'ÓPTICA', 'HELADERÍA', 'JOYERÍA', 'CHURRERÍA', 'PAPELERÍA', 'PELUQUERÍA',
  'TASCA', 'JUGUETES', 'BOUTIQUE', 'PAPARAJOTES', 'VINOS', 'FRUTERÍA', 'REGALOS', 'SASTRERÍA',
  'MERCERÍA', 'RESTAURANTE', 'MODA INFANTIL', 'BELENES', 'TURRONES', 'PASTEL DE CARNE', 'BICICLETAS', 'CONFITERÍA',
]

export function paintSigns(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 2048
  canvas.height = 1024
  const context = canvas.getContext('2d')!
  context.fillStyle = '#000'
  context.fillRect(0, 0, 2048, 1024)
  context.fillStyle = '#fff'
  context.textAlign = 'center'
  context.textBaseline = 'middle'
  const faces = ['600 72px Georgia, serif', '700 66px Futura, "Century Gothic", sans-serif', 'italic 600 74px Georgia, serif', '800 64px "Avenir Next", Arial, sans-serif']
  SIGNS.forEach((sign, i) => {
    context.font = faces[(i * 7) % faces.length]!
    context.fillText(sign, (i % 4) * 512 + 256, Math.floor(i / 4) * 128 + 66, 470)
  })
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.NoColorSpace
  texture.anisotropy = 4
  return handOverPicture(texture)
}

/** Value noise in green and three octaves of it in red, over 32 cells that meet at the edges. */
export function* paintNoise(): Turns<THREE.DataTexture> {
  const size = 512, random = seeded(77), data = new Uint8Array(size * size * 4)
  const octave = (cells: number): ((x: number, y: number) => number) => {
    const grid = Float32Array.from({ length: cells * cells }, random)
    return (x, y) => {
      const u = (x / size) * cells, v = (y / size) * cells, i = Math.floor(u), j = Math.floor(v)
      const fx = u - i, fy = v - j, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy)
      const i1 = (i + 1) % cells, j1 = ((j + 1) % cells) * cells, j0 = j * cells
      const a = grid[j0 + i]! + (grid[j0 + i1]! - grid[j0 + i]!) * sx, b = grid[j1 + i]! + (grid[j1 + i1]! - grid[j1 + i]!) * sx
      return a + (b - a) * sy
    }
  }
  const one = octave(32), two = octave(64), three = octave(128)
  for (let y = 0, o = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1, o += 4) {
      const base = one(x, y)
      data[o] = (base * 0.5 + two(x, y) * 0.28 + three(x, y) * 0.22) * 255
      data[o + 1] = base * 255
      data[o + 3] = 255
    }
    if (y % 16 === 15) yield
  }
  const texture = new THREE.DataTexture(data, size, size)
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping
  texture.magFilter = THREE.LinearFilter
  texture.minFilter = THREE.LinearMipmapLinearFilter
  texture.generateMipmaps = true
  texture.needsUpdate = true
  return texture
}
