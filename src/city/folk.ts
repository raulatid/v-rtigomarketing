import * as THREE from 'three'
import { handOverPicture } from './shape'

/**
 * Who is at home. A sheet of four by three figures, a hundred dots to the metre, that WALL_FRAGMENT stands behind some of
 * the lit windows (`evening` in glsl.ts puts them in their scene and moves them). Colours are what each thing gives back
 * of the light, not what a screen shows; what is as bright as a lamp shines by itself.
 */
const CELL = 256
const COLUMNS = 4
const ROWS = 3

type Point = readonly [number, number]
type Hair = 'short' | 'long' | 'bun' | 'bald' | 'curls'
interface Head { skin: string; hair: string; cut: Hair; size?: number; /** -1 and 1 look to a side, 0 out of the window, 2 away from it. */ turn?: -1 | 0 | 1 | 2 }

/** Metres, y up, the origin between the feet. */
class Pen {
  constructor(private readonly on: CanvasRenderingContext2D) {}
  /** A cut of cloth: its corners rounded by some centimetres. */
  shape(colour: string, ...points: Point[]): void {
    this.on.fillStyle = colour
    this.on.beginPath()
    const last = points.at(-1)!
    this.on.moveTo((last[0] + points[0]![0]) / 2, (last[1] + points[0]![1]) / 2)
    points.forEach(([x, y], i) => {
      const [nx, ny] = points[(i + 1) % points.length]!
      this.on.arcTo(x, y, nx, ny, 0.045)
    })
    this.on.closePath()
    this.on.fill()
  }
  limb(colour: string, width: number, ...points: Point[]): void {
    this.on.strokeStyle = colour
    this.on.lineWidth = width
    this.on.lineCap = this.on.lineJoin = 'round'
    this.on.beginPath()
    points.forEach(([x, y], i) => (i ? this.on.lineTo(x, y) : this.on.moveTo(x, y)))
    this.on.stroke()
  }
  dot(colour: string, x: number, y: number, width: number, height = width): void {
    this.on.fillStyle = colour
    this.on.beginPath()
    this.on.ellipse(x, y, width, height, 0, 0, Math.PI * 2)
    this.on.fill()
  }
  box(colour: string, x: number, y: number, width: number, height: number): void {
    this.on.fillStyle = colour
    this.on.fillRect(x, y, width, height)
  }
  head(x: number, y: number, { skin, hair, cut, size = 1, turn = 0 }: Head): void {
    const r = 0.088 * size, tall = 0.118 * size
    if (cut === 'long') this.shape(hair, [x - r * 1.25, y + tall], [x + r * 1.25, y + tall], [x + r * 1.55, y - tall * 1.9], [x - r * 1.55, y - tall * 1.9])
    this.limb(skin, r * 1.05, [x, y - tall * 1.4], [x, y])
    if (cut === 'curls') for (let i = 0; i < 9; i += 1) this.dot(hair, x + Math.cos(i * 0.42 - 0.1) * r * 1.15, y + tall * 0.15 + Math.sin(i * 0.42 - 0.1) * tall * 1.05, r * 0.48)
    if (cut === 'bun') this.dot(hair, x - (turn === 2 ? 0 : turn) * r * 1.2, y + tall * 0.8, r * 0.55)
    if (turn === 2) {
      this.dot(cut === 'bald' ? skin : hair, x, y, r * 1.05, tall * 1.03)
      return
    }
    this.dot(skin, x, y, r, tall)
    if (turn) this.dot(skin, x + turn * r * 0.98, y - tall * 0.12, r * 0.2, r * 0.26)
    if (cut !== 'bald') {
      this.on.save()
      this.on.beginPath()
      this.on.ellipse(x, y, r * 1.08, tall * 1.06, 0, 0, Math.PI * 2)
      this.on.clip()
      this.shape(hair, [x - r * 1.6 - turn * r * 0.6, y + tall * 0.42], [x + turn * r * 0.7, y + tall * 0.62], [x + r * 1.6 - turn * r * 0.6, y + tall * 0.42], [x + r * 1.6, y + tall * 2], [x - r * 1.6, y + tall * 2])
      if (turn) this.shape(hair, [x - turn * r * 0.35, y + tall], [x - turn * r * 0.25, y - tall * 0.35], [x - turn * r * 2, y - tall * 0.6], [x - turn * r * 2, y + tall])
      this.on.restore()
    }
    const eye = turn * r * 0.45
    for (const side of turn ? [0.35 * turn] : [-0.4, 0.4]) this.dot('#0c0807', x + eye + side * r, y + tall * 0.04, r * 0.11, r * 0.14)
    this.limb('#4a1c16', r * 0.11, [x + eye * 1.2 - r * 0.22, y - tall * 0.46], [x + eye * 1.2, y - tall * 0.52], [x + eye * 1.2 + r * 0.22, y - tall * 0.46])
  }
}

