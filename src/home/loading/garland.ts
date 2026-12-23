/**
 * How much of the city has loaded, hung over it: a string of bulbs like the ones over the streets in December, and as
 * many of them lit as the number under it says. Drawn on a canvas of its own, by the worker, so that it goes on while
 * the page is busy building the city.
 */
export interface Garland { width: number; height: number; /** Canvas pixels to a pixel of the page. */ ratio: number }

/** Page pixels from one bulb to the next, and from the end of the string to the first: its light has to fit. */
const APART = 34, END = 27
const GLASS = [[255, 196, 112], [255, 92, 64], [255, 196, 112], [96, 196, 120]] as const

/** The string sags between its two ends: how low, from 0 at the ends to 1 in the middle. */
export const sag = (t: number): number => 1 - (2 * t - 1) ** 2
export const bulbs = (width: number): number => Math.max(9, Math.round(width / APART) | 1)
/** How lit one bulb is, from 0 to 1 and a little over as it comes on: the one the load is at glows with what it has. */
export function lit(i: number, many: number, share: number): number {
  const own = share * many - i
  return own <= 0 ? 0 : own < 1 ? own * own * 0.75 : 1 + 0.35 * Math.exp((1 - own) * 2.4)
}

type Pen = OffscreenCanvasRenderingContext2D
export function drawGarland(pen: Pen, { width, height, ratio }: Garland, share: number, seconds: number): void {
  pen.setTransform(ratio, 0, 0, ratio, 0, 0)
  pen.clearRect(0, 0, width, height)
  const many = bulbs(width), low = height * 0.4, top = 6
  const at = (t: number): readonly [number, number] => [t * width, top + sag(t) * low + Math.sin(seconds * 0.9 + t * 5) * 1.2]
  // Two wires, one twisted round the other.
  for (const [off, tone, thick] of [[0, 'rgba(6, 10, 18, 0.95)', 2.2], [-0.7, 'rgba(150, 170, 205, 0.35)', 0.7]] as const) {
    pen.beginPath()
    for (let k = 0; k <= 80; k += 1) { const [x, y] = at(k / 80); pen.lineTo(x, y + off) }
    pen.strokeStyle = tone
    pen.lineWidth = thick
    pen.stroke()
  }
  for (let i = 0; i < many; i += 1) {
    const t = END / width + (i / (many - 1)) * (1 - (2 * END) / width), [x, y] = at(t), on = lit(i, many, share), [r, g, b] = GLASS[i % GLASS.length]!
    const flicker = on ? 1 - 0.05 * Math.max(0, Math.sin(seconds * 7 + i * 2.3)) ** 8 : 0, power = on * flicker
    pen.save()
    pen.translate(x, y)
    pen.rotate(Math.sin(seconds * 1.3 + i * 0.9) * 0.05 - (2 * t - 1) * 0.12)
    if (power > 0.02) {
      // What it gives to the air, no farther than its neighbour.
      const halo = pen.createRadialGradient(0, 17, 2, 0, 17, 25)
      halo.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${0.5 * Math.min(1.3, power)})`)
      halo.addColorStop(0.45, `rgba(${r}, ${g}, ${b}, ${0.13 * Math.min(1.3, power)})`)
      halo.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`)
      pen.globalCompositeOperation = 'lighter'
      pen.fillStyle = halo
      pen.fillRect(-26, -9, 52, 52)
      pen.globalCompositeOperation = 'source-over'
    }
    // The glass: a pear, darker at its edge while it is out.
    pen.beginPath()
    pen.moveTo(-3.1, 8)
    pen.bezierCurveTo(-3.4, 11.5, -7, 13.5, -7, 18.2)
    pen.bezierCurveTo(-7, 22.6, -3.8, 25.4, 0, 25.4)
    pen.bezierCurveTo(3.8, 25.4, 7, 22.6, 7, 18.2)
    pen.bezierCurveTo(7, 13.5, 3.4, 11.5, 3.1, 8)
    pen.closePath()
    const glass = pen.createRadialGradient(0, 18, 0.6, 0, 17.5, 8.6), full = Math.min(1, power)
    const mix = (from: number, to: number): number => Math.round(from + (to - from) * full)
    glass.addColorStop(0, `rgba(${mix(r * 0.3, 255)}, ${mix(g * 0.3, 250)}, ${mix(b * 0.3, 232)}, ${0.6 + 0.4 * full})`)
    glass.addColorStop(0.42, `rgba(${mix(r * 0.24, r)}, ${mix(g * 0.24, Math.min(255, g * 1.12))}, ${mix(b * 0.24, b)}, ${0.62 + 0.36 * full})`)
    glass.addColorStop(1, `rgba(${mix(r * 0.36, r * 0.82)}, ${mix(g * 0.36, g * 0.7)}, ${mix(b * 0.36, b * 0.62)}, ${0.85 + 0.1 * full})`)
    pen.fillStyle = glass
    pen.fill()
    // The filament, a loop nobody sees once it burns, and the sky on the glass.
    pen.strokeStyle = `rgba(${mix(150, 255)}, ${mix(150, 244)}, ${mix(160, 214)}, ${0.55 + 0.45 * full})`
    pen.lineWidth = 0.7
    pen.beginPath()
    pen.moveTo(-1.5, 9)
    pen.quadraticCurveTo(-3.2, 19, 0, 19.6)
    pen.quadraticCurveTo(3.2, 19, 1.5, 9)
    pen.stroke()
    pen.strokeStyle = `rgba(226, 236, 255, ${0.5 - 0.2 * full})`
    pen.lineWidth = 1.1
    pen.beginPath()
    pen.arc(0, 18, 5.1, Math.PI * 1.02, Math.PI * 1.36)
    pen.stroke()
    // Its socket, with the snow of tonight on it.
    pen.fillStyle = '#0a0e17'
    pen.beginPath()
    pen.roundRect(-3.6, -1.5, 7.2, 10.2, 1.6)
    pen.fill()
    pen.fillStyle = 'rgba(120, 140, 176, 0.4)'
    pen.fillRect(-2.7, 0.4, 0.9, 7)
    pen.fillStyle = '#dfe8f7'
    pen.beginPath()
    pen.ellipse(0.3, -1.7, 4.3, 1.7, 0, Math.PI, 0)
    pen.fill()
    pen.restore()
  }
}
