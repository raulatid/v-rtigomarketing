/**
 * The young man of the lit window, as he is painted: some twenty-five, a thin moustache, a tuft on the chin and a hooded top, seated side on to
 * the street in a chair for playing, with the pad in his hands, earphones round his neck and a cigarette in his mouth.
 * Nobody in particular. Colours are what each thing gives back of the light; the light itself is the shader's (`player.ts`).
 */
type Point = readonly [x: number, y: number]
type Pen = CanvasRenderingContext2D

/** Metres of him that fit on his plate, from the wall behind the chair to the television and from the floor up. */
export const WIDE = 1.3, HIGH = 1.4
/** What is alight by itself, on that plate: the end of the cigarette and the lamp of the pad. */
export const EMBER: Point = [0.79, 1.187], PAD: Point = [0.905, 0.852]

const SKIN = '#b98062', DARK_SKIN = '#8f5c44', HAIR = '#1d130d', BEARD = 'rgba(34,20,13,.88)', TOP = '#5b6670', TOP_DARK = '#434c55', TROUSERS = '#23272f'
const CHAIR = '#17181b', TRIM = '#7d2b26'

/** On a plate that starts at x, y of the sheet. The sheet is black: here it is taken away, for the room to show round him. */
export function paintPlayer(pen: Pen, x: number, y: number, width: number, height: number): void {
  pen.save()
  pen.clearRect(x, y, width, height)
  pen.beginPath()
  pen.rect(x, y, width, height)
  pen.clip()
  pen.translate(x, y + height)
  pen.scale(width / WIDE, -height / HIGH)
  pen.lineCap = pen.lineJoin = 'round'
  /** A limb, as thick at each end as it is. */
  const limb = (colour: string, [x0, y0]: Point, r0: number, [x1, y1]: Point, r1: number): void => {
    const a = Math.atan2(y1 - y0, x1 - x0)
    pen.fillStyle = colour
    pen.beginPath()
    pen.arc(x0, y0, r0, a + Math.PI / 2, a - Math.PI / 2)
    pen.arc(x1, y1, r1, a - Math.PI / 2, a + Math.PI / 2)
    pen.closePath()
    pen.fill()
  }
  /** A cut of something, its corners taken by curves. */
  const cut = (colour: string, ...points: Point[]): void => {
    pen.fillStyle = colour
    pen.beginPath()
    points.forEach(([px, py], i) => {
      const [nx, ny] = points[(i + 1) % points.length]!, mx = (px + nx) / 2, my = (py + ny) / 2
      if (!i) { const [lx, ly] = points.at(-1)!; pen.moveTo((lx + px) / 2, (ly + py) / 2) }
      pen.quadraticCurveTo(px, py, mx, my)
    })
    pen.closePath()
    pen.fill()
  }
  const line = (colour: string, thick: number, ...points: Point[]): void => {
    pen.strokeStyle = colour
    pen.lineWidth = thick
    pen.beginPath()
    points.forEach(([px, py], i) => (i ? pen.lineTo(px, py) : pen.moveTo(px, py)))
    pen.stroke()
  }
  const dot = (colour: string, px: number, py: number, rx: number, ry = rx, turn = 0): void => {
    pen.fillStyle = colour
    pen.beginPath()
    pen.ellipse(px, py, rx, ry, turn, 0, Math.PI * 2)
    pen.fill()
  }

  // The chair: a star on wheels, a bucket seat and a high back with its stripe.
  for (const at of [0.2, 0.44, 0.68]) { line('#2a2b2e', 0.035, [0.45, 0.13], [at, 0.06]); dot('#101012', at, 0.035, 0.032) }
  line('#4b4d52', 0.045, [0.45, 0.12], [0.45, 0.4])
  cut(CHAIR, [0.2, 0.4], [0.76, 0.38], [0.8, 0.46], [0.74, 0.53], [0.3, 0.55], [0.17, 0.5])
  cut(CHAIR, [0.2, 0.44], [0.36, 0.46], [0.33, 0.8], [0.3, 1.12], [0.25, 1.33], [0.14, 1.35], [0.1, 1.2], [0.15, 0.8])
  line(TRIM, 0.022, [0.27, 0.52], [0.245, 0.82], [0.2, 1.14], [0.17, 1.28])
  line(TRIM, 0.016, [0.3, 0.5], [0.72, 0.475])

  // The far leg, a shade under the near one, and the shoes.
  limb('#171a20', [0.42, 0.6], 0.085, [0.8, 0.6], 0.062)
  limb('#171a20', [0.8, 0.59], 0.06, [0.9, 0.13], 0.042)
  cut('#a9a69e', [0.84, 0.02], [1.08, 0.02], [1.08, 0.065], [0.97, 0.11], [0.86, 0.13])
  limb(TROUSERS, [0.42, 0.61], 0.1, [0.87, 0.62], 0.072)
  limb(TROUSERS, [0.87, 0.61], 0.07, [0.78, 0.13], 0.048)
  line('#343a45', 0.012, [0.5, 0.67], [0.7, 0.665], [0.88, 0.65])
  cut('#d6d3ca', [0.71, 0.015], [0.97, 0.015], [0.98, 0.06], [0.87, 0.115], [0.73, 0.13])
  line('#57585c', 0.012, [0.72, 0.022], [0.96, 0.022])

  // The far arm, then the body: he sits off the back of the chair, leaning into it.
  limb(TOP_DARK, [0.56, 1.02], 0.055, [0.72, 0.82], 0.047)
  limb(TOP_DARK, [0.72, 0.82], 0.046, [0.88, 0.875], 0.034)
  cut(TOP, [0.29, 0.52], [0.52, 0.52], [0.6, 0.66], [0.62, 0.86], [0.645, 1.02], [0.58, 1.12], [0.46, 1.14], [0.38, 1.03], [0.31, 0.8])
  cut(TOP_DARK, [0.3, 0.52], [0.54, 0.52], [0.56, 0.58], [0.3, 0.6])
  // Its hood, in folds behind the neck.
  cut('#66727d', [0.35, 1.02], [0.46, 0.99], [0.58, 1.08], [0.54, 1.16], [0.42, 1.17], [0.34, 1.11])
  line(TOP_DARK, 0.012, [0.38, 1.06], [0.46, 1.07], [0.53, 1.12])
  for (const [a, b] of [[[0.38, 0.76], [0.52, 0.72]], [[0.36, 0.68], [0.48, 0.64]], [[0.44, 0.88], [0.55, 0.82]]] as const) line(TOP_DARK, 0.01, a, b)

  // The neck and the head, a little down over the pad.
  limb(DARK_SKIN, [0.535, 1.11], 0.05, [0.585, 1.21], 0.05)
  dot(SKIN, 0.605, 1.268, 0.089, 0.108, 0.12)
  cut(SKIN, [0.63, 1.34], [0.683, 1.33], [0.697, 1.285], [0.722, 1.255], [0.714, 1.238], [0.695, 1.236], [0.7, 1.21], [0.694, 1.185], [0.675, 1.155], [0.62, 1.155])
  // The jaw, clean shaven; a thin moustache, and a little hair on the chin and nowhere else.
  cut('rgba(70,36,24,.26)', [0.572, 1.2], [0.6, 1.172], [0.64, 1.16], [0.672, 1.158], [0.655, 1.15], [0.61, 1.15], [0.575, 1.175])
  cut(BEARD, [0.703, 1.223], [0.688, 1.223], [0.67, 1.212], [0.661, 1.2], [0.667, 1.2], [0.682, 1.211], [0.702, 1.214])
  cut(BEARD, [0.694, 1.18], [0.684, 1.178], [0.672, 1.166], [0.668, 1.155], [0.678, 1.152], [0.69, 1.162], [0.697, 1.174])
  line('#7c4636', 0.009, [0.684, 1.203], [0.7, 1.203])
  cut(HAIR, [0.565, 1.21], [0.585, 1.262], [0.602, 1.31], [0.652, 1.33], [0.7, 1.325], [0.703, 1.365], [0.655, 1.393], [0.575, 1.392], [0.505, 1.345], [0.497, 1.26], [0.53, 1.19])
  dot(SKIN, 0.585, 1.258, 0.018, 0.027)
  dot('#1a1210', 0.68, 1.28, 0.0045, 0.0055)
  line('#2c1c13', 0.007, [0.664, 1.3], [0.692, 1.3])
  // The shade of the brow.
  cut('rgba(70,36,24,.35)', [0.648, 1.293], [0.697, 1.293], [0.694, 1.27], [0.662, 1.268])
  // The earphones round it.
  line('#0e0f11', 0.03, [0.45, 1.12], [0.5, 1.085], [0.6, 1.085], [0.645, 1.115])
  dot('#0e0f11', 0.615, 1.088, 0.05, 0.044, 0.5)
  dot('#3c4046', 0.62, 1.088, 0.027, 0.024, 0.5)

  // The cigarette, the near arm and the pad between the hands.
  line('#c98b52', 0.013, [0.7, 1.201], [0.722, 1.198])
  line('#ded9cd', 0.013, [0.722, 1.198], [EMBER[0] - 0.006, EMBER[1] + 0.001])
  limb(TOP, [0.5, 1.02], 0.066, [0.62, 0.76], 0.055)
  limb(TOP, [0.62, 0.76], 0.053, [0.82, 0.83], 0.038)
  line(TOP_DARK, 0.011, [0.56, 0.96], [0.6, 0.85], [0.64, 0.79])
  cut('#7f838b', [0.83, 0.86], [0.88, 0.89], [0.96, 0.9], [0.985, 0.87], [0.955, 0.83], [0.89, 0.83], [0.855, 0.79], [0.825, 0.81])
  cut(SKIN, [0.81, 0.805], [0.86, 0.8], [0.905, 0.835], [0.895, 0.872], [0.845, 0.872], [0.805, 0.86])
  line(DARK_SKIN, 0.008, [0.862, 0.822], [0.9, 0.842])
  line(DARK_SKIN, 0.008, [0.86, 0.845], [0.893, 0.862])

  // Rounder than flat colours: darker to the floor and away from what he looks at.
  pen.globalCompositeOperation = 'source-atop'
  const down = pen.createLinearGradient(0, 0, 0, 0.9)
  down.addColorStop(0, 'rgba(0,0,0,.5)')
  down.addColorStop(1, 'rgba(0,0,0,0)')
  pen.fillStyle = down
  pen.fillRect(0, 0, WIDE, HIGH)
  pen.restore()
}