const OLIVE = '#8a5638', PALE = '#a87056', TAN = '#6e4029'
const BLACK_HAIR = '#0b0807', BROWN_HAIR = '#23120a', FAIR_HAIR = '#6a4420', GREY_HAIR = '#77726c'

const FIGURES: ((pen: Pen) => void)[] = [
  // Elbows on the sill, looking at the snow.
  (p) => {
    p.shape('#7a1512', [-0.25, 0.6], [0.25, 0.6], [0.27, 1.36], [0.1, 1.46], [-0.1, 1.46], [-0.27, 1.36])
    p.limb('#8d1c17', 0.1, [-0.24, 1.34], [-0.36, 1.06], [-0.08, 0.99])
    p.limb('#8d1c17', 0.1, [0.24, 1.34], [0.36, 1.06], [0.08, 1.0])
    p.dot(OLIVE, -0.05, 1.0, 0.045, 0.035); p.dot(OLIVE, 0.05, 1.01, 0.045, 0.035)
    p.limb('#b9b0a0', 0.03, [-0.08, 1.45], [0, 1.41], [0.08, 1.45])
    p.head(0, 1.6, { skin: OLIVE, hair: BROWN_HAIR, cut: 'long' })
  },
  // A child, both palms on the glass.
  (p) => {
    p.shape('#22456b', [-0.15, 0.2], [0.15, 0.2], [0.17, 0.84], [0.07, 0.92], [-0.07, 0.92], [-0.17, 0.84])
    p.limb('#2a5684', 0.075, [-0.14, 0.82], [-0.25, 0.8], [-0.24, 0.98])
    p.limb('#2a5684', 0.075, [0.14, 0.82], [0.26, 0.82], [0.25, 1.02])
    for (const [x, y] of [[-0.24, 1.03], [0.25, 1.07]] as const) {
      p.dot(PALE, x, y, 0.034, 0.036)
      for (let i = -1.5; i < 2; i += 1) p.limb(PALE, 0.014, [x + i * 0.015, y + 0.02], [x + i * 0.024, y + 0.066])
    }
    for (let i = 0; i < 3; i += 1) p.box('#b8b0a2', -0.155, 0.42 + i * 0.13, 0.31, 0.028)
    p.head(0, 1.05, { skin: PALE, hair: FAIR_HAIR, cut: 'curls', size: 0.98 })
  },
  // The far side of the table: grandfather, mother and a boy, under the lamp.
  (p) => {
    p.limb('#1a1612', 0.012, [0, 2.5], [0, 1.94])
    p.shape('#fff0c8', [-0.22, 1.74], [0.22, 1.74], [0.1, 1.98], [-0.1, 1.98])
    p.shape('#3b4a2c', [-0.92, 0.4], [-0.42, 0.4], [-0.42, 1.06], [-0.6, 1.16], [-0.76, 1.16], [-0.92, 1.06])
    p.limb('#44552f', 0.085, [-0.46, 1.04], [-0.38, 0.8], [-0.2, 0.86])
    p.head(-0.67, 1.31, { skin: OLIVE, hair: GREY_HAIR, cut: 'short', turn: 1 })
    p.shape('#6e1230', [-0.22, 0.4], [0.24, 0.4], [0.25, 1.06], [0.09, 1.15], [-0.07, 1.15], [-0.23, 1.06])
    p.limb('#7d1839', 0.08, [0.22, 1.04], [0.33, 0.86], [0.42, 0.95])
    p.head(0.01, 1.3, { skin: PALE, hair: BLACK_HAIR, cut: 'long' })
    p.shape('#a87812', [0.52, 0.4], [0.86, 0.4], [0.87, 0.9], [0.75, 0.98], [0.64, 0.98], [0.51, 0.9])
    p.limb('#b98a1c', 0.07, [0.54, 0.88], [0.44, 0.78], [0.34, 0.86])
    p.head(0.69, 1.11, { skin: OLIVE, hair: BROWN_HAIR, cut: 'short', size: 0.94, turn: -1 })
  },
  // The table, laid, and whoever sits with his back to the street.
  (p) => {
    p.shape('#a8a096', [-1.12, 0.74], [1.12, 0.74], [1.16, 0.3], [-1.16, 0.3])
    p.box('#c0b8ac', -1.08, 0.7, 2.16, 0.055)
    for (const x of [-0.7, 0, 0.68]) { p.dot('#cfc8bc', x, 0.775, 0.13, 0.022); p.dot('#7a3a18', x, 0.79, 0.07, 0.022) }
    p.box('#1c3a1e', 0.3, 0.76, 0.07, 0.2); p.box('#1c3a1e', 0.322, 0.94, 0.026, 0.1)
    for (const x of [-0.42, 0.18, 0.46]) p.box('#8c1a22', x, 0.78, 0.045, 0.08)
    p.dot('#b07a2a', -0.28, 0.81, 0.1, 0.05)
    p.box('#2a160c', -0.68, 0.2, 0.44, 0.72)
    p.shape('#2e3a4e', [-0.7, 0.3], [-0.22, 0.3], [-0.2, 1.02], [-0.36, 1.12], [-0.54, 1.12], [-0.72, 1.02])
    p.head(-0.45, 1.27, { skin: TAN, hair: BLACK_HAIR, cut: 'short', turn: 2 })
  },
  // The tree, with its lights.
  (p) => {
    p.box('#2c170c', -0.045, 0.1, 0.09, 0.3)
    p.shape('#5a1410', [-0.17, 0.02], [0.17, 0.02], [0.2, 0.24], [-0.2, 0.24])
    for (let tier = 0; tier < 6; tier += 1) {
      const y = 0.3 + tier * 0.27, half = 0.56 - tier * 0.085
      p.shape(tier % 2 ? '#12331a' : '#0e2a16', [-half * 1.1, y], [0, y - 0.07], [half * 1.1, y], [half * 0.22, y + 0.42], [-half * 0.22, y + 0.42])
    }
    for (let i = 0; i < 46; i += 1) {
      const up = (i * 0.618) % 1, x = (((i * 0.7549) % 1) * 2 - 1) * (1 - up) * 0.46, y = 0.34 + up * 1.5
      if (i % 3) p.dot(i % 2 ? '#fff0b0' : '#ffd070', x, y, 0.016)
      else p.dot(i % 2 ? '#8c0f14' : '#a87a18', x, y, 0.034)
    }
    for (let i = 0; i < 5; i += 1) p.limb('#fff2b8', 0.034, [0, 2.03], [Math.sin(i * 1.257) * 0.095, 2.03 + Math.cos(i * 1.257) * 0.095])
  },
  // Whoever hangs the last bauble on it.
  (p) => {
    p.limb('#16202e', 0.13, [-0.09, 0.84], [-0.1, 0.44], [-0.11, 0.06])
    p.limb('#16202e', 0.13, [0.07, 0.84], [0.1, 0.44], [0.09, 0.06])
    p.shape('#a5a093', [-0.2, 0.8], [0.18, 0.8], [0.21, 1.36], [0.08, 1.46], [-0.08, 1.46], [-0.21, 1.36])
    p.limb('#b0ab9e', 0.09, [0.17, 1.34], [0.4, 1.5], [0.6, 1.68])
    p.limb('#8f8a7e', 0.09, [-0.17, 1.34], [-0.26, 1.06], [-0.1, 0.94])
    p.dot(PALE, 0.63, 1.71, 0.036)
    p.dot('#a8141a', 0.67, 1.65, 0.042)
    p.head(0.02, 1.6, { skin: PALE, hair: FAIR_HAIR, cut: 'bun', turn: 1 })
  },
  // Two dancing.
  (p) => {
    p.limb('#14161c', 0.13, [-0.2, 0.86], [-0.24, 0.44], [-0.2, 0.06])
    p.limb('#14161c', 0.13, [-0.12, 0.86], [-0.08, 0.44], [-0.04, 0.06])
    p.shape('#8a0f1a', [0.02, 0.98], [0.26, 0.98], [0.42, 0.42], [-0.02, 0.4])
    p.limb(PALE, 0.07, [0.12, 0.42], [0.14, 0.08]); p.limb(PALE, 0.07, [0.24, 0.44], [0.28, 0.1])
    p.shape('#c2bcb0', [-0.32, 0.84], [-0.02, 0.84], [0.0, 1.38], [-0.1, 1.48], [-0.24, 1.48], [-0.34, 1.38])
    p.shape('#9c1420', [0.03, 0.92], [0.25, 0.92], [0.28, 1.3], [0.18, 1.4], [0.08, 1.4], [0.01, 1.3])
    p.limb(PALE, 0.06, [0.22, 1.32], [0.06, 1.42], [-0.16, 1.42])
    p.limb('#b0aa9e', 0.08, [-0.1, 1.36], [0.06, 1.14], [0.24, 1.1])
    p.limb('#c8c2b6', 0.08, [-0.3, 1.36], [-0.5, 1.3], [-0.56, 1.5]); p.limb(PALE, 0.055, [0.04, 1.32], [-0.34, 1.42], [-0.55, 1.53])
    p.head(-0.17, 1.64, { skin: OLIVE, hair: BLACK_HAIR, cut: 'short', turn: 1 })
    p.head(0.13, 1.55, { skin: PALE, hair: BROWN_HAIR, cut: 'bun', turn: -1 })
  },
  // A father who has got the baby to stop crying, and dares not sit down.
  (p) => {
    p.limb('#26282e', 0.14, [-0.09, 0.84], [-0.1, 0.06]); p.limb('#26282e', 0.14, [0.09, 0.84], [0.1, 0.06])
    p.shape('#33506a', [-0.23, 0.8], [0.23, 0.8], [0.26, 1.4], [0.1, 1.5], [-0.1, 1.5], [-0.26, 1.4])
    p.shape('#d6cfc0', [-0.02, 1.02], [0.22, 1.06], [0.26, 1.42], [0.12, 1.5], [0.0, 1.36])
    p.dot(PALE, 0.15, 1.5, 0.068, 0.072); p.dot(FAIR_HAIR, 0.16, 1.53, 0.062, 0.046)
    p.limb('#3d5f7d', 0.095, [-0.23, 1.38], [-0.27, 1.1], [0.1, 1.06]); p.limb('#3d5f7d', 0.095, [0.24, 1.38], [0.34, 1.16], [0.14, 1.26])
    p.dot(OLIVE, 0.12, 1.07, 0.045, 0.036); p.dot(OLIVE, 0.12, 1.28, 0.045, 0.036)
    p.head(-0.03, 1.66, { skin: OLIVE, hair: BLACK_HAIR, cut: 'short', turn: 1 })
    p.shape('#120c08', [-0.09, 1.6], [0.09, 1.6], [0.07, 1.53], [-0.07, 1.53])
  },
  // On the telephone.
  (p) => {
    p.limb('#1c2028', 0.12, [-0.03, 0.86], [-0.15, 0.46], [-0.24, 0.07]); p.limb('#1c2028', 0.12, [0.03, 0.86], [0.14, 0.46], [0.17, 0.06])
    p.shape('#46662e', [-0.17, 0.82], [0.17, 0.82], [0.2, 1.36], [0.08, 1.46], [-0.08, 1.46], [-0.19, 1.36])
    p.limb('#547a38', 0.085, [0.02, 1.36], [0.24, 1.2], [0.13, 1.52])
    p.limb('#3a5626', 0.085, [-0.12, 1.36], [-0.2, 1.08], [-0.06, 0.9])
    p.head(0, 1.61, { skin: PALE, hair: BROWN_HAIR, cut: 'long', turn: 1 })
    p.dot(PALE, 0.11, 1.56, 0.035); p.box('#06080c', 0.085, 1.55, 0.026, 0.12)
  },
  // The cat, on the sill.
  (p) => {
    p.shape('#1a1410', [-0.13, 0], [0.11, 0], [0.1, 0.2], [0.03, 0.3], [-0.06, 0.28], [-0.14, 0.14])
    p.limb('#1a1410', 0.034, [-0.1, 0.03], [-0.24, 0.03], [-0.3, 0.1], [-0.27, 0.16])
    p.dot('#1e1712', 0.03, 0.34, 0.066, 0.06)
    p.shape('#1e1712', [-0.035, 0.36], [0.005, 0.4], [-0.035, 0.47]); p.shape('#1e1712', [0.095, 0.36], [0.055, 0.4], [0.095, 0.47])
    p.dot('#8a8a30', 0.005, 0.35, 0.011); p.dot('#8a8a30', 0.057, 0.35, 0.011)
  },
  // Grandmother in her armchair, knitting by the lamp.
  (p) => {
    p.limb('#1c140c', 0.022, [0.62, 0.02], [0.62, 1.44])
    p.shape('#ffe6b0', [0.44, 1.4], [0.8, 1.4], [0.71, 1.66], [0.53, 1.66])
    p.shape('#3c2616', [-0.44, 0.08], [0.44, 0.08], [0.46, 0.66], [0.36, 1.18], [-0.36, 1.18], [-0.46, 0.66])
    p.shape('#4a3020', [-0.52, 0.08], [-0.3, 0.08], [-0.3, 0.7], [-0.52, 0.7]); p.shape('#4a3020', [0.3, 0.08], [0.52, 0.08], [0.52, 0.7], [0.3, 0.7])
    p.shape('#4a3a5c', [-0.24, 0.4], [0.24, 0.4], [0.23, 0.96], [0.09, 1.05], [-0.09, 1.05], [-0.23, 0.96])
    p.shape('#2a2230', [-0.27, 0.14], [0.27, 0.14], [0.25, 0.54], [-0.25, 0.54])
    p.limb('#57456b', 0.085, [-0.21, 0.92], [-0.27, 0.66], [-0.06, 0.64]); p.limb('#57456b', 0.085, [0.21, 0.92], [0.27, 0.66], [0.06, 0.64])
    p.shape('#a01c20', [-0.1, 0.38], [0.1, 0.38], [0.09, 0.66], [-0.09, 0.66])
    p.limb('#c8c8c8', 0.01, [-0.15, 0.58], [0.06, 0.72]); p.limb('#c8c8c8', 0.01, [0.15, 0.58], [-0.06, 0.72])
    p.head(0, 1.18, { skin: PALE, hair: GREY_HAIR, cut: 'bun' })
  },
]

export function paintFolk(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = CELL * COLUMNS
  canvas.height = CELL * ROWS
  const context = canvas.getContext('2d')!
  const pen = new Pen(context)
  FIGURES.forEach((draw, i) => {
    const left = (i % COLUMNS) * CELL, top = (ROWS - 1 - Math.floor(i / COLUMNS)) * CELL
    context.save()
    context.beginPath()
    context.rect(left, top, CELL, CELL)
    context.clip()
    context.setTransform(100, 0, 0, -100, left + CELL / 2, top + CELL)
    draw(pen)
    // The lamp hangs over them: heads and shoulders take its light, the rest falls away.
    context.globalCompositeOperation = 'source-atop'
    const fall = context.createLinearGradient(0, 1.7, 0, 0)
    fall.addColorStop(0, 'rgba(0,0,0,0)')
    fall.addColorStop(1, 'rgba(0,0,0,0.6)')
    context.fillStyle = fall
    context.fillRect(-1.28, 0, 2.56, 1.7)
    context.restore()
  })
  const texture = new THREE.CanvasTexture(canvas)
  texture.premultiplyAlpha = true
  texture.minFilter = THREE.LinearMipmapLinearFilter
  texture.generateMipmaps = true
  return handOverPicture(texture)
}
