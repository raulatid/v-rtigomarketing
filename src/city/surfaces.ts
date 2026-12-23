import * as THREE from 'three'
import { seeded } from './shape'

/**
 * The sheet of surfaces (`textures.py`), cells of 512 in four columns. The first sixteen are a layer each: asphalt, pavement
 * tile, curved roof tile, grass, plaster, snow, brick wall and stone slab, each over its own mean, and then their reliefs, but
 * for the tenth, which is dressed stone. The other eight are grey, and travel four to a layer: [cell, layer, channel].
 */
const CELL = 512
const COLUMNS = 4
const COLOURS = 16
const LAYERS = 18
const GREYS = [
  [16, 2, 3], // how high each tile stands
  [17, 16, 0], [18, 16, 1], [19, 16, 2], [23, 16, 3], // where snow stays, its lit side, weather on walls, wear on roads
  [20, 17, 0], [21, 17, 1], [22, 17, 2], // what flat roofs are laid with: painted tile, bitumen, gravel; the fourth is trodden snow, drawn here
] as const

/**
 * Ten metres of trodden snow, half of grey where nobody has been: people who crossed it, each at their own pace, a dog that
 * did not go straight, and a bicycle. The rim of every print is what the boot pushed up.
 */
function paintTracks(side: number): Uint8ClampedArray {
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
  for (let i = 0; i < 9; i += 1) walk(random() * 10, random() * 10, random() * 6.283, 14 + random() * 16, 0.62 + random() * 0.16, 0.1, 0.16, boot, 88)
  walk(2, 7, 0.4, 60, 0.21, 0.06, 0.5, paw, 60)
  // The bicycle: the front wheel wanders over the track of the back one.
  for (const lean of [0, 0.05]) for (let i = 0; i < 260; i += 1) print(i * 0.06, 3 + Math.sin(i * 0.0368) * 0.8 + lean * Math.sin(i * 0.11), 0.05, [[0, 0, 0.09, 0.035]], 46)
  return g.getImageData(0, 0, side, side).data
}

export async function loadSurfaces(url: string): Promise<THREE.DataArrayTexture> {
  const image = await loadImage(url)
  // A telephone has a third of the pixels to spend them on.
  const side = Math.min(screen.width, screen.height) < 700 ? CELL / 2 : CELL, bytes = side * side * 4
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = side
  const context = canvas.getContext('2d', { willReadFrequently: true })!
  const cell = (i: number): Uint8ClampedArray => {
    context.drawImage(image, (i % COLUMNS) * CELL, Math.floor(i / COLUMNS) * CELL, CELL, CELL, 0, 0, side, side)
    return context.getImageData(0, 0, side, side).data
  }
  const data = new Uint8Array(bytes * LAYERS).fill(255)
  for (let i = 0; i < COLOURS; i += 1) data.set(cell(i), i * bytes)
  for (const [from, layer, channel] of GREYS) {
    const grey = cell(from)
    for (let k = 0, o = layer * bytes + channel; k < bytes; k += 4) data[o + k] = grey[k]!
  }
  const trodden = paintTracks(side)
  for (let k = 0, o = (LAYERS - 1) * bytes + 3; k < bytes; k += 4) data[o + k] = trodden[k]!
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
  return texture
}

/** Value noise in green and three octaves of it in red, over 32 cells that meet at the edges. */
export function paintNoise(): THREE.DataTexture {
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
  for (let y = 0, o = 0; y < size; y += 1) for (let x = 0; x < size; x += 1, o += 4) {
    const base = one(x, y)
    data[o] = (base * 0.5 + two(x, y) * 0.28 + three(x, y) * 0.22) * 255
    data[o + 1] = base * 255
    data[o + 3] = 255
  }
  const texture = new THREE.DataTexture(data, size, size)
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping
  texture.magFilter = THREE.LinearFilter
  texture.minFilter = THREE.LinearMipmapLinearFilter
  texture.generateMipmaps = true
  texture.needsUpdate = true
  return texture
}
